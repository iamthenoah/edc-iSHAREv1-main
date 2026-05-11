import { NextResponse } from "next/server";

/**
 * API route for listing all credential requests
 * 
 * GET /api/credentials/requests - Get all pending/recent credential requests
 * 
 * Note: The EDC Identity API doesn't have a direct "list requests" endpoint,
 * so we query stored requests from localStorage on the client side.
 * This endpoint provides a way to check status of known requests.
 */
export async function GET() {
  try {
    // The EDC API doesn't provide a "list all requests" endpoint
    // This is a placeholder that returns empty - the client tracks requests locally
    // and uses the /api/credentials/request/[holderPid] endpoint to check status
    
    return NextResponse.json({
      message: "Use client-side tracking for pending requests",
      requests: [],
    });
  } catch (error) {
    console.error("[Credentials Requests API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error", message: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

