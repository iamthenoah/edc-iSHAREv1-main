import { serverEnv } from "@/lib/env.server";
import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/ishare/delegation
 * 
 * Proxy for iSHARE Authorization Registry API
 * Fetches delegation evidence from the iSHARE authorization registry
 */
export async function POST(request: NextRequest) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON in request body" },
      { status: 400 }
    );
  }

  const { policyIssuer, accessSubject, resourceType, resourceIdentifier } = body;

  if (!policyIssuer || !resourceType || !resourceIdentifier) {
    return NextResponse.json(
      {
        error: "Missing required parameters",
        required: ["policyIssuer", "resourceType", "resourceIdentifier"],
      },
      { status: 400 }
    );
  }

  const url = `${serverEnv.ISHARE_API_BASE}/v1/ishare/delegation`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": serverEnv.ISHARE_API_KEY,
      },
      body: JSON.stringify({
        policyIssuer,
        accessSubject,
        resourceType,
        resourceIdentifier,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("iSHARE Delegation API error:", {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
      });

      return NextResponse.json(
        {
          error: "Failed to fetch delegation evidence",
          details: errorText,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error calling iSHARE Delegation API:", error);
    return NextResponse.json(
      {
        error: "Failed to connect to iSHARE Authorization Registry",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 502 }
    );
  }
}

