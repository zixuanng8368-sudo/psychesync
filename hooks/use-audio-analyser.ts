"use client";

import { useEffect, useRef, useState } from "react";

interface AudioAnalyserOptions {
  fftSize?: number;
  speakingThreshold?: number; // 0 to 100
  smoothingTimeConstant?: number;
}

export function useAudioAnalyser(
  stream: MediaStream | null,
  options: AudioAnalyserOptions = {},
) {
  const {
    fftSize = 256,
    speakingThreshold = 12,
    smoothingTimeConstant = 0.8,
  } = options;

  const [volume, setVolume] = useState<number>(0);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!stream || stream.getAudioTracks().length === 0) {
      const resetId = requestAnimationFrame(() => {
        setVolume(0);
        setIsSpeaking(false);
      });
      return () => cancelAnimationFrame(resetId);
    }

    const audioTrack = stream.getAudioTracks()[0];
    if (!audioTrack || !audioTrack.enabled) {
      const resetId = requestAnimationFrame(() => {
        setVolume(0);
        setIsSpeaking(false);
      });
      return () => cancelAnimationFrame(resetId);
    }

    let ensureRunning: (() => void) | null = null;

    try {
      // Create AudioContext if not initialized
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      // Resume immediately if suspended by browser autoplay policy
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }

      ensureRunning = () => {
        if (audioContextRef.current && audioContextRef.current.state === "suspended") {
          audioContextRef.current.resume().catch(() => {});
        }
      };
      window.addEventListener("click", ensureRunning);
      window.addEventListener("touchstart", ensureRunning);
      window.addEventListener("keydown", ensureRunning);

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = fftSize;
      analyser.smoothingTimeConstant = smoothingTimeConstant;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      sourceRef.current = source;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        // Calculate root mean square (RMS) or average level
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;
        const normalized = Math.min(100, Math.round((average / 128) * 100));

        setVolume(normalized);
        setIsSpeaking(normalized >= speakingThreshold);

        animationFrameRef.current = requestAnimationFrame(updateVolume);
      };

      updateVolume();
    } catch (err) {
      console.warn("Web Audio API not supported or error in AudioAnalyser:", err);
    }

    return () => {
      if (ensureRunning) {
        window.removeEventListener("click", ensureRunning);
        window.removeEventListener("touchstart", ensureRunning);
        window.removeEventListener("keydown", ensureRunning);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (sourceRef.current) {
        sourceRef.current.disconnect();
        sourceRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    };
  }, [stream, fftSize, speakingThreshold, smoothingTimeConstant]);

  return { volume, isSpeaking };
}
