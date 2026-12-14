import { errorResponse, normalizeClientId } from "@/lib/http";
import { getClaimedWhisperAudio } from "@/lib/whisperDb";

export const GET = async (request, { params }) => {
  try {
    const { id } = await params;
    const listenerId = normalizeClientId(
      request.nextUrl.searchParams.get("listenerId")
    );

    if (!id || !listenerId) {
      return errorResponse("Missing whisper or listener identifier.", 400);
    }

    const record = await getClaimedWhisperAudio(id, listenerId);
    if (!record) {
      return errorResponse("Whisper not found or already expired.", 404);
    }

    return new Response(record.audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": record.mimeType,
        "Content-Length": String(record.audioBuffer.length),
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error) {
    return errorResponse(
      error.message || "Unable to load whisper audio.",
      500
    );
  }
};
