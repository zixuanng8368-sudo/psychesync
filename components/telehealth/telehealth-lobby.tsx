"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Video, VideoOff, Settings, ShieldCheck, Sparkles, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAudioAnalyser } from "@/hooks/use-audio-analyser";
import { AudioWaveform } from "./audio-waveform";
import { DeviceSettingsDialog } from "./device-settings-dialog";
import { formatTime } from "@/util/formatter";
import { cn } from "@/lib/utils";

interface TelehealthLobbyProps {
  partnerName: string;
  partnerImage: string | null;
  serviceName: string;
  serviceDuration: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  isPractitioner: boolean;
  returnUrl: string;
  onJoin: (settings: {
    audioEnabled: boolean;
    videoEnabled: boolean;
    audioDeviceId?: string;
    videoDeviceId?: string;
    audioOutputDeviceId?: string;
    stream: MediaStream;
  }) => void;
}

export function TelehealthLobby({
  partnerName,
  partnerImage,
  serviceName,
  serviceDuration,
  appointmentDate,
  startTime,
  endTime,
  isPractitioner,
  returnUrl,
  onJoin,
}: Readonly<TelehealthLobbyProps>) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [permissionNotice, setPermissionNotice] = useState<string | null>(null);

  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState<string>("");
  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState<string>("");
  const [selectedAudioOutputDeviceId, setSelectedAudioOutputDeviceId] = useState<string>("");

  const isJoiningRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { volume: micVolume, isSpeaking: isMicSpeaking } = useAudioAnalyser(stream);

  // Request media stream gracefully: supports Audio+Video, Audio-only, Video-only, or View-only
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    let isCancelled = false;

    async function initLobbyMedia() {
      let userStream: MediaStream | null = null;
      let hasAudio = false;
      let hasVideo = false;

      // 1. Try combined audio + video first
      try {
        userStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        hasAudio = true;
        hasVideo = true;
      } catch {
        // 2. Combined request failed: gracefully attempt audio and video independently
        const tracks: MediaStreamTrack[] = [];

        try {
          const aStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const aTrack = aStream.getAudioTracks()[0];
          if (aTrack) {
            tracks.push(aTrack);
            hasAudio = true;
          }
        } catch {
          hasAudio = false;
        }

        try {
          const vStream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          });
          const vTrack = vStream.getVideoTracks()[0];
          if (vTrack) {
            tracks.push(vTrack);
            hasVideo = true;
          }
        } catch {
          hasVideo = false;
        }

        userStream = new MediaStream(tracks);
      }

      if (isCancelled) {
        userStream.getTracks().forEach((track) => track.stop());
        return;
      }

      activeStream = userStream;
      streamRef.current = userStream;
      setStream(userStream);
      setAudioEnabled(hasAudio);
      setVideoEnabled(hasVideo);

      // Friendly non-blocking status guidance
      if (hasAudio && hasVideo) {
        setPermissionNotice(null);
      } else if (hasAudio && !hasVideo) {
        setPermissionNotice("Camera is unavailable or was not permitted. You are joining in audio-only consultation mode.");
      } else if (!hasAudio && hasVideo) {
        setPermissionNotice("Microphone is unavailable or was not permitted. You are joining in video-only consultation mode.");
      } else {
        setPermissionNotice("Microphone and camera permissions were not granted. You can still enter and attend the consultation.");
      }

      // Pre-select active device IDs if available
      const videoTrack = userStream.getVideoTracks()[0];
      if (videoTrack) {
        const settings = videoTrack.getSettings();
        if (settings.deviceId) {
          setSelectedVideoDeviceId((prev) => prev || settings.deviceId || "");
        }
      }
      const audioTrack = userStream.getAudioTracks()[0];
      if (audioTrack) {
        const settings = audioTrack.getSettings();
        if (settings.deviceId) {
          setSelectedAudioDeviceId((prev) => prev || settings.deviceId || "");
        }
      }

      if (videoRef.current && hasVideo) {
        videoRef.current.srcObject = userStream;
        videoRef.current.play().catch(() => {});
      }
    }

    initLobbyMedia();

    return () => {
      isCancelled = true;
      if (activeStream && !isJoiningRef.current) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Synchronize stream with video element whenever stream changes or camera toggles
  useEffect(() => {
    if (videoRef.current && stream && videoEnabled) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }
  }, [stream, videoEnabled]);

  // Handle Mute Toggle in Lobby
  const handleToggleAudio = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getAudioTracks()[0];
    if (track) {
      track.enabled = !audioEnabled;
      setAudioEnabled(!audioEnabled);
    } else if (!audioEnabled) {
      // User didn't have audio track initially; attempt to acquire it now
      try {
        const aStream = await navigator.mediaDevices.getUserMedia({
          audio: selectedAudioDeviceId ? { deviceId: { exact: selectedAudioDeviceId } } : true,
        });
        const aTrack = aStream.getAudioTracks()[0];
        if (aTrack) {
          streamRef.current.addTrack(aTrack);
          setAudioEnabled(true);
          const updated = new MediaStream(streamRef.current.getTracks());
          streamRef.current = updated;
          setStream(updated);
        }
      } catch (err) {
        console.warn("Could not activate microphone:", err);
      }
    }
  };

  // Handle Video Toggle in Lobby
  const handleToggleVideo = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (track) {
      track.enabled = !videoEnabled;
      setVideoEnabled(!videoEnabled);
    } else if (!videoEnabled) {
      // User didn't have video track initially; attempt to acquire it now
      try {
        const vStream = await navigator.mediaDevices.getUserMedia({
          video: selectedVideoDeviceId
            ? { deviceId: { exact: selectedVideoDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        const vTrack = vStream.getVideoTracks()[0];
        if (vTrack) {
          streamRef.current.addTrack(vTrack);
          setVideoEnabled(true);
          const updated = new MediaStream(streamRef.current.getTracks());
          streamRef.current = updated;
          setStream(updated);
          if (videoRef.current) {
            videoRef.current.srcObject = updated;
            videoRef.current.play().catch(() => {});
          }
        }
      } catch (err) {
        console.warn("Could not activate camera:", err);
      }
    }
  };

  // Dynamic Device Switchers
  const handleSelectAudioDevice = async (deviceId: string) => {
    setSelectedAudioDeviceId(deviceId);
    if (!streamRef.current) return;
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: deviceId } },
      });
      const newTrack = newStream.getAudioTracks()[0];
      const oldTrack = streamRef.current.getAudioTracks()[0];
      if (oldTrack) {
        oldTrack.stop();
        streamRef.current.removeTrack(oldTrack);
      }
      if (newTrack) {
        newTrack.enabled = audioEnabled;
        streamRef.current.addTrack(newTrack);
      }
      const updated = new MediaStream(streamRef.current.getTracks());
      streamRef.current = updated;
      setStream(updated);
    } catch (err) {
      console.warn("Failed switching audio device:", err);
    }
  };

  const handleSelectVideoDevice = async (deviceId: string) => {
    setSelectedVideoDeviceId(deviceId);
    if (!streamRef.current) return;
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      const newTrack = newStream.getVideoTracks()[0];
      const oldTrack = streamRef.current.getVideoTracks()[0];
      if (oldTrack) {
        oldTrack.stop();
        streamRef.current.removeTrack(oldTrack);
      }
      if (newTrack) {
        newTrack.enabled = videoEnabled;
        streamRef.current.addTrack(newTrack);
        if (videoRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch(() => {});
        }
      }
      const updated = new MediaStream(streamRef.current.getTracks());
      streamRef.current = updated;
      setStream(updated);
    } catch (err) {
      console.warn("Failed switching video device:", err);
    }
  };

  // Join handler - sets isJoiningRef so unmount cleanup preserves the active tracks
  const handleJoinConsultation = () => {
    isJoiningRef.current = true;
    onJoin({
      audioEnabled,
      videoEnabled,
      audioDeviceId: selectedAudioDeviceId || undefined,
      videoDeviceId: selectedVideoDeviceId || undefined,
      audioOutputDeviceId: selectedAudioOutputDeviceId || undefined,
      stream: streamRef.current || new MediaStream(),
    });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[82vh] w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">
      {/* Return Navigation */}
      <div className="w-full flex items-center justify-between mb-4">
        <Link
          href={returnUrl}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          {isPractitioner ? "Back to Appointment Details" : "Back to Appointments"}
        </Link>
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>End-to-End Encrypted Consultation</span>
        </div>
      </div>

      {/* Main Enclosure */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch bg-card border rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm">
        {/* Left Column (7 cols): Camera Preview & Hardware controls */}
        <div className="lg:col-span-7 flex flex-col items-center justify-between gap-4">
          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800 flex items-center justify-center shadow-md">
            <video
              ref={(el) => {
                videoRef.current = el;
                if (el && stream && el.srcObject !== stream) {
                  el.muted = true;
                  el.srcObject = stream;
                  el.play().catch(() => {});
                }
              }}
              autoPlay
              playsInline
              muted
              className={cn(
                "w-full h-full object-cover scale-x-[-1]",
                (!videoEnabled || !stream) && "hidden",
              )}
            />
            {(!videoEnabled || !stream) && (
              <div className="flex flex-col items-center justify-center gap-2 text-zinc-400">
                <VideoOff className="h-12 w-12 text-zinc-600" />
                <span className="text-sm font-medium">Camera is disabled</span>
              </div>
            )}

            {/* Input Level Overlay */}
            <div className="absolute top-3 right-3 bg-zinc-900/80 backdrop-blur border border-zinc-700/60 rounded-full px-3 py-1.5 flex items-center gap-2">
              <span className="text-[11px] text-zinc-300 font-medium">Mic:</span>
              <AudioWaveform volume={micVolume} isSpeaking={isMicSpeaking} barCount={4} />
            </div>

            {/* In-Preview Controls */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-zinc-900/85 backdrop-blur border border-zinc-700/60 rounded-full px-4 py-2 shadow-lg">
              <Button
                type="button"
                size="icon"
                variant={audioEnabled ? "secondary" : "destructive"}
                onClick={handleToggleAudio}
                className="h-10 w-10 rounded-full"
                title={audioEnabled ? "Mute Microphone" : "Unmute Microphone"}
              >
                {audioEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              </Button>

              <Button
                type="button"
                size="icon"
                variant={videoEnabled ? "secondary" : "destructive"}
                onClick={handleToggleVideo}
                className="h-10 w-10 rounded-full"
                title={videoEnabled ? "Turn Off Camera" : "Turn On Camera"}
              >
                {videoEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
              </Button>

              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={() => setIsSettingsOpen(true)}
                className="h-10 w-10 rounded-full border-zinc-700 hover:bg-zinc-800 text-zinc-200"
                title="Hardware Settings"
              >
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {permissionNotice && (
            <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-md p-2.5 w-full text-center">
              {permissionNotice}
            </p>
          )}

          <p className="text-xs text-muted-foreground text-center">
            Test your voice and video framing before joining. You can adjust your devices at any point during the session.
          </p>
        </div>

        {/* Right Column (5 cols): Consultation Info & Join Action */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full gap-6 py-1">
          <div className="flex flex-col gap-5">
            <div className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ready for Consultation</span>
            </div>

            <div className="flex flex-col gap-2.5">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                {serviceName}
              </h2>
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9 border">
                  <AvatarImage src={partnerImage || undefined} alt={partnerName} />
                  <AvatarFallback className="text-xs font-semibold">
                    {partnerName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="text-[11px] text-muted-foreground leading-tight">Consultation with</span>
                  <span className="text-sm font-semibold text-foreground">{partnerName}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 rounded-xl bg-muted/50 p-4 border border-border/60 text-xs sm:text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Date:</span>
                <span className="font-medium text-foreground">{appointmentDate}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Scheduled Time:</span>
                <span className="font-medium text-foreground">
                  {formatTime(startTime)} – {formatTime(endTime)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Duration:</span>
                <span className="font-medium text-foreground">{serviceDuration} minutes</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-2">
            <Button
              type="button"
              size="lg"
              onClick={handleJoinConsultation}
              className="w-full text-sm font-semibold py-6 shadow-sm"
            >
              {isPractitioner ? "Start Clinical Consultation" : "Join Consultation"}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              Your audio and video will be securely transmitted in real-time.
            </p>
          </div>
        </div>
      </div>

      <DeviceSettingsDialog
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        selectedAudioDeviceId={selectedAudioDeviceId}
        selectedVideoDeviceId={selectedVideoDeviceId}
        selectedAudioOutputDeviceId={selectedAudioOutputDeviceId}
        onSelectAudioDevice={handleSelectAudioDevice}
        onSelectVideoDevice={handleSelectVideoDevice}
        onSelectAudioOutputDevice={setSelectedAudioOutputDeviceId}
        micVolume={micVolume}
        isMicSpeaking={isMicSpeaking}
      />
    </div>
  );
}
