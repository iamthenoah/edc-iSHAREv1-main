import { NextRequest, NextResponse } from "next/server";
import { serverEnv } from "@/lib/env.server";

/**
 * API route for checking credential request status
 * 
 * GET /api/credentials/request/[holderPid] - Get credential request status
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ holderPid: string }> }
) {
  try {
    const { holderPid } = await params;
    const decodedHolderPid = decodeURIComponent(holderPid);
    
    const baseUrl = serverEnv.IDENTITY_API_BASE.replace(/\/$/, "");
    const participantId = serverEnv.IDENTITY_PARTICIPANT_ID;
    const apiKey = serverEnv.IDENTITY_API_KEY;
    
    const url = `${baseUrl}/v1alpha/participants/${participantId}/credentials/request/${encodeURIComponent(decodedHolderPid)}`;
    
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      cache: "no-store",
    });
    
    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      console.error(`[Credentials API] GET request status for ${decodedHolderPid} failed: ${response.status} - ${errorText}`);
      return NextResponse.json(
        { error: "Request not found", details: errorText },
        { status: response.status }
      );
    }
    
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("[Credentials API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error", message: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

