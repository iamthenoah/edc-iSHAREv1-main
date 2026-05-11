import { serverEnv } from "@/lib/env.server";
import { NextRequest, NextResponse } from "next/server";

/**
 * API Route: POST /api/ishare/delegation/create
 * 
 * Creates a delegation policy in the iSHARE Authorization Registry.
 * Proxies the request to the backend EDC participant agent.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate required fields
    if (!body.policyIssuer || !body.accessSubject || !body.resourceType || 
        !body.resourceIdentifier || !body.actions || body.actions.length === 0 ||
        !body.licences || body.licences.length === 0) {
      return NextResponse.json(
        {
          error: "Validation Error",
          message: "Missing required fields: policyIssuer, accessSubject, resourceType, resourceIdentifier, actions, licences",
        },
        { status: 400 }
      );
    }

    // Use the same ISHARE_API_BASE as the delegation evidence endpoint
    const apiUrl = `${serverEnv.ISHARE_API_BASE}/v1/ishare/delegation/create`;

    // Forward request to backend
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": serverEnv.ISHARE_API_KEY,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("iSHARE Delegation Create API error:", {
        status: response.status,
        statusText: response.statusText,
        url: apiUrl,
        body: errorText,
      });

      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { error: "Backend Error", message: errorText };
      }

      return NextResponse.json(
        {
          error: errorData.error || "Backend Error",
          message: errorData.message || `Backend returned status ${response.status}`,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error creating delegation policy:", error);
    return NextResponse.json(
      {
        error: "Internal Server Error",
        message: error instanceof Error ? error.message : "Unknown error occurred",
      },
      { status: 500 }
    );
  }
}

