import { errorResponse, jsonResponse, normalizeClientId } from "@/lib/http";
import { deleteClaimedWhisper } from "@/lib/whisperDb";

const extractListenerId = async (request) => {
  const queryId = normalizeClientId(
    request.nextUrl.searchParams.get("listenerId")
  );
  if (queryId) return queryId;

  try {
    const text = await request.text();
    if (!text) return "";
    const body = JSON.parse(text);
    return normalizeClientId(body?.listenerId);
  } catch {
    return "";
  }
};

/**
 * Shared handler for deleting a claimed whisper after playback completes.
 */
export const handleWhisperDelete = async (request, { params }) => {
  const { id } = await params;
  const listenerId = await extractListenerId(request);

  if (!id || !listenerId) {
    return errorResponse("Missing whisper or listener identifier.", 400);
  }

  const deleted = await deleteClaimedWhisper(id, listenerId);
  return jsonResponse({ deleted });
};
