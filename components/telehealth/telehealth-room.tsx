"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ScreenShare,
  PhoneOff,
  Settings,
  ShieldCheck,
  PanelRightClose,
  PanelRightOpen,
  FileText,
  Briefcase,
  AlertCircle,
  Loader2,
  Clock,
  Sparkles,
  Save,
  FileX,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useWebRTC } from "@/hooks/use-webrtc";
import { useAudioAnalyser } from "@/hooks/use-audio-analyser";
import { AudioWaveform } from "./audio-waveform";
import { DeviceSettingsDialog } from "./device-settings-dialog";
import { TelehealthWaitingRoom } from "./telehealth-waiting-room";
import { SoapNoteEditor, SoapNoteEditorHandle } from "@/components/clinical-notes/soap-note-editor";
import { AppointmentItem } from "@/type/appointment";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import { CaseItem } from "@/type/case";
import { toast } from "sonner";

interface TelehealthRoomProps {
  appointment: AppointmentItem;
  currentUserId: string;
  currentUserProfileId: string;
  currentUserName: string;
  partnerProfileId?: string;
  partnerName: string;
  partnerImage: string | null;
  isPractitioner: boolean;
  roomId: string;
  returnUrl: string;
  initialStream: MediaStream;
  initialAudioEnabled?: boolean;
  initialVideoEnabled?: boolean;
  initialNote?: ClinicalNoteItem | null;
  linkedCase?: CaseItem | null;
}

// Synthesize pleasant clinical chime on connection
function playJoinChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.15); // E5
    osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.3); // G5

    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.75);
  } catch (err) {
    console.warn("Could not play chime:", err);
  }
}

