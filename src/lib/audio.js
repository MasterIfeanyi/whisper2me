const CLIENT_ID_STORAGE_KEY = "whisper2me_client_id";

const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
];

/**
 * Returns or creates a tab-scoped anonymous client identifier.
 */
export const getOrCreateClientId = () => {
  if (typeof window === "undefined") return "";

  const existing = window.sessionStorage.getItem(CLIENT_ID_STORAGE_KEY);
  if (existing) return existing;

  const nextId =
    typeof window.crypto?.randomUUID === "function"
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  window.sessionStorage.setItem(CLIENT_ID_STORAGE_KEY, nextId);
  return nextId;
};

/**
 * Picks the best MediaRecorder audio MIME type supported by the browser.
 */
export const getSupportedAudioMimeType = () => {
  if (typeof MediaRecorder === "undefined") return "";
  return (
    PREFERRED_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ||
    ""
  );
};

/**
 * Formats seconds as M:SS (e.g. 0:20).
 */
export const formatSeconds = (totalSeconds) => {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
};

/**
 * Stops all tracks on a MediaStream safely.
 */
export const stopMediaStream = (stream) => {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
};
