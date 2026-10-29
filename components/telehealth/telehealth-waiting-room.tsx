"use client";

import { useEffect, useRef } from "react";
import { Loader2, ShieldCheck, HeartHandshake, Mic, MicOff, Video, VideoOff, PhoneOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AudioWaveform } from "./audio-waveform";
import { cn } from "@/lib/utils";

interface TelehealthWaitingRoomProps {
  practitionerName: string;
  serviceName: string;
  serviceDuration: number;
  localStream: MediaStream | null;
  isAudioMuted: boolean;
  isVideoDisabled: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onLeave: () => void;
  micVolume?: number;
  isMicSpeaking?: boolean;
}

export function TelehealthWaitingRoom({
  practitionerName,
  serviceName,
  serviceDuration,
  localStream,
  isAudioMuted,
  isVideoDisabled,
  onToggleAudio,
  onToggleVideo,
  onLeave,
  micVolume = 0,
  isMicSpeaking = false,
}: Readonly<TelehealthWaitingRoomProps>) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
      localVideoRef.current.play().catch(() => {});
    }
  }, [localStream, isVideoDisabled]);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-[75vh] w-full bg-card text-card-foreground rounded-2xl p-6 sm:p-12 overflow-hidden border border-border shadow-sm">
      {/* Background Calm Radial Gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.05)_0%,transparent_70%)] pointer-events-none" />

      {/* Main Content Box */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-lg mx-auto gap-6">
        <div className="relative flex items-center justify-center">
          <div className="h-20 w-20 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <HeartHandshake className="h-10 w-10 animate-pulse" />
          </div>
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-primary" />
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Waiting for {practitionerName}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Your practitioner has been notified and will connect shortly. Please stay on this screen while the secure line establishes.
          </p>
        </div>

        {/* Clinical Assurance Pill */}
        <div className="flex items-center gap-2 rounded-full bg-muted/60 border border-border px-4 py-1.5 text-xs text-muted-foreground font-medium">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>Confidential Clinical Consultation • {serviceDuration} min {serviceName}</span>
        </div>

        {/* Self-preview Mini Card */}
        <div className="relative w-52 aspect-video rounded-xl overflow-hidden bg-zinc-950 text-white border border-border shadow-md">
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
            className={cn(
              "w-full h-full object-cover scale-x-[-1]",
              (isVideoDisabled || !localStream) && "hidden",
            )}
          />
          {(isVideoDisabled || !localStream) && (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-zinc-400 text-[10px]">
              <VideoOff className="h-5 w-5 text-zinc-500" />
              <span>Camera Off</span>
            </div>
          )}

          {/* Audio Waveform in preview */}
          <div className="absolute top-1.5 right-1.5 bg-black/70 backdrop-blur rounded-full px-2 py-0.5">
            <AudioWaveform volume={micVolume} isSpeaking={isMicSpeaking} barCount={3} />
          </div>
        </div>

        {/* In-Waiting Controls */}
        <div className="flex items-center gap-3">
          <Button
            type="button"
            size="icon"
            variant={isAudioMuted ? "destructive" : "outline"}
            onClick={onToggleAudio}
            className={cn(
              "h-10 w-10 rounded-full shadow-sm",
              !isAudioMuted && "border-border bg-background text-foreground hover:bg-muted",
            )}
            title={isAudioMuted ? "Unmute" : "Mute"}
          >
            {isAudioMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>

          <Button
            type="button"
            size="icon"
            variant={isVideoDisabled ? "destructive" : "outline"}
            onClick={onToggleVideo}
            className={cn(
              "h-10 w-10 rounded-full shadow-sm",
              !isVideoDisabled && "border-border bg-background text-foreground hover:bg-muted",
            )}
            title={isVideoDisabled ? "Turn On Camera" : "Turn Off Camera"}
          >
            {isVideoDisabled ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={onLeave}
            className="text-xs text-muted-foreground hover:text-foreground gap-1.5"
          >
            <PhoneOff className="h-3.5 w-3.5" />
            <span>Leave Waiting Room</span>
          </Button>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
          <span>Listening for practitioner presence...</span>
        </div>
      </div>
    </div>
  );
}
