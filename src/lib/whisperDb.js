import crypto from "node:crypto";
import { Binary } from "mongodb";
import {
  ALLOWED_MIME_PREFIXES,
  CLAIM_TTL_MS,
  MAX_AUDIO_BYTES,
  MAX_DURATION_TOLERANCE_MS,
  UNHEARD_TTL_MS,
} from "./constants";
import { getWhispersCollection } from "./mongo";

export const isAllowedAudioMimeType = (mimeType) => {
  if (typeof mimeType !== "string") return false;
  const normalized = mimeType.trim().toLowerCase();
  return ALLOWED_MIME_PREFIXES.some((prefix) => normalized.startsWith(prefix));
};

const claimByRandRange = async (collection, listenerId, now, randFilter) => {
  const doc = await collection.findOneAndUpdate(
    {
      status: "available",
      senderId: { $ne: listenerId },
      randKey: randFilter,
    },
    {
      $set: {
        status: "claimed",
        claimedBy: listenerId,
        claimedAt: new Date(now),
        expiresAt: new Date(now + CLAIM_TTL_MS),
      },
    },
    {
      sort: { randKey: 1 },
      returnDocument: "after",
      projection: { audioData: 0 },
    }
  );

  return doc || null;
};

/**
 * Saves a newly recorded whisper in MongoDB Atlas.
 */
export const saveWhisper = async ({
  senderId,
  mimeType,
  durationMs,
  audioBuffer,
}) => {
  if (!senderId) {
    throw new Error("Missing sender identifier.");
  }
  if (!isAllowedAudioMimeType(mimeType)) {
    throw new Error("Unsupported audio format.");
  }
  if (!Buffer.isBuffer(audioBuffer) || audioBuffer.length === 0) {
    throw new Error("Audio recording is empty.");
  }
  if (audioBuffer.length > MAX_AUDIO_BYTES) {
    throw new Error("Audio recording exceeds maximum allowed size.");
  }

  const safeDuration = Math.min(
    Math.max(Math.round(Number(durationMs) || 0), 1),
    MAX_DURATION_TOLERANCE_MS
  );

  const now = Date.now();
  const id = crypto.randomUUID();
  const cleanMime = mimeType.split(";")[0].trim() || "audio/webm";
  const collection = await getWhispersCollection();

  await collection.insertOne({
    _id: id,
    senderId,
    mimeType: cleanMime,
    durationMs: safeDuration,
    audioData: new Binary(audioBuffer),
    randKey: Math.random(),
    status: "available",
    claimedBy: null,
    claimedAt: null,
    createdAt: new Date(now),
    expiresAt: new Date(now + UNHEARD_TTL_MS),
  });

  return { id, durationMs: safeDuration, createdAt: now };
};

/**
 * Atomically claims one random available whisper from a different sender.
 * Uses an indexed random pivot + findOneAndUpdate so whispers never repeat.
 */
export const claimRandomWhisper = async (listenerId) => {
  if (!listenerId) {
    throw new Error("Missing listener identifier.");
  }

  const collection = await getWhispersCollection();
  const now = Date.now();
  const pivot = Math.random();

  const claimed =
    (await claimByRandRange(collection, listenerId, now, { $gte: pivot })) ||
    (await claimByRandRange(collection, listenerId, now, { $lt: pivot }));

  if (!claimed) return null;

  return {
    id: claimed._id,
    mimeType: claimed.mimeType,
    durationMs: claimed.durationMs,
    createdAt:
      claimed.createdAt instanceof Date
        ? claimed.createdAt.getTime()
        : Number(claimed.createdAt),
  };
};

/**
 * Retrieves the audio bytes for a whisper currently claimed by the listener.
 */
export const getClaimedWhisperAudio = async (id, listenerId) => {
  if (!id || !listenerId) return null;

  const collection = await getWhispersCollection();
  const doc = await collection.findOne(
    { _id: id, status: "claimed", claimedBy: listenerId },
    { projection: { mimeType: 1, audioData: 1 } }
  );

  if (!doc?.audioData) return null;

  const rawBuffer = doc.audioData.buffer || doc.audioData;
  return {
    mimeType: doc.mimeType,
    audioBuffer: Buffer.from(rawBuffer),
  };
};

/**
 * Permanently deletes a whisper from MongoDB Atlas once listened to.
 */
export const deleteClaimedWhisper = async (id, listenerId) => {
  if (!id || !listenerId) return false;

  const collection = await getWhispersCollection();
  const result = await collection.deleteOne({
    _id: id,
    status: "claimed",
    claimedBy: listenerId,
  });

  return result.deletedCount > 0;
};

/**
 * Returns non-identifying queue counts for UI status feedback.
 */
export const getWhisperCounts = async (listenerId) => {
  const collection = await getWhispersCollection();
  const [totalAvailable, fromStrangers] = await Promise.all([
    collection.countDocuments({ status: "available" }),
    collection.countDocuments({
      status: "available",
      senderId: { $ne: listenerId || "" },
    }),
  ]);

  return { totalAvailable, fromStrangers };
};
