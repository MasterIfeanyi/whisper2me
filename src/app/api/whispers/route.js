import { errorResponse, jsonResponse, normalizeClientId } from "@/lib/http";
import { getWhisperCounts, saveWhisper } from "@/lib/whisperDb";

export const GET = async (request) => {
  try {
    const listenerId = normalizeClientId(
      request.nextUrl.searchParams.get("listenerId")
    );
    const counts = await getWhisperCounts(listenerId);
    return jsonResponse(counts);
  } catch (error) {
    return errorResponse(
      error.message || "Unable to fetch whisper counts.",
      500
    );
  }
};

export const POST = async (request) => {
  try {
    const formData = await request.formData();
    const audio = formData.get("audio");
    const senderId = normalizeClientId(formData.get("senderId"));
    const durationMs = formData.get("durationMs");

    if (!audio || typeof audio.arrayBuffer !== "function") {
      return errorResponse("Missing audio file.", 400);
    }

    const audioBuffer = Buffer.from(await audio.arrayBuffer());
    const whisper = await saveWhisper({
      senderId,
      mimeType: audio.type || "audio/webm",
      durationMs,
      audioBuffer,
    });

    return jsonResponse({ whisper }, 201);
  } catch (error) {
    return errorResponse(error.message || "Failed to save whisper.", 400);
  }
};
