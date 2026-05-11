import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database";
import { CreateApplicationRequest, AGREEMENTS } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body: CreateApplicationRequest = await request.json();

    // Validate required fields
    if (!body.organizationName?.trim()) {
      return NextResponse.json(
        { error: "Organization name is required" },
        { status: 400 }
      );
    }

    if (!body.did?.trim()) {
      return NextResponse.json(
        { error: "DID is required" },
        { status: 400 }
      );
    }

    // Validate DID format
    if (!body.did.startsWith("did:web:")) {
      return NextResponse.json(
        { error: "DID must be in did:web format" },
        { status: 400 }
      );
    }

    if (!body.contactEmail?.trim()) {
      return NextResponse.json(
        { error: "Contact email is required" },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.contactEmail)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    // Validate required agreements are accepted
    const requiredAgreements = AGREEMENTS
      .filter(a => a.required)
      .map(a => a.id);
    
    const missingAgreements = requiredAgreements.filter(
      id => !body.acceptedAgreements?.includes(id)
    );

    if (missingAgreements.length > 0) {
      return NextResponse.json(
        { error: "All required agreements must be accepted" },
        { status: 400 }
      );
    }

    // Create application
    const application = db.create({
      id: db.generateId(),
      organizationName: body.organizationName.trim(),
      did: body.did.trim(),
      contactEmail: body.contactEmail.trim(),
      acceptedAgreements: body.acceptedAgreements,
      status: "pending",
      submittedAt: new Date().toISOString(),
    });

    return NextResponse.json(application, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}

