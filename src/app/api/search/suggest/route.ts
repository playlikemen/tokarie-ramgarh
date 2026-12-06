import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { AppError, toHttpStatus } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";
import { getSearchSuggestions } from "@/server/services/search";

export async function GET(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "anonymous";
    await enforceRateLimit("search.suggest", ip, {
      limit: 60,
      windowSeconds: 60,
    });

    const q = request.nextUrl.searchParams.get("q") ?? "";
    const suggestions = await getSearchSuggestions(q);

    return NextResponse.json(suggestions, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: toHttpStatus(error.code) },
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL", message: "Search suggestions unavailable." } },
      { status: 500 },
    );
  }
}
