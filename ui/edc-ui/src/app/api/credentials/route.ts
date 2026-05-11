import { NextRequest, NextResponse } from "next/server";
import { serverEnv } from "@/lib/env.server";

/**
 * API route for fetching credentials from the Identity API
 * 
 * GET /api/credentials - Get all credentials
 * GET /api/credentials?type=IshareFrameworkComplianceCredential - Get by type
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const credentialType = searchParams.get("type");
    
    const baseUrl = serverEnv.IDENTITY_API_BASE.replace(/\/$/, "");
    const participantId = serverEnv.IDENTITY_PARTICIPANT_ID;
    const apiKey = serverEnv.IDENTITY_API_KEY;
    
    let url = `${baseUrl}/v1alpha/participants/${participantId}/credentials`;
    if (credentialType) {
      url += `?type=${encodeURIComponent(credentialType)}`;
    }
    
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
      console.error(`[Credentials API] GET failed: ${response.status} - ${errorText}`);
      return NextResponse.json(
        { error: "Failed to fetch credentials", details: errorText },
        { status: response.status }
      );
    }
    
    const data = await response.json();
    
    // Normalize response to always be an array
    const credentials = Array.isArray(data) ? data : data ? [data] : [];
    
    return NextResponse.json(credentials);
  } catch (error) {
    console.error("[Credentials API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error", message: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * API route for requesting a new credential
 * 
 * POST /api/credentials
 * Body: { issuerDid, holderPid, credentials: [{ format, id, type }] }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const baseUrl = serverEnv.IDENTITY_API_BASE.replace(/\/$/, "");
    const participantId = serverEnv.IDENTITY_PARTICIPANT_ID;
    const apiKey = serverEnv.IDENTITY_API_KEY;
    
    const url = `${baseUrl}/v1alpha/participants/${participantId}/credentials/request`;
    
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify(body),
    });
    
    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      console.error(`[Credentials API] POST failed: ${response.status} - ${errorText}`);
      return NextResponse.json(
        { error: "Failed to request credential", details: errorText },
        { status: response.status }
      );
    }
    
    // Return success (201 for created)
    const data = await response.json().catch(() => ({ success: true }));
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("[Credentials API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error", message: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

