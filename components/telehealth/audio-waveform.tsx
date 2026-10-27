"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface AudioWaveformProps {
  volume: number; // 0 to 100
  isSpeaking: boolean;
  barCount?: number;
  className?: string;
  activeColor?: string;
}

export function AudioWaveform({
  volume,
  isSpeaking,
  barCount = 4,
  className,
  activeColor = "bg-primary",
}: Readonly<AudioWaveformProps>) {
  // Generate bar heights based on volume and index
  const bars = Array.from({ length: barCount }, (_, i) => {
    if (!isSpeaking || volume === 0) {
      return 15; // idle minimum height %
    }
    // Create organic wave variation across bars
    const factor = Math.sin((i / (barCount - 1 || 1)) * Math.PI) * 0.5 + 0.5;
    const variation = i % 2 === 0 ? 6 : -4;
    const height = Math.min(100, Math.max(20, (volume * factor) + variation));
    return Math.round(height);
  });

  return (
    <div
      className={cn("flex items-center justify-center gap-1 h-5", className)}
      aria-label="Audio level indicator"
    >
      {bars.map((height, idx) => (
        <span
          key={idx}
          className={cn(
            "w-1 rounded-full transition-all duration-100 ease-out",
            isSpeaking ? activeColor : "bg-muted-foreground/30",
          )}
          style={{
            height: `${height}%`,
            opacity: isSpeaking ? 0.9 : 0.35,
          }}
        />
      ))}
    </div>
  );
}
