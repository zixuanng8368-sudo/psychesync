"use client";

import { useEffect, useState } from "react";
import { Mic, Video, Volume2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { AudioWaveform } from "./audio-waveform";

interface MediaDeviceInfoState {
  audioInputs: MediaDeviceInfo[];
  audioOutputs: MediaDeviceInfo[];
  videoInputs: MediaDeviceInfo[];
}

interface DeviceSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedAudioDeviceId?: string;
  selectedVideoDeviceId?: string;
  selectedAudioOutputDeviceId?: string;
  onSelectAudioDevice: (deviceId: string) => void;
  onSelectVideoDevice: (deviceId: string) => void;
  onSelectAudioOutputDevice: (deviceId: string) => void;
  micVolume?: number;
  isMicSpeaking?: boolean;
}

export function DeviceSettingsDialog({
  open,
  onOpenChange,
  selectedAudioDeviceId,
  selectedVideoDeviceId,
  selectedAudioOutputDeviceId,
  onSelectAudioDevice,
  onSelectVideoDevice,
  onSelectAudioOutputDevice,
  micVolume = 0,
  isMicSpeaking = false,
}: Readonly<DeviceSettingsDialogProps>) {
  const [devices, setDevices] = useState<MediaDeviceInfoState>({
    audioInputs: [],
    audioOutputs: [],
    videoInputs: [],
  });

  useEffect(() => {
    if (!open) return;

    async function loadDevices() {
      try {
        if (!navigator.mediaDevices?.enumerateDevices) return;
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        setDevices({
          audioInputs: allDevices.filter((d) => d.kind === "audioinput"),
          audioOutputs: allDevices.filter((d) => d.kind === "audiooutput"),
          videoInputs: allDevices.filter((d) => d.kind === "videoinput"),
        });
      } catch (err) {
        console.error("Failed to enumerate media devices:", err);
      }
    }

    loadDevices();
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-background border-border text-foreground shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-foreground text-base font-semibold">
            Hardware & Audio Settings
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-xs">
            Configure your microphone, camera, and speaker devices for this consultation.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {/* Microphone Selector */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <Mic className="h-3.5 w-3.5 text-primary" />
                Microphone
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground">Input Level:</span>
                <AudioWaveform volume={micVolume} isSpeaking={isMicSpeaking} barCount={4} />
              </div>
            </div>
            <select
              value={selectedAudioDeviceId ?? ""}
              onChange={(e) => onSelectAudioDevice(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring transition-colors"
            >
              {devices.audioInputs.length === 0 ? (
                <option value="">Default Microphone</option>
              ) : (
                devices.audioInputs.map((device, idx) => (
                  <option key={device.deviceId || idx} value={device.deviceId}>
                    {device.label || `Microphone ${idx + 1}`}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Camera Selector */}
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <Video className="h-3.5 w-3.5 text-primary" />
              Camera
            </label>
            <select
              value={selectedVideoDeviceId ?? ""}
              onChange={(e) => onSelectVideoDevice(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring transition-colors"
            >
              {devices.videoInputs.length === 0 ? (
                <option value="">Default Camera</option>
              ) : (
                devices.videoInputs.map((device, idx) => (
                  <option key={device.deviceId || idx} value={device.deviceId}>
                    {device.label || `Camera ${idx + 1}`}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Speaker / Output Selector */}
          {devices.audioOutputs.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <Volume2 className="h-3.5 w-3.5 text-primary" />
                Speaker Output
              </label>
              <select
                value={selectedAudioOutputDeviceId ?? ""}
                onChange={(e) => onSelectAudioOutputDevice(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring transition-colors"
              >
                {devices.audioOutputs.map((device, idx) => (
                  <option key={device.deviceId || idx} value={device.deviceId}>
                    {device.label || `Speaker ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
