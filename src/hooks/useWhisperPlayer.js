"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getOrCreateClientId } from "@/lib/audio";

/**
 * Fetches a random stranger's whisper, plays it once, and deletes it on completion.
 */
export const useWhisperPlayer = ({ onFinished, onStatusChange }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const audioRef = useRef(null);
  const objectUrlRef = useRef("");
  const activeWhisperRef = useRef(null);

  const deleteWhisperFromDb = useCallback(async (whisper) => {
    if (!whisper?.id) return;
    const { id, listenerId } = whisper;
    activeWhisperRef.current = null;

    try {
      await fetch(
        `/api/whispers/${encodeURIComponent(id)}?listenerId=${encodeURIComponent(listenerId)}`,
        { method: "DELETE" }
      );
    } catch {
      // Claim TTL on the server guarantees eventual cleanup even on network failure.
    }
  }, []);

  const cleanupAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = "";
    }
    setIsPlaying(false);
    setProgress(0);
    setRemainingSeconds(0);
  }, []);

  const finishPlayback = useCallback(
    async (message, isError = false) => {
      const active = activeWhisperRef.current;
      cleanupAudio();
      await deleteWhisperFromDb(active);
      onStatusChange?.(message, isError);
      onFinished?.();
    },
    [cleanupAudio, deleteWhisperFromDb, onFinished, onStatusChange]
  );

  const playRandomWhisper = useCallback(async () => {
    if (isLoading) return;

    if (isPlaying) {
      await finishPlayback("Whisper stopped and removed.");
      return;
    }

    const listenerId = getOrCreateClientId();
    setIsLoading(true);
    onStatusChange?.("Finding a stranger's whisper...");

    try {
      const claimResponse = await fetch("/api/whispers/random", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listenerId }),
      });
      const claimPayload = await claimResponse.json().catch(() => ({}));

      if (!claimResponse.ok) {
        onStatusChange?.(
          claimPayload.error || "No whispers available right now.",
          claimResponse.status !== 404
        );
        onFinished?.();
        return;
      }

      const { whisper } = claimPayload;
      activeWhisperRef.current = { id: whisper.id, listenerId };

      const audioResponse = await fetch(whisper.audioUrl, {
        cache: "no-store",
      });
      if (!audioResponse.ok) {
        throw new Error("Could not load whisper audio.");
      }

      const audioBlob = await audioResponse.blob();
      const objectUrl = URL.createObjectURL(audioBlob);
      objectUrlRef.current = objectUrl;

      const audio = new Audio(objectUrl);
      audioRef.current = audio;

      const expectedDurationSec = (whisper.durationMs || 0) / 1000;
      setRemainingSeconds(expectedDurationSec);

      audio.ontimeupdate = () => {
        const total =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : expectedDurationSec;
        if (total > 0) {
          setProgress(Math.min(audio.currentTime / total, 1));
          setRemainingSeconds(Math.max(total - audio.currentTime, 0));
        }
      };

      audio.onended = () => {
        finishPlayback("Whisper heard and deleted forever.");
      };

      audio.onerror = () => {
        finishPlayback("Could not play this whisper audio.", true);
      };

      await audio.play();
      setIsPlaying(true);
      onStatusChange?.("Playing a stranger's whisper...");
    } catch (error) {
      await finishPlayback(
        error.message || "Unable to play whisper right now.",
        true
      );
    } finally {
      setIsLoading(false);
    }
  }, [finishPlayback, isLoading, isPlaying, onFinished, onStatusChange]);

  useEffect(() => {
    const handlePageHide = () => {
      const active = activeWhisperRef.current;
      if (!active || typeof navigator.sendBeacon !== "function") return;
      const body = new Blob(
        [JSON.stringify({ listenerId: active.listenerId })],
        { type: "application/json" }
      );
      navigator.sendBeacon(
        `/api/whispers/${encodeURIComponent(active.id)}/complete`,
        body
      );
      activeWhisperRef.current = null;
    };

    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      cleanupAudio();
      if (activeWhisperRef.current) {
        deleteWhisperFromDb(activeWhisperRef.current);
      }
    };
  }, [cleanupAudio, deleteWhisperFromDb]);

  return {
    isLoading,
    isPlaying,
    progress,
    remainingSeconds,
    playRandomWhisper,
  };
};
