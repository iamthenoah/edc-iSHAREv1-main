import { NextRequest, NextResponse } from "next/server";
import { serverEnv } from "@/lib/env.server";

/**
 * API route for getting a specific credential by ID
 * 
 * GET /api/credentials/[id] - Get credential by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const credentialId = decodeURIComponent(id);
    
    const baseUrl = serverEnv.IDENTITY_API_BASE.replace(/\/$/, "");
    const participantId = serverEnv.IDENTITY_PARTICIPANT_ID;
    const apiKey = serverEnv.IDENTITY_API_KEY;
    
    const url = `${baseUrl}/v1alpha/participants/${participantId}/credentials/${encodeURIComponent(credentialId)}`;
    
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
      console.error(`[Credentials API] GET ${credentialId} failed: ${response.status} - ${errorText}`);
      return NextResponse.json(
        { error: "Credential not found", details: errorText },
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

/**
 * API route for deleting a credential
 * 
 * DELETE /api/credentials/[id] - Delete credential by ID
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const credentialId = decodeURIComponent(id);
    
    const baseUrl = serverEnv.IDENTITY_API_BASE.replace(/\/$/, "");
    const participantId = serverEnv.IDENTITY_PARTICIPANT_ID;
    const apiKey = serverEnv.IDENTITY_API_KEY;
    
    const url = `${baseUrl}/v1alpha/participants/${participantId}/credentials/${encodeURIComponent(credentialId)}`;
    
    console.log(`[Credentials API] Deleting credential: ${credentialId}`);
    
    const response = await fetch(url, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
    });
    
    if (!response.ok && response.status !== 204) {
      const errorText = await response.text().catch(() => "Unknown error");
      console.error(`[Credentials API] DELETE ${credentialId} failed: ${response.status} - ${errorText}`);
      return NextResponse.json(
        { error: "Failed to delete credential", details: errorText },
        { status: response.status }
      );
    }
    
    console.log(`[Credentials API] Successfully deleted credential: ${credentialId}`);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("[Credentials API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error", message: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

