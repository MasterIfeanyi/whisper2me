"use client";

import { useCallback, useEffect, useState } from "react";
import { MAX_RECORDING_SECONDS } from "@/lib/constants";
import { formatSeconds, getOrCreateClientId } from "@/lib/audio";
import { useWhisperPlayer } from "@/hooks/useWhisperPlayer";
import { useWhisperRecorder } from "@/hooks/useWhisperRecorder";
import { ActionButton } from "@/components/ActionButton";
import { MicrophoneIcon, SpeakerIcon, StopIcon } from "@/components/Icons";

const DEFAULT_STATUS = "Tap speaker to listen, or mic to whisper (20s max).";

export const WhisperStudio = () => {
  const [status, setStatus] = useState({
    text: DEFAULT_STATUS,
    isError: false,
  });
  const [counts, setCounts] = useState({
    fromStrangers: 0,
    totalAvailable: 0,
  });

  const handleStatusChange = useCallback((text, isError = false) => {
    setStatus({ text, isError });
  }, []);

  const fetchCountsPayload = useCallback(async () => {
    const listenerId = getOrCreateClientId();
    const response = await fetch(
      `/api/whispers?listenerId=${encodeURIComponent(listenerId)}`,
      { cache: "no-store" }
    );
    if (!response.ok) return null;
    const data = await response.json();
    return {
      fromStrangers: Number(data.fromStrangers || 0),
      totalAvailable: Number(data.totalAvailable || 0),
    };
  }, []);

  const refreshCounts = useCallback(async () => {
    try {
      const nextCounts = await fetchCountsPayload();
      if (nextCounts) setCounts(nextCounts);
    } catch {
      // Non-critical queue count refresh.
    }
  }, [fetchCountsPayload]);

  useEffect(() => {
    let cancelled = false;
    fetchCountsPayload()
      .then((nextCounts) => {
        if (!cancelled && nextCounts) setCounts(nextCounts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [fetchCountsPayload]);

  const recorder = useWhisperRecorder({
    onUploaded: refreshCounts,
    onStatusChange: handleStatusChange,
  });

  const player = useWhisperPlayer({
    onFinished: refreshCounts,
    onStatusChange: handleStatusChange,
  });

  const speakerSublabel = player.isPlaying
    ? formatSeconds(player.remainingSeconds)
    : counts.fromStrangers > 0
      ? `${counts.fromStrangers} waiting`
      : "random";

  const micSublabel = recorder.isRecording
    ? formatSeconds(recorder.remainingSeconds)
    : `${MAX_RECORDING_SECONDS}s max`;

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-zinc-950 px-6 py-12 text-zinc-100">
      <div className="flex w-full max-w-md flex-col items-center gap-10">
        <header className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-50">
            whisper2me
          </h1>
          <p className="text-sm text-zinc-400">
            Say something to a random stranger. Heard once, gone forever.
          </p>
        </header>

        <div className="flex flex-row items-center justify-center gap-10">
          <ActionButton
            label={player.isPlaying ? "Stop" : "Listen"}
            sublabel={speakerSublabel}
            tone="speaker"
            isActive={player.isPlaying}
            isBusy={player.isLoading}
            disabled={recorder.isRecording || recorder.isUploading}
            progress={player.progress}
            onClick={player.playRandomWhisper}
          >
            {player.isPlaying ? <StopIcon /> : <SpeakerIcon />}
          </ActionButton>

          <ActionButton
            label={recorder.isRecording ? "Send" : "Whisper"}
            sublabel={micSublabel}
            tone="mic"
            isActive={recorder.isRecording}
            isBusy={recorder.isUploading}
            disabled={player.isPlaying || player.isLoading}
            progress={recorder.progress}
            onClick={recorder.toggleRecording}
          >
            {recorder.isRecording ? <StopIcon /> : <MicrophoneIcon />}
          </ActionButton>
        </div>

        <p
          role="status"
          aria-live="polite"
          className={`min-h-[24px] text-center text-sm ${
            status.isError ? "text-rose-400" : "text-zinc-400"
          }`}
        >
          {status.text}
        </p>
      </div>
    </main>
  );
};
