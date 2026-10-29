"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type PeerConnectionStatus =
  | "idle"
  | "waiting"
  | "connecting"
  | "connected"
  | "disconnected"
  | "failed"
  | "ended";

interface UseWebRTCOptions {
  roomId: string;
  userId: string;
  userName: string;
  isPractitioner: boolean;
  initialAudioEnabled?: boolean;
  initialVideoEnabled?: boolean;
  onCallEnded?: () => void;
  onPeerJoined?: () => void;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
    {
      urls: [
        "turn:openrelay.metered.ca:80",
        "turn:openrelay.metered.ca:443",
        "turn:openrelay.metered.ca:443?transport=tcp",
      ],
      username: "openrelay",
      credential: "openrelay",
    },
  ],
  iceCandidatePoolSize: 10,
};

export function useWebRTC({
  roomId,
  userId,
  userName,
  isPractitioner,
  initialAudioEnabled = true,
  initialVideoEnabled = true,
  onCallEnded,
  onPeerJoined,
}: UseWebRTCOptions) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<PeerConnectionStatus>("idle");
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(!initialAudioEnabled);
  const [isVideoDisabled, setIsVideoDisabled] = useState<boolean>(!initialVideoEnabled);
  const [isScreenSharing, setIsScreenSharing] = useState<boolean>(false);
  const [peerAudioMuted, setPeerAudioMuted] = useState<boolean>(false);
  const [peerVideoDisabled, setPeerVideoDisabled] = useState<boolean>(false);
  const [peerConnected, setPeerConnected] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const originalVideoTrackRef = useRef<MediaStreamTrack | null>(null);
  const iceCandidateQueueRef = useRef<RTCIceCandidateInit[]>([]);
  const outgoingIceQueueRef = useRef<RTCIceCandidateInit[]>([]);
  const isPeerConnectedRef = useRef<boolean>(false);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const userIdRef = useRef<string>(userId);
  const isAudioMutedRef = useRef<boolean>(!initialAudioEnabled);
  const isVideoDisabledRef = useRef<boolean>(!initialVideoEnabled);

  // Sync userIdRef whenever userId prop changes
  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  // Safe Broadcast Helper: Prevents Supabase REST fallback warning by verifying channel is joined
  const safeBroadcast = useCallback((event: string, payload: Record<string, unknown>) => {
    const ch = channelRef.current;
    if (!ch) return;
    try {
      const state = (ch as unknown as { state?: string }).state;
      if (state === "joined") {
        ch.send({
          type: "broadcast",
          event,
          payload,
        });
      }
    } catch (e) {
      console.warn(`Failed broadcasting ${event}:`, e);
    }
  }, []);

  // Initialize or fetch user media gracefully (Audio+Video, Audio-only, Video-only, or View-only)
  const initializeMedia = useCallback(
    async (audioDeviceId?: string, videoDeviceId?: string) => {
      try {
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((track) => track.stop());
        }

        const audioConstraint = audioDeviceId ? { deviceId: { exact: audioDeviceId } } : true;
        const videoConstraint = videoDeviceId
          ? { deviceId: { exact: videoDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } };

        let stream: MediaStream | null = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: audioConstraint,
            video: videoConstraint,
          });
        } catch {
          // Combined request rejected; gracefully acquire audio and video independently
          const tracks: MediaStreamTrack[] = [];
          try {
            const aStream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint });
            const aTrack = aStream.getAudioTracks()[0];
            if (aTrack) tracks.push(aTrack);
          } catch {}

          try {
            const vStream = await navigator.mediaDevices.getUserMedia({ video: videoConstraint });
            const vTrack = vStream.getVideoTracks()[0];
            if (vTrack) tracks.push(vTrack);
          } catch {}

          stream = new MediaStream(tracks);
        }

        localStreamRef.current = stream;
        setLocalStream(stream);

        // Apply initial states
        const audioTrack = stream.getAudioTracks()[0];
        if (audioTrack) {
          audioTrack.enabled = initialAudioEnabled;
          setIsAudioMuted(!initialAudioEnabled);
        } else {
          setIsAudioMuted(true);
        }

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          videoTrack.enabled = initialVideoEnabled;
          setIsVideoDisabled(!initialVideoEnabled);
          originalVideoTrackRef.current = videoTrack;
        } else {
          setIsVideoDisabled(true);
        }

        return stream;
      } catch (err: unknown) {
        console.error("Failed to access media devices:", err);
        setErrorMessage(err instanceof Error ? err.message : "Media device access denied.");
        const fallback = new MediaStream();
        localStreamRef.current = fallback;
        setLocalStream(fallback);
        setIsAudioMuted(true);
        setIsVideoDisabled(true);
        return fallback;
      }
    },
    [initialAudioEnabled, initialVideoEnabled],
  );

  // Helper to create and configure RTCPeerConnection
  const createPeerConnection = useCallback(
    (stream: MediaStream) => {
      if (pcRef.current) {
        pcRef.current.close();
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;

      // Add local tracks to peer connection
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      // Ensure transceivers exist for both audio and video with 'sendrecv'
      // so SDP offer/answer negotiates bi-directional media lines.
      // This allows either peer to receive incoming audio/video even if they
      // joined without camera/mic, and dynamically turn on their camera/mic later.
      const hasLocalVideo = stream.getVideoTracks().length > 0;
      if (!hasLocalVideo) {
        try {
          pc.addTransceiver("video", { direction: "sendrecv" });
        } catch (err) {
          console.warn("Could not add sendrecv video transceiver:", err);
        }
      }

      const hasLocalAudio = stream.getAudioTracks().length > 0;
      if (!hasLocalAudio) {
        try {
          pc.addTransceiver("audio", { direction: "sendrecv" });
        } catch (err) {
          console.warn("Could not add sendrecv audio transceiver:", err);
        }
      }

      // Handle remote incoming tracks
      pc.ontrack = (event) => {
        if (!remoteStreamRef.current) {
          remoteStreamRef.current = new MediaStream();
        }

        // Accumulate incoming tracks without overwriting existing kinds
        if (event.streams && event.streams[0]) {
          event.streams[0].getTracks().forEach((track) => {
            const existing = remoteStreamRef.current?.getTracks().find((t) => t.id === track.id || t.kind === track.kind);
            if (existing) {
              remoteStreamRef.current?.removeTrack(existing);
            }
            remoteStreamRef.current?.addTrack(track);
          });
        } else if (event.track) {
          const existing = remoteStreamRef.current.getTracks().find((t) => t.id === event.track.id || t.kind === event.track.kind);
          if (existing) {
            remoteStreamRef.current.removeTrack(existing);
          }
          remoteStreamRef.current.addTrack(event.track);
        }

        // Listen for track ended to clean up
        event.track.onended = () => {
          if (remoteStreamRef.current) {
            remoteStreamRef.current.removeTrack(event.track);
            setRemoteStream(new MediaStream(remoteStreamRef.current.getTracks()));
          }
        };

        const freshStream = new MediaStream(remoteStreamRef.current.getTracks());
        setRemoteStream(freshStream);
        setPeerConnected(true);
        isPeerConnectedRef.current = true;
        setConnectionStatus("connected");

        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current);
          pingIntervalRef.current = null;
        }
      };

      // Handle ICE candidates generated locally
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          const candidateData = event.candidate.toJSON();
          const ch = channelRef.current;
          if (ch) {
            try {
              ch.send({
                type: "broadcast",
                event: "ice-candidate",
                payload: {
                  candidate: candidateData,
                  senderId: userIdRef.current,
                },
              });
            } catch {
              outgoingIceQueueRef.current.push(candidateData);
            }
          } else {
            outgoingIceQueueRef.current.push(candidateData);
          }
        }
      };

      // Connection state changes
      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        if (state === "connected") {
          setConnectionStatus("connected");
          setPeerConnected(true);
          isPeerConnectedRef.current = true;
          if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current);
            pingIntervalRef.current = null;
          }
        } else if (state === "disconnected" || state === "closed") {
          setConnectionStatus("waiting");
          setPeerConnected(false);
          isPeerConnectedRef.current = false;
          if (remoteStreamRef.current) {
            remoteStreamRef.current = null;
          }
          setRemoteStream(null);
        } else if (state === "failed") {
          setConnectionStatus("failed");
          setPeerConnected(false);
          isPeerConnectedRef.current = false;
        }
      };

      return pc;
    },
    [],
  );

  // Start Call / Join consultation room
  const startConsultation = useCallback(
    async (existingStream?: MediaStream) => {
      // If already active and connected, skip
      if (pcRef.current && pcRef.current.signalingState !== "closed" && channelRef.current) {
        return;
      }

      let stream = existingStream || localStreamRef.current;
      const hasLiveTracks = stream && stream.getTracks().some((t) => t.readyState === "live");
      if (!hasLiveTracks) {
        stream = await initializeMedia();
      }
      if (!stream) {
        setConnectionStatus("failed");
        return;
      }

      localStreamRef.current = stream;
      setLocalStream(stream);

      // Track the original camera video track & apply initial states
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        originalVideoTrackRef.current = videoTrack;
        videoTrack.enabled = initialVideoEnabled;
        setIsVideoDisabled(!initialVideoEnabled);
      }

      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = initialAudioEnabled;
        setIsAudioMuted(!initialAudioEnabled);
      }

      setConnectionStatus("waiting");
      createPeerConnection(stream);

      const supabase = createClient();
      const channelName = `realtime:telehealth:${roomId}`;
      const channel = supabase.channel(channelName, {
        config: {
          broadcast: { self: false, ack: false },
        },
      });
      channelRef.current = channel;

      // Helper to generate and send WebRTC offer safely
      const sendOffer = async () => {
        if (!pcRef.current) return;
        if (pcRef.current.connectionState === "connected") return;
        try {
          setConnectionStatus("connecting");
          let sdp = pcRef.current.localDescription;
          if (pcRef.current.signalingState === "stable") {
            const offer = await pcRef.current.createOffer();
            await pcRef.current.setLocalDescription(offer);
            sdp = pcRef.current.localDescription;
          } else if (pcRef.current.signalingState === "have-local-offer" && sdp) {
            // Re-send existing local offer
          } else {
            return;
          }

          channel.send({
            type: "broadcast",
            event: "offer",
            payload: {
              sdp,
              senderId: userIdRef.current,
            },
          });
        } catch (err) {
          console.error("Failed creating WebRTC offer:", err);
        }
      };

      // Realtime Broadcast Listeners
      channel
        .on("broadcast", { event: "peer-join" }, async (payload) => {
          const data = payload.payload as {
            senderId: string;
            senderName: string;
            isVideoDisabled?: boolean;
            isAudioMuted?: boolean;
          };
          if (data.senderId === userIdRef.current) return;

          if (typeof data.isVideoDisabled === "boolean") {
            setPeerVideoDisabled(data.isVideoDisabled);
          }
          if (typeof data.isAudioMuted === "boolean") {
            setPeerAudioMuted(data.isAudioMuted);
          }

          onPeerJoined?.();
          setPeerConnected(true);
          isPeerConnectedRef.current = true;

          if (isPractitioner) {
            await sendOffer();
          } else {
            // Client signals back so practitioner will send offer if practitioner arrived after client
            channel.send({
              type: "broadcast",
              event: "peer-ready",
              payload: {
                senderId: userIdRef.current,
                senderName: userName,
                isVideoDisabled: isVideoDisabledRef.current,
                isAudioMuted: isAudioMutedRef.current,
              },
            });
          }
        })
        .on("broadcast", { event: "peer-ready" }, async (payload) => {
          const data = payload.payload as {
            senderId: string;
            senderName: string;
            isVideoDisabled?: boolean;
            isAudioMuted?: boolean;
          };
          if (data.senderId === userIdRef.current) return;

          if (typeof data.isVideoDisabled === "boolean") {
            setPeerVideoDisabled(data.isVideoDisabled);
          }
          if (typeof data.isAudioMuted === "boolean") {
            setPeerAudioMuted(data.isAudioMuted);
          }

          onPeerJoined?.();
          setPeerConnected(true);
          isPeerConnectedRef.current = true;

          if (isPractitioner) {
            await sendOffer();
          }
        })
        .on("broadcast", { event: "peer-ping" }, async (payload) => {
          const data = payload.payload as {
            senderId: string;
            senderName: string;
            isVideoDisabled?: boolean;
            isAudioMuted?: boolean;
          };
          if (data.senderId === userIdRef.current) return;

          if (typeof data.isVideoDisabled === "boolean") {
            setPeerVideoDisabled(data.isVideoDisabled);
          }
          if (typeof data.isAudioMuted === "boolean") {
            setPeerAudioMuted(data.isAudioMuted);
          }

          onPeerJoined?.();
          setPeerConnected(true);
          isPeerConnectedRef.current = true;

          if (isPractitioner) {
            await sendOffer();
          } else {
            channel.send({
              type: "broadcast",
              event: "peer-ready",
              payload: {
                senderId: userIdRef.current,
                senderName: userName,
                isVideoDisabled: isVideoDisabledRef.current,
                isAudioMuted: isAudioMutedRef.current,
              },
            });
          }
        })
        .on("broadcast", { event: "offer" }, async (payload) => {
          const data = payload.payload as { sdp: RTCSessionDescriptionInit; senderId: string };
          if (data.senderId === userIdRef.current) return;

          if (!pcRef.current) return;

          try {
            setConnectionStatus("connecting");
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.sdp));

            // Flush queued ICE candidates
            while (iceCandidateQueueRef.current.length > 0) {
              const candidate = iceCandidateQueueRef.current.shift();
              if (candidate) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
              }
            }

            const answer = await pcRef.current.createAnswer();
            await pcRef.current.setLocalDescription(answer);

            channel.send({
              type: "broadcast",
              event: "answer",
              payload: {
                sdp: pcRef.current.localDescription,
                senderId: userIdRef.current,
              },
            });
          } catch (err) {
            console.error("Failed handling WebRTC offer:", err);
          }
        })
        .on("broadcast", { event: "answer" }, async (payload) => {
          const data = payload.payload as { sdp: RTCSessionDescriptionInit; senderId: string };
          if (data.senderId === userIdRef.current) return;

          if (!pcRef.current) return;

          try {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.sdp));

            // Flush queued ICE candidates
            while (iceCandidateQueueRef.current.length > 0) {
              const candidate = iceCandidateQueueRef.current.shift();
              if (candidate) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
              }
            }
          } catch (err) {
            console.error("Failed handling WebRTC answer:", err);
          }
        })
        .on("broadcast", { event: "ice-candidate" }, async (payload) => {
          const data = payload.payload as { candidate: RTCIceCandidateInit; senderId: string };
          if (data.senderId === userIdRef.current) return;

          if (pcRef.current && pcRef.current.remoteDescription && pcRef.current.remoteDescription.type) {
            try {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
            } catch (err) {
              console.error("Error adding remote ICE candidate:", err);
            }
          } else {
            iceCandidateQueueRef.current.push(data.candidate);
          }
        })
        .on("broadcast", { event: "peer-status" }, (payload) => {
          const data = payload.payload as {
            senderId: string;
            isAudioMuted?: boolean;
            isVideoDisabled?: boolean;
          };
          if (data.senderId === userIdRef.current) return;

          if (typeof data.isAudioMuted === "boolean") {
            setPeerAudioMuted(data.isAudioMuted);
          }
          if (typeof data.isVideoDisabled === "boolean") {
            setPeerVideoDisabled(data.isVideoDisabled);
          }
        })
        .on("broadcast", { event: "peer-leave" }, (payload) => {
          const data = payload.payload as { senderId: string };
          if (data.senderId === userIdRef.current) return;

          setPeerConnected(false);
          isPeerConnectedRef.current = false;
          if (remoteStreamRef.current) {
            remoteStreamRef.current = null;
          }
          setRemoteStream(null);
          setConnectionStatus("waiting");
        })
        .on("broadcast", { event: "call:ended" }, (payload) => {
          const data = payload.payload as { senderId: string };
          if (data.senderId === userIdRef.current) return;

          setConnectionStatus("ended");
          onCallEnded?.();
        })
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            // Flush any ICE candidates queued before the channel joined
            while (outgoingIceQueueRef.current.length > 0) {
              const queued = outgoingIceQueueRef.current.shift();
              if (queued) {
                try {
                  channel.send({
                    type: "broadcast",
                    event: "ice-candidate",
                    payload: {
                      candidate: queued,
                      senderId: userIdRef.current,
                    },
                  });
                } catch {}
              }
            }

            // Announce presence to other participant
            channel.send({
              type: "broadcast",
              event: "peer-join",
              payload: {
                senderId: userIdRef.current,
                senderName: userName,
                isVideoDisabled: isVideoDisabledRef.current,
                isAudioMuted: isAudioMutedRef.current,
              },
            });
            setConnectionStatus("waiting");

            // Discovery heartbeat every 2 seconds while waiting for peer
            if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
            pingIntervalRef.current = setInterval(() => {
              if (isPeerConnectedRef.current || pcRef.current?.connectionState === "connected") {
                if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
                return;
              }
              channel.send({
                type: "broadcast",
                event: "peer-ping",
                payload: {
                  senderId: userIdRef.current,
                  senderName: userName,
                  isPractitioner,
                  isVideoDisabled: isVideoDisabledRef.current,
                  isAudioMuted: isAudioMutedRef.current,
                },
              });
            }, 2000);
          }
        });
    },
    [
      roomId,
      userName,
      isPractitioner,
      initialAudioEnabled,
      initialVideoEnabled,
      initializeMedia,
      createPeerConnection,
      onPeerJoined,
      onCallEnded,
    ],
  );

  // Toggle Microphone
  const toggleAudio = useCallback(async () => {
    if (!localStreamRef.current) return;
    const audioTrack = localStreamRef.current.getAudioTracks()[0];
    if (audioTrack) {
      const nextEnabled = !audioTrack.enabled;
      audioTrack.enabled = nextEnabled;
      const nextMuted = !nextEnabled;
      setIsAudioMuted(nextMuted);
      isAudioMutedRef.current = nextMuted;

      safeBroadcast("peer-status", {
        senderId: userIdRef.current,
        isAudioMuted: nextMuted,
      });
    } else {
      try {
        const aStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const newTrack = aStream.getAudioTracks()[0];
        if (newTrack) {
          localStreamRef.current.addTrack(newTrack);
          setIsAudioMuted(false);
          isAudioMutedRef.current = false;

          if (pcRef.current && pcRef.current.signalingState !== "closed") {
            const transceivers = pcRef.current.getTransceivers();
            const audioTransceiver = transceivers.find((t) => t.receiver.track.kind === "audio");
            if (audioTransceiver) {
              audioTransceiver.direction = "sendrecv";
              await audioTransceiver.sender.replaceTrack(newTrack);
            } else {
              const senders = pcRef.current.getSenders();
              const audioSender = senders.find((s) => s.track && s.track.kind === "audio");
              if (audioSender) {
                await audioSender.replaceTrack(newTrack);
              } else {
                pcRef.current.addTrack(newTrack, localStreamRef.current);
              }
            }
          }

          const updated = new MediaStream(localStreamRef.current.getTracks());
          localStreamRef.current = updated;
          setLocalStream(updated);

          safeBroadcast("peer-status", {
            senderId: userIdRef.current,
            isAudioMuted: false,
          });
        }
      } catch (err) {
        console.warn("Could not enable microphone in-call:", err);
      }
    }
  }, [safeBroadcast]);

  // Toggle Camera
  const toggleVideo = useCallback(async () => {
    if (!localStreamRef.current) return;
    const videoTrack = localStreamRef.current.getVideoTracks()[0];
    if (videoTrack) {
      const nextEnabled = !videoTrack.enabled;
      videoTrack.enabled = nextEnabled;
      const nextDisabled = !nextEnabled;
      setIsVideoDisabled(nextDisabled);
      isVideoDisabledRef.current = nextDisabled;

      safeBroadcast("peer-status", {
        senderId: userIdRef.current,
        isVideoDisabled: nextDisabled,
      });
    } else {
      try {
        const vStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        const newTrack = vStream.getVideoTracks()[0];
        if (newTrack) {
          localStreamRef.current.addTrack(newTrack);
          originalVideoTrackRef.current = newTrack;
          setIsVideoDisabled(false);
          isVideoDisabledRef.current = false;

          if (pcRef.current && pcRef.current.signalingState !== "closed") {
            const transceivers = pcRef.current.getTransceivers();
            const videoTransceiver = transceivers.find((t) => t.receiver.track.kind === "video");
            if (videoTransceiver) {
              videoTransceiver.direction = "sendrecv";
              await videoTransceiver.sender.replaceTrack(newTrack);
            } else {
              const senders = pcRef.current.getSenders();
              const videoSender = senders.find((s) => s.track && s.track.kind === "video");
              if (videoSender) {
                await videoSender.replaceTrack(newTrack);
              } else {
                pcRef.current.addTrack(newTrack, localStreamRef.current);
              }
            }
          }

          const updated = new MediaStream(localStreamRef.current.getTracks());
          localStreamRef.current = updated;
          setLocalStream(updated);

          safeBroadcast("peer-status", {
            senderId: userIdRef.current,
            isVideoDisabled: false,
          });
        }
      } catch (err) {
        console.warn("Could not enable camera in-call:", err);
      }
    }
  }, [safeBroadcast]);

  // Toggle Screen Sharing
  const toggleScreenShare = useCallback(async () => {
    if (!localStreamRef.current) return;

    if (isScreenSharing) {
      // Revert back to original webcam video track
      const originalTrack = originalVideoTrackRef.current;
      if (pcRef.current && pcRef.current.signalingState !== "closed" && pcRef.current.connectionState !== "closed") {
        try {
          const senders = pcRef.current.getSenders();
          const videoSender = senders.find((s) => s.track && s.track.kind === "video");
          if (videoSender && originalTrack) {
            await videoSender.replaceTrack(originalTrack);
          }
        } catch (err) {
          console.warn("Could not revert video track on peer connection:", err);
        }
      }
      setIsScreenSharing(false);
    } else {
      try {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false,
        });
        const screenTrack = displayStream.getVideoTracks()[0];
        if (!screenTrack) return;

        if (pcRef.current && pcRef.current.signalingState !== "closed" && pcRef.current.connectionState !== "closed") {
          try {
            const senders = pcRef.current.getSenders();
            const videoSender = senders.find((s) => s.track && s.track.kind === "video");
            if (videoSender) {
              await videoSender.replaceTrack(screenTrack);
            }
          } catch (err) {
            console.warn("Could not replaceTrack on peer connection:", err);
          }
        }

        screenTrack.onended = () => {
          // If user stops sharing via browser bar
          const original = originalVideoTrackRef.current;
          if (pcRef.current && pcRef.current.signalingState !== "closed" && pcRef.current.connectionState !== "closed") {
            try {
              const senders = pcRef.current.getSenders();
              const videoSender = senders.find((s) => s.track && s.track.kind === "video");
              if (videoSender && original) {
                videoSender.replaceTrack(original);
              }
            } catch (err) {
              console.warn("Could not revert track on ended:", err);
            }
          }
          setIsScreenSharing(false);
        };

        setIsScreenSharing(true);
      } catch (err: unknown) {
        if (err instanceof Error && (err.name === "NotAllowedError" || err.name === "AbortError")) {
          // User cancelled screen picker dialog
          return;
        }
        console.warn("Screen sharing failed:", err);
      }
    }
  }, [isScreenSharing]);

  // End consultation for all participants (practitioner action)
  const endConsultation = useCallback(async () => {
    safeBroadcast("call:ended", { senderId: userIdRef.current });
    setConnectionStatus("ended");
    onCallEnded?.();
  }, [safeBroadcast, onCallEnded]);

  // Switch Audio / Video device
  const switchDevice = useCallback(
    async (kind: "audio" | "video", deviceId: string) => {
      if (!localStreamRef.current) return;
      try {
        // On Windows Chrome, stop the existing track before requesting a new one
        // to prevent `NotReadableError: Could not start video source` hardware locks.
        const oldTrack = kind === "audio"
          ? localStreamRef.current.getAudioTracks()[0]
          : localStreamRef.current.getVideoTracks()[0];

        if (oldTrack) {
          oldTrack.stop();
          localStreamRef.current.removeTrack(oldTrack);
        }

        const constraints: MediaStreamConstraints =
          kind === "audio"
            ? { audio: { deviceId: { exact: deviceId } } }
            : { video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } };

        const newStream = await navigator.mediaDevices.getUserMedia(constraints);
        const newTrack = kind === "audio" ? newStream.getAudioTracks()[0] : newStream.getVideoTracks()[0];

        if (newTrack) {
          localStreamRef.current.addTrack(newTrack);

          if (kind === "video") {
            originalVideoTrackRef.current = newTrack;
            newTrack.enabled = !isVideoDisabled;
          } else {
            newTrack.enabled = !isAudioMuted;
          }

          if (pcRef.current && pcRef.current.signalingState !== "closed" && pcRef.current.connectionState !== "closed") {
            try {
              const senders = pcRef.current.getSenders();
              const sender = senders.find((s) => s.track && s.track.kind === kind);
              if (sender) {
                await sender.replaceTrack(newTrack);
              }
            } catch (trackErr) {
              console.warn(`Could not replace ${kind} track on peer connection:`, trackErr);
            }
          }

          const updated = new MediaStream(localStreamRef.current.getTracks());
          localStreamRef.current = updated;
          setLocalStream(updated);
        }
      } catch (err) {
        console.warn(`Failed to switch ${kind} device:`, err);
        // Fallback: Attempt to restore default device if selected one was unreadable
        try {
          const fallbackStream = await navigator.mediaDevices.getUserMedia({
            [kind]: kind === "video" ? { width: { ideal: 1280 }, height: { ideal: 720 } } : true,
          });
          const fallbackTrack = kind === "audio" ? fallbackStream.getAudioTracks()[0] : fallbackStream.getVideoTracks()[0];
          if (fallbackTrack && localStreamRef.current) {
            localStreamRef.current.addTrack(fallbackTrack);
            if (kind === "video") {
              originalVideoTrackRef.current = fallbackTrack;
              fallbackTrack.enabled = !isVideoDisabled;
            } else {
              fallbackTrack.enabled = !isAudioMuted;
            }
            const restored = new MediaStream(localStreamRef.current.getTracks());
            localStreamRef.current = restored;
            setLocalStream(restored);
          }
        } catch {
          // If fallback fails, user can re-select from settings dialog
        }
      }
    },
    [isAudioMuted, isVideoDisabled],
  );

  // Set Audio Output Speaker
  const switchAudioOutput = useCallback(async (sinkId: string) => {
    const remoteVideoEl = document.getElementById("remote-telehealth-video") as HTMLVideoElement & {
      setSinkId?: (id: string) => Promise<void>;
    };
    if (remoteVideoEl && typeof remoteVideoEl.setSinkId === "function") {
      try {
        await remoteVideoEl.setSinkId(sinkId);
      } catch (err) {
        console.error("Failed to set audio sink ID:", err);
      }
    }
  }, []);

  // Teardown / Cleanup - Constant empty dependency array prevents React hook size mismatch
  useEffect(() => {
    return () => {
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }
      const ch = channelRef.current;
      if (ch) {
        try {
          const state = (ch as unknown as { state?: string }).state;
          if (state === "joined") {
            ch.send({
              type: "broadcast",
              event: "peer-leave",
              payload: { senderId: userIdRef.current },
            });
          }
          const supabase = createClient();
          supabase.removeChannel(ch);
        } catch {}
        channelRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }
      if (remoteStreamRef.current) {
        remoteStreamRef.current.getTracks().forEach((track) => track.stop());
        remoteStreamRef.current = null;
      }
      if (pcRef.current) {
        try {
          pcRef.current.close();
        } catch {}
        pcRef.current = null;
      }
      isPeerConnectedRef.current = false;
    };
  }, []);

  return {
    localStream,
    remoteStream,
    connectionStatus,
    peerConnected,
    isAudioMuted,
    isVideoDisabled,
    isScreenSharing,
    peerAudioMuted,
    peerVideoDisabled,
    errorMessage,
    initializeMedia,
    startConsultation,
    toggleAudio,
    toggleVideo,
    toggleScreenShare,
    endConsultation,
    switchDevice,
    switchAudioOutput,
  };
}
