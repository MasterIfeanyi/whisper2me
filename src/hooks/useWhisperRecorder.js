"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_RECORDING_MS } from "@/lib/constants";
import {
  getOrCreateClientId,
  getSupportedAudioMimeType,
  stopMediaStream,
} from "@/lib/audio";

/**
 * Manages microphone recording (up to 20s) and uploading to the backend.
 */
export const useWhisperRecorder = ({ onUploaded, onStatusChange }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const startedAtRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const uploadRecording = useCallback(
    async (blob, durationMs) => {
      setIsUploading(true);
      onStatusChange?.("Sending whisper to a stranger...");

      try {
        const senderId = getOrCreateClientId();
        const formData = new FormData();
        formData.append("audio", blob, "whisper.webm");
        formData.append("senderId", senderId);
        formData.append("durationMs", String(durationMs));

        const response = await fetch("/api/whispers", {
          method: "POST",
          body: formData,
        });
        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(payload.error || "Could not send whisper.");
        }

        onStatusChange?.("Whisper sent. A random stranger will hear it once.");
        onUploaded?.();
      } catch (error) {
        onStatusChange?.(error.message || "Failed to send whisper.", true);
      } finally {
        setIsUploading(false);
      }
    },
    [onStatusChange, onUploaded]
  );

  const stopRecording = useCallback(() => {
    clearTimer();
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  }, [clearTimer]);

  const startRecording = useCallback(async () => {
    if (isRecording || isUploading) return;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      onStatusChange?.(
        "Microphone recording is not supported in this browser.",
        true
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = getSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      setIsRecording(true);
      onStatusChange?.("Listening to you... tap again to send early.");

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        clearTimer();
        stopMediaStream(streamRef.current);
        streamRef.current = null;
        recorderRef.current = null;
        setIsRecording(false);

        const durationMs = Math.min(
          Math.max(Date.now() - startedAtRef.current, 1),
          MAX_RECORDING_MS
        );
        const blobType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];
        setElapsedMs(0);

        if (blob.size === 0 || durationMs < 250) {
          onStatusChange?.("Recording was too short. Try again.", true);
          return;
        }

        uploadRecording(blob, durationMs);
      };

      recorder.start(200);

      timerRef.current = setInterval(() => {
        const nextElapsed = Date.now() - startedAtRef.current;
        if (nextElapsed >= MAX_RECORDING_MS) {
          setElapsedMs(MAX_RECORDING_MS);
          stopRecording();
        } else {
          setElapsedMs(nextElapsed);
        }
      }, 100);
    } catch (error) {
      stopMediaStream(streamRef.current);
      streamRef.current = null;
      setIsRecording(false);
      setElapsedMs(0);

      const denied =
        error?.name === "NotAllowedError" ||
        error?.name === "PermissionDeniedError";
      onStatusChange?.(
        denied
          ? "Microphone permission was denied. Allow access to record."
          : "Unable to access your microphone.",
        true
      );
    }
  }, [
    clearTimer,
    isRecording,
    isUploading,
    onStatusChange,
    stopRecording,
    uploadRecording,
  ]);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  useEffect(
    () => () => {
      clearTimer();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }
      stopMediaStream(streamRef.current);
    },
    [clearTimer]
  );

  return {
    isRecording,
    isUploading,
    elapsedMs,
    remainingSeconds: (MAX_RECORDING_MS - elapsedMs) / 1000,
    progress: elapsedMs / MAX_RECORDING_MS,
    toggleRecording,
  };
};
