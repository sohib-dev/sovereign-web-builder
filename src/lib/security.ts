import { NextResponse } from "next/server";

export const MAX_PROMPT_CHARS = 8000;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;

export function checkRateLimit(
  request: Request,
  bucket: string,
  identifier?: string | null
): NextResponse | null {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || "local";
  const key = `${bucket}:${identifier || ip}`;
  const now = Date.now();

  const existing = rateLimitStore.get(key);
  if (!existing || now > existing.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return null;
  }

  if (existing.count >= MAX_REQUESTS_PER_WINDOW) {
    return NextResponse.json(
      {
        success: false,
        error: "Too many requests. Please wait a moment and try again.",
      },
      { status: 429 }
    );
  }

  existing.count += 1;
  return null;
}

export function validateInputLength(
  value: string,
  maxChars: number,
  label = "Input"
): NextResponse | null {
  if (value.length > maxChars) {
    return NextResponse.json(
      {
        success: false,
        error: `${label} exceeds maximum length of ${maxChars} characters.`,
      },
      { status: 400 }
    );
  }
  return null;
}

export function sanitizeApiError(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    const msg = error.message.trim();
    if (msg) return msg;
  }
  return fallback;
}
