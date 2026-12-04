import { NextResponse } from "next/server";
import {
  generateKit,
  generateSection,
  InvalidResponseError,
  QuotaError,
  UpstreamError,
} from "@/lib/gemini";
import { mockKit, mockSection } from "@/lib/mock";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import {
  GenerateInputSchema,
  type ApiErrorBody,
  type GenerateResponse,
  type RegenerateResponse,
} from "@/lib/schemas";

// Trying fallback models can take a while; give the function room (seconds).
export const maxDuration = 120;

// `retryable: true` tells the UI to offer "Try again" / "Show demo output".
function error(message: string, status: number, options: { headers?: HeadersInit; retryable?: boolean } = {}) {
  const body: ApiErrorBody = { error: message, ...(options.retryable && { retryable: true }) };
  return NextResponse.json(body, { status, headers: options.headers });
}

// POST /api/generate
// Body: the form values. Add "section" (and optionally "avoid") to regenerate
// just that section; the response is then { section, value, demo }.
export async function POST(request: Request) {
  // 1. Rate limit per IP to protect the API key.
  const retryAfter = checkRateLimit(`generate:${getClientIp(request)}`, 10);
  if (retryAfter > 0) {
    return error(`Too many requests. Please wait ${retryAfter}s and try again.`, 429, {
      headers: { "Retry-After": String(retryAfter) },
    });
  }

  // 2. Validate the request body.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error("Request body must be valid JSON.", 400);
  }
  const parsed = GenerateInputSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const field = first?.path.join(".") || "input";
    return error(`Invalid ${field}: ${first?.message ?? "check your input"}`, 400);
  }
  const input = parsed.data;
  const { section } = input;

  // 3. Demo mode: no key configured, return realistic mock data.
  if (!process.env.GEMINI_API_KEY) {
    if (section) {
      return NextResponse.json<RegenerateResponse>({ section, value: mockSection(input, section), demo: true, model: null });
    }
    return NextResponse.json<GenerateResponse>({ kit: mockKit(input), demo: true, model: null });
  }

  // 4. Real generation. Errors are mapped to friendly messages; the key is never logged.
  try {
    if (section) {
      const { value, model } = await generateSection(input, section, input.avoid);
      return NextResponse.json<RegenerateResponse>({ section, value, demo: false, model });
    }
    const { kit, model } = await generateKit(input);
    return NextResponse.json<GenerateResponse>({ kit, demo: false, model });
  } catch (err) {
    if (err instanceof QuotaError) {
      return error("Gemini rate limit or free-tier quota reached. Please wait a minute and try again.", 429);
    }
    if (err instanceof InvalidResponseError) {
      return error("The AI returned an unexpected response. Please try again.", 502);
    }
    if (err instanceof UpstreamError) {
      return error(err.message, err.httpStatus, { retryable: err.retryable });
    }
    console.error("Unexpected /api/generate error:", err instanceof Error ? err.name : "unknown");
    return error("Something went wrong while generating. Please try again.", 500);
  }
}
