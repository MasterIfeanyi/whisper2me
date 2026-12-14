import { NextResponse } from "next/server";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

/**
 * Builds a non-cacheable JSON response.
 */
export const jsonResponse = (data, status = 200) =>
  NextResponse.json(data, { status, headers: NO_STORE_HEADERS });

/**
 * Builds a consistent JSON error response.
 */
export const errorResponse = (message, status = 400) =>
  jsonResponse({ error: message }, status);

/**
 * Normalizes an incoming client/listener/sender ID string.
 */
export const normalizeClientId = (value) => {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, 128);
};