export function TelehealthRoom({
  appointment,
  currentUserId,
  currentUserName,
  partnerName,
  partnerImage,
  isPractitioner,
  roomId,
  returnUrl,
  initialStream,
  initialAudioEnabled = true,
  initialVideoEnabled = true,
  initialNote,
  linkedCase,
}: Readonly<TelehealthRoomProps>) {
  const router = useRouter();

  // Consultation state
  const [isClientWaiting, setIsClientWaiting] = useState<boolean>(!isPractitioner);
  const [isSidePaneOpen, setIsSidePaneOpen] = useState<boolean>(isPractitioner);
  const [activeSideTab, setActiveSideTab] = useState<"soap" | "case">("soap");
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [showEndDialog, setShowEndDialog] = useState<boolean>(false);
  const [showCompletedModal, setShowCompletedModal] = useState<boolean>(false);
  const [isEnding, startEnding] = useTransition();

  // Selected device IDs
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState<string>("");
  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState<string>("");
  const [selectedAudioOutputDeviceId, setSelectedAudioOutputDeviceId] = useState<string>("");

  // Elapsed Session Timer
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const serviceDurationMinutes = appointment.service?.duration || 50;
  const bookedSeconds = serviceDurationMinutes * 60;

  // WebRTC Hook
  const {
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
    startConsultation,
    toggleAudio,
    toggleVideo,
    toggleScreenShare,
    endConsultation,
    switchDevice,
    switchAudioOutput,
  } = useWebRTC({
    roomId,
    userId: currentUserId,
    userName: currentUserName,
    isPractitioner,
    initialAudioEnabled,
    initialVideoEnabled,
    onPeerJoined: () => {
      setIsClientWaiting(false);
      playJoinChime();
      toast.success(`${partnerName} joined the consultation.`);
    },
    onCallEnded: () => {
      setShowCompletedModal(true);
    },
  });

  // Video and audio element refs
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const soapNoteRef = useRef<SoapNoteEditorHandle | null>(null);

  // Audio Analysers for dynamic waveform & active speaker rings
  const { volume: localMicVolume, isSpeaking: isLocalSpeaking } = useAudioAnalyser(localStream);
  const { volume: remoteMicVolume, isSpeaking: isRemoteSpeaking } = useAudioAnalyser(remoteStream);

  // Compute live video track statuses to guarantee video vs avatar switching
  const hasRemoteVideo = Boolean(
    remoteStream &&
    remoteStream.getVideoTracks().length > 0 &&
    remoteStream.getVideoTracks().some((t) => t.readyState === "live" && t.enabled) &&
    !peerVideoDisabled
  );

  const hasLocalVideo = Boolean(
    localStream &&
    localStream.getVideoTracks().length > 0 &&
    localStream.getVideoTracks().some((t) => t.readyState === "live" && t.enabled) &&
    !isVideoDisabled
  );

  // Start consultation upon mount with the stream from the lobby
  useEffect(() => {
    startConsultation(initialStream);
  }, [startConsultation, initialStream]);

  // Attach remote stream to dedicated audio element for reliable, uninterrupted sound
  useEffect(() => {
    const audioEl = remoteAudioRef.current;
    if (audioEl && remoteStream) {
      if (audioEl.srcObject !== remoteStream) {
        audioEl.srcObject = remoteStream;
      }
      audioEl.play().catch((err) => {
        console.warn("Remote audio waiting for user gesture:", err);
      });
    }

    const unlockAudio = () => {
      if (remoteAudioRef.current && remoteAudioRef.current.paused) {
        remoteAudioRef.current.play().catch(() => {});
      }
    };
    window.addEventListener("click", unlockAudio, { once: true });
    window.addEventListener("touchstart", unlockAudio, { once: true });
    return () => {
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
  }, [remoteStream, isClientWaiting]);

  // Attach remote stream to video element (kept muted in DOM so video frames render freely without autoplay blocking)
  useEffect(() => {
    const videoEl = remoteVideoRef.current;
    if (videoEl && remoteStream) {
      videoEl.muted = true;
      if (videoEl.srcObject !== remoteStream) {
        videoEl.srcObject = remoteStream;
      }
      videoEl.play().catch((err) => {
        console.warn("Remote video play deferred:", err);
      });
      setIsClientWaiting(false);
    }
  }, [remoteStream, peerVideoDisabled, isClientWaiting]);

  // Attach local stream to preview element (strictly muted to prevent feedback loop and autoplay rejection)
  useEffect(() => {
    const videoEl = localVideoRef.current;
    if (videoEl && localStream) {
      videoEl.muted = true;
      if (videoEl.srcObject !== localStream) {
        videoEl.srcObject = localStream;
      }
      videoEl.play().catch((err) => {
        console.warn("Local video play deferred:", err);
      });
    }
  }, [localStream, isVideoDisabled, isClientWaiting]);

  // Live Timer Interval
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Format Elapsed Time
  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const isOvertime = elapsedSeconds > bookedSeconds;
  const overtimeSeconds = isOvertime ? elapsedSeconds - bookedSeconds : 0;

  // Practitioner Action: End Consultation with Saving Notes
  const handleEndWithSaving = () => {
    startEnding(async () => {
      if (soapNoteRef.current) {
        toast.info("Saving clinical notes...");
        const saved = await soapNoteRef.current.saveDraft();
        if (!saved) {
          toast.error("Please provide a note title in the SOAP tab before concluding with notes.");
          return;
        }
      }

      const response = await fetch(`/api/appointments/${appointment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "COMPLETED" }),
      });
      const res = await response.json();
      if (!response.ok || !res.success) {
        toast.error(res.error ?? "Failed to finalize appointment status.");
        return;
      }
      toast.success("Consultation concluded and notes saved.");
      await endConsultation();
      router.push(returnUrl);
    });
  };

  // Practitioner Action: End Consultation without Saving Notes
  const handleEndWithoutSaving = () => {
    startEnding(async () => {
      const response = await fetch(`/api/appointments/${appointment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "COMPLETED" }),
      });
      const res = await response.json();
      if (!response.ok || !res.success) {
        toast.error(res.error ?? "Failed to finalize appointment status.");
        return;
      }
      toast.success("Consultation concluded without saving notes.");
      await endConsultation();
      router.push(returnUrl);
    });
  };

  // Client Action: Leave Consultation or Complete Feedback
  const handleClientLeave = () => {
    router.push(returnUrl);
  };

  const handleClientExitToFeedback = () => {
    router.push(`/portal/appointments?feedbackAppointmentId=${appointment.id}`);
  };

  // If Client is waiting for practitioner to enter
  if (isClientWaiting && !peerConnected && !isPractitioner) {
    return (
      <TelehealthWaitingRoom
        practitionerName={partnerName}
        serviceName={appointment.service?.service_name ?? "Session"}
        serviceDuration={serviceDurationMinutes}
        localStream={localStream}
        isAudioMuted={isAudioMuted}
        isVideoDisabled={isVideoDisabled}
        onToggleAudio={toggleAudio}
        onToggleVideo={toggleVideo}
        onLeave={handleClientLeave}
        micVolume={localMicVolume}
        isMicSpeaking={isLocalSpeaking}
      />
    );
  }

  return (
    <div className="relative flex flex-col w-full min-h-[82vh] rounded-2xl bg-card text-card-foreground overflow-hidden border border-border shadow-lg">
      {/* 1. Clinical Header Bar */}
      <header className="relative z-10 flex items-center justify-between px-5 py-3.5 bg-card/95 backdrop-blur border-b border-border">
        {/* Left: Consultation Title & Role */}
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9 border border-border">
            <AvatarImage src={partnerImage || undefined} alt={partnerName} />
            <AvatarFallback className="bg-muted text-xs font-semibold text-foreground">
              {partnerName.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">{partnerName}</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                {isPractitioner ? "Client" : "Practitioner"}
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground">
              {appointment.service?.service_name ?? "Clinical Consultation"} • {serviceDurationMinutes} min
            </span>
          </div>
        </div>

        {/* Center: Live Timer with Soft Overtime Display */}
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium border",
              isOvertime
                ? "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400"
                : "bg-muted/70 border-border text-foreground",
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>
              {formatTimer(elapsedSeconds)} / {formatTimer(bookedSeconds)}
            </span>
            {isOvertime && (
              <span className="text-[10px] font-sans font-semibold text-amber-700 dark:text-amber-300">
                (+{formatTimer(overtimeSeconds)} overtime)
              </span>
            )}
          </div>
        </div>

        {/* Right: Security Badge & Practitioner Clinical Pane Toggle */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium bg-muted/50 border border-border px-2.5 py-1 rounded-full">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                connectionStatus === "connected"
                  ? "bg-emerald-500 animate-pulse"
                  : connectionStatus === "connecting"
                    ? "bg-amber-500 animate-pulse"
                    : connectionStatus === "waiting"
                      ? "bg-sky-500 animate-pulse"
                      : "bg-muted-foreground/50",
              )}
            />
            <span className="capitalize">
              {connectionStatus === "waiting"
                ? `Waiting for ${isPractitioner ? "client" : "practitioner"}`
                : connectionStatus}
            </span>
            <span className="text-muted-foreground/40">&bull;</span>
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span>Encrypted P2P</span>
          </div>

          {isPractitioner && (
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => setIsSidePaneOpen(!isSidePaneOpen)}
              className="text-xs border-border text-foreground hover:bg-muted gap-1.5 h-8 px-2.5 shadow-2xs font-medium"
            >
              {isSidePaneOpen ? (
                <>
                  <PanelRightClose className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Hide Notes</span>
                </>
              ) : (
                <>
                  <PanelRightOpen className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Clinical Notes</span>
                </>
              )}
            </Button>
          )}
        </div>
      </header>

      {/* 2. Main Stage (Split View for Practitioner, Theater for Client) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden relative bg-muted/20">
        {/* Left Video Stage (12 cols if side-pane closed, 7-8 cols if open) */}
        <div
          className={cn(
            "relative flex items-center justify-center p-4 transition-all duration-300",
            isPractitioner && isSidePaneOpen ? "lg:col-span-7 xl:col-span-8" : "lg:col-span-12",
          )}
        >
          {/* Main Remote Frame */}
          <div className="relative w-full h-full min-h-[55vh] flex items-center justify-center rounded-xl overflow-hidden bg-zinc-950 text-white border border-border shadow-md">
            {/* Dedicated Remote Audio Element decoupled from video rendering */}
            <audio
              id="remote-telehealth-audio"
              ref={(el) => {
                remoteAudioRef.current = el;
                if (el && remoteStream && el.srcObject !== remoteStream) {
                  el.srcObject = remoteStream;
                  el.play().catch(() => {});
                }
              }}
              autoPlay
              playsInline
            />
            <video
              id="remote-telehealth-video"
              ref={(el) => {
                remoteVideoRef.current = el;
                if (el && remoteStream && el.srcObject !== remoteStream) {
                  el.muted = true;
                  el.srcObject = remoteStream;
                  el.play().catch(() => {});
                }
              }}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={(e) => {
                const el = e.target as HTMLVideoElement;
                el.muted = true;
                el.play().catch(() => {});
              }}
              className={cn(
                "w-full h-full object-cover",
                !hasRemoteVideo && "hidden",
              )}
            />
            {!hasRemoteVideo && (
              // Audio-First Avatar View with Dynamic Audio Waveform
              <div className="flex flex-col items-center justify-center gap-4 text-center p-6">
                <div
                  className={cn(
                    "relative rounded-full p-1 transition-all duration-300",
                    isRemoteSpeaking ? "ring-4 ring-primary shadow-lg shadow-primary/20 scale-105" : "",
                  )}
                >
                  <Avatar className="h-28 w-28 sm:h-36 sm:w-36 border-2 border-white/20">
                    <AvatarImage src={partnerImage || undefined} alt={partnerName} />
                    <AvatarFallback className="bg-zinc-800 text-2xl font-bold text-white">
                      {partnerName.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {peerAudioMuted && (
                    <div className="absolute bottom-1 right-1 bg-destructive text-destructive-foreground p-1.5 rounded-full border border-zinc-950 shadow">
                      <MicOff className="h-4 w-4" />
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center gap-1">
                  <h3 className="text-lg font-semibold text-white">{partnerName}</h3>
                  <div className="flex items-center gap-2">
                    {peerConnected ? (
                      <>
                        <AudioWaveform
                          volume={remoteMicVolume}
                          isSpeaking={isRemoteSpeaking}
                          barCount={6}
                          activeColor="bg-primary"
                        />
                        <span className="text-xs text-zinc-300">
                          {isRemoteSpeaking ? "Speaking" : !hasRemoteVideo ? "Audio Consultation" : "Connected"}
                        </span>
                      </>
                    ) : connectionStatus === "failed" && errorMessage ? (
                      <span className="text-xs text-destructive max-w-sm">
                        {errorMessage}
                      </span>
                    ) : (
                      <span className="text-xs text-zinc-400 animate-pulse">
                        Waiting for {isPractitioner ? "client" : "practitioner"} to connect...
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Remote Status Overlays */}
            <div className="absolute top-3 left-3 flex items-center gap-2 bg-black/75 backdrop-blur border border-white/15 rounded-full px-3 py-1 text-white">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  peerConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500 animate-pulse",
                )}
              />
              <span className="text-xs font-medium text-white">
                {partnerName} {!peerConnected && "(Offline)"}
              </span>
              {peerAudioMuted && <MicOff className="h-3 w-3 text-destructive ml-1" />}
            </div>

            {/* Local Picture-in-Picture Self-View (Bottom-Right) */}
            <div className="absolute bottom-4 right-4 w-36 sm:w-48 aspect-video rounded-xl overflow-hidden bg-zinc-900 border-2 border-white/20 shadow-xl z-20 text-white">
              <video
                ref={(el) => {
                  localVideoRef.current = el;
                  if (el && localStream && el.srcObject !== localStream) {
                    el.muted = true;
                    el.srcObject = localStream;
                    el.play().catch(() => {});
                  }
                }}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={(e) => {
                  const el = e.target as HTMLVideoElement;
                  el.muted = true;
                  el.play().catch(() => {});
                }}
                className={cn(
                  "w-full h-full object-cover scale-x-[-1]",
                  !hasLocalVideo && "hidden",
                )}
              />
              {!hasLocalVideo && (
                <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-800 text-zinc-400 gap-1 text-[10px]">
                  <VideoOff className="h-4 w-4 text-zinc-500" />
                  <span>Your Camera Off</span>
                </div>
              )}

              {/* Local Mic Volume Indicator */}
              <div className="absolute top-1.5 right-1.5 bg-black/70 backdrop-blur rounded-full px-1.5 py-0.5">
                <AudioWaveform volume={localMicVolume} isSpeaking={isLocalSpeaking} barCount={3} />
              </div>

              {/* Local Indicator Badge */}
              <div className="absolute bottom-1.5 left-1.5 bg-black/70 backdrop-blur rounded-md px-1.5 py-0.5 text-[9px] text-white font-medium">
                You {isAudioMuted && "(Muted)"}
              </div>
            </div>
          </div>
        </div>

        {/* Right Collapsible Clinical Side-Pane (Practitioner Only) */}
        {isPractitioner && isSidePaneOpen && (
          <aside className="lg:col-span-5 xl:col-span-4 flex flex-col bg-card border-l border-border overflow-y-auto max-h-[calc(100vh-14rem)] p-4 text-card-foreground">
            {/* Segmented Tab Controls */}
            <div className="grid w-full grid-cols-2 bg-muted p-1 rounded-lg text-xs mb-3 border border-border/50">
              <button
                type="button"
                onClick={() => setActiveSideTab("soap")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md font-medium transition",
                  activeSideTab === "soap"
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>SOAP Notes</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSideTab("case")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md font-medium transition",
                  activeSideTab === "case"
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Briefcase className="h-3.5 w-3.5" />
                <span>Case History</span>
              </button>
            </div>

            {/* SOAP Note Drafting Tab */}
            {activeSideTab === "soap" && (
              <div className="flex-1 flex flex-col outline-none">
                <SoapNoteEditor
                  appointmentId={appointment.id}
                  initialNote={initialNote}
                  editorRef={soapNoteRef}
                  onSaved={() => toast.success("In-call SOAP note draft saved.")}
                />
              </div>
            )}

            {/* Case Dossier Tab */}
            {activeSideTab === "case" && (
              <div className="flex-1 flex flex-col gap-3 outline-none text-xs">
                {linkedCase ? (
                  <div className="flex flex-col gap-3">
                    <div className="rounded-xl border border-border bg-muted/40 p-3.5 flex flex-col gap-1.5 text-foreground">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                        Active Episode of Care
                      </span>
                      <h4 className="text-sm font-semibold text-foreground">{linkedCase.case_title}</h4>
                      <p className="text-muted-foreground text-xs leading-relaxed">
                        {linkedCase.case_description || "No case description provided."}
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/40 p-3.5 flex flex-col gap-2 text-foreground">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                        Client Dossier
                      </span>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Full Name:</span>
                        <span className="font-medium text-foreground">{partnerName}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Email:</span>
                        <span className="font-medium text-foreground">{appointment.client?.email || "N/A"}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Phone:</span>
                        <span className="font-medium text-foreground">{appointment.client?.phone_number || "N/A"}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
                    No linked clinical case found for this appointment.
                  </div>
                )}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* 3. Floating Clinical Control Dock (Bottom) */}
      <footer className="relative z-10 flex items-center justify-center gap-3 px-4 py-3.5 bg-card/95 backdrop-blur border-t border-border">
        {/* Microphone Toggle */}
        <Button
          type="button"
          size="icon"
          variant={isAudioMuted ? "destructive" : "outline"}
          onClick={toggleAudio}
          className={cn(
            "h-11 w-11 rounded-full shadow-sm",
            !isAudioMuted && "border-border bg-background text-foreground hover:bg-muted",
          )}
          title={isAudioMuted ? "Unmute Microphone" : "Mute Microphone"}
        >
          {isAudioMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </Button>

        {/* Camera Toggle */}
        <Button
          type="button"
          size="icon"
          variant={isVideoDisabled ? "destructive" : "outline"}
          onClick={toggleVideo}
          className={cn(
            "h-11 w-11 rounded-full shadow-sm",
            !isVideoDisabled && "border-border bg-background text-foreground hover:bg-muted",
          )}
          title={isVideoDisabled ? "Turn On Camera" : "Turn Off Camera"}
        >
          {isVideoDisabled ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
        </Button>

        {/* Screen Share Toggle */}
        <Button
          type="button"
          size="icon"
          variant={isScreenSharing ? "default" : "outline"}
          onClick={toggleScreenShare}
          className={cn(
            "h-11 w-11 rounded-full shadow-sm",
            !isScreenSharing && "border-border bg-background text-foreground hover:bg-muted",
          )}
          title={isScreenSharing ? "Stop Sharing Screen" : "Share Screen"}
        >
          <ScreenShare className="h-5 w-5" />
        </Button>

        {/* Device Settings */}
        <Button
          type="button"
          size="icon"
          variant="outline"
          onClick={() => setIsSettingsOpen(true)}
          className="h-11 w-11 rounded-full border-border bg-background text-foreground hover:bg-muted shadow-sm"
          title="Hardware & Audio Settings"
        >
          <Settings className="h-5 w-5" />
        </Button>

        {/* End / Leave Consultation Action */}
        {isPractitioner ? (
          <Button
            type="button"
            variant="destructive"
            onClick={() => setShowEndDialog(true)}
            className="h-11 px-5 rounded-full font-semibold text-xs gap-2 ml-2 shadow-sm"
          >
            <PhoneOff className="h-4 w-4" />
            <span>End Consultation</span>
          </Button>
        ) : (
          <Button
            type="button"
            variant="destructive"
            onClick={handleClientLeave}
            className="h-11 px-5 rounded-full font-semibold text-xs gap-2 ml-2 shadow-sm"
          >
            <PhoneOff className="h-4 w-4" />
            <span>Leave Call</span>
          </Button>
        )}
      </footer>

      {/* Practitioner "End Consultation" Confirmation Dialog */}
      <Dialog open={showEndDialog} onOpenChange={setShowEndDialog}>
        <DialogContent className="sm:max-w-md bg-background border-border text-foreground shadow-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Conclude Telehealth Consultation
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs leading-relaxed">
              How would you like to conclude this clinical consultation? The appointment status will be marked as <strong className="text-foreground">COMPLETED</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2.5 py-3">
            {/* 1. End with Saving */}
            <Button
              type="button"
              variant="default"
              onClick={handleEndWithSaving}
              disabled={isEnding}
              className="w-full justify-between h-auto py-3 px-4 text-xs font-semibold shadow-xs"
            >
              <div className="flex items-center gap-2.5 text-left">
                <Save className="h-4 w-4 shrink-0" />
                <div className="flex flex-col">
                  <span>Save Notes & End Consultation</span>
                  <span className="text-[10px] font-normal opacity-85">Saves current SOAP note draft and completes session</span>
                </div>
              </div>
              {isEnding && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
            </Button>

            {/* 2. End without Saving */}
            <Button
              type="button"
              variant="outline"
              onClick={handleEndWithoutSaving}
              disabled={isEnding}
              className="w-full justify-between h-auto py-3 px-4 text-xs font-medium border-border text-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 shadow-2xs"
            >
              <div className="flex items-center gap-2.5 text-left">
                <FileX className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="flex flex-col">
                  <span>End Without Saving</span>
                  <span className="text-[10px] text-muted-foreground">Discards unsaved note drafts and completes session</span>
                </div>
              </div>
              {isEnding && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
            </Button>
          </div>

          <DialogFooter className="mt-1 sm:justify-start">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowEndDialog(false)}
              disabled={isEnding}
              className="w-full text-xs text-muted-foreground hover:text-foreground"
            >
              Cancel (Return to Consultation)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Client "Consultation Ended" Dismissal Modal */}
      <Dialog open={showCompletedModal} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md bg-background border-border text-foreground shadow-lg">
          <DialogHeader>
            <div className="h-12 w-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-2">
              <Sparkles className="h-6 w-6" />
            </div>
            <DialogTitle className="text-foreground text-lg">Consultation Concluded</DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs leading-relaxed">
              Dr. {partnerName} has ended the session. Thank you for attending your consultation today. Your reflections and feedback help us ensure high quality care.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-4 flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              size="sm"
              onClick={handleClientExitToFeedback}
              className="w-full font-semibold text-xs py-5"
            >
              Proceed to Session Feedback
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hardware Settings Dialog */}
      <DeviceSettingsDialog
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        selectedAudioDeviceId={selectedAudioDeviceId}
        selectedVideoDeviceId={selectedVideoDeviceId}
        selectedAudioOutputDeviceId={selectedAudioOutputDeviceId}
        onSelectAudioDevice={(deviceId) => {
          setSelectedAudioDeviceId(deviceId);
          switchDevice("audio", deviceId);
        }}
        onSelectVideoDevice={(deviceId) => {
          setSelectedVideoDeviceId(deviceId);
          switchDevice("video", deviceId);
        }}
        onSelectAudioOutputDevice={(deviceId) => {
          setSelectedAudioOutputDeviceId(deviceId);
          switchAudioOutput(deviceId);
        }}
        micVolume={localMicVolume}
        isMicSpeaking={isLocalSpeaking}
      />
    </div>
  );
}
