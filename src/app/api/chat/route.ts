import { NextResponse } from "next/server";

// AI Chat is coming soon — this endpoint is intentionally disabled.
export async function POST() {
  return NextResponse.json(
    { error: "TrackMate AI is coming soon! Stay tuned." },
    { status: 503 }
  );
}
