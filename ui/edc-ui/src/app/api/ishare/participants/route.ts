import { serverEnv } from "@/lib/env.server";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/ishare/participants
 * 
 * Proxy for iSHARE Participant Registry API
 * Fetches participant information from the iSHARE registry
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const participantId = searchParams.get("participantId");

  if (!participantId) {
    return NextResponse.json(
      { error: "participantId query parameter is required" },
      { status: 400 }
    );
  }

  const url = `${serverEnv.ISHARE_API_BASE}/v1/ishare/participants?participantId=${encodeURIComponent(participantId)}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": serverEnv.ISHARE_API_KEY,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("iSHARE Participant API error:", {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
      });

      return NextResponse.json(
        {
          error: "Failed to fetch participant information",
          details: errorText,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error calling iSHARE Participant API:", error);
    return NextResponse.json(
      {
        error: "Failed to connect to iSHARE Participant Registry",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 502 }
    );
  }
}

