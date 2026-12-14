import { errorResponse, jsonResponse, normalizeClientId } from "@/lib/http";
import { claimRandomWhisper } from "@/lib/whisperDb";

export const POST = async (request) => {
  try {
    const body = await request.json().catch(() => ({}));
    const listenerId = normalizeClientId(body?.listenerId);

    if (!listenerId) {
      return errorResponse("Missing listener identifier.", 400);
    }

    const whisper = await claimRandomWhisper(listenerId);
    if (!whisper) {
      return errorResponse(
        "No stranger whispers are waiting right now.",
        404
      );
    }

    return jsonResponse({
      whisper: {
        ...whisper,
        audioUrl: `/api/whispers/${encodeURIComponent(whisper.id)}/audio?listenerId=${encodeURIComponent(listenerId)}`,
      },
    });
  } catch (error) {
    return errorResponse(
      error.message || "Unable to fetch a random whisper.",
      500
    );
  }
};
