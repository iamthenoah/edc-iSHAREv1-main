import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database";
import { ReviewApplicationRequest } from "@/lib/types";

// Simple auth check for demo
function isAuthenticated(request: NextRequest): boolean {
  const authHeader = request.headers.get("x-admin-key");
  return authHeader === "admin-secret";
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAuthenticated(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const application = db.findById(id);

  if (!application) {
    return NextResponse.json(
      { error: "Application not found" },
      { status: 404 }
    );
  }

  return NextResponse.json(application);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAuthenticated(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const application = db.findById(id);

  if (!application) {
    return NextResponse.json(
      { error: "Application not found" },
      { status: 404 }
    );
  }

  try {
    const body: ReviewApplicationRequest = await request.json();

    if (!body.action || !["approve", "reject"].includes(body.action)) {
      return NextResponse.json(
        { error: "Invalid action. Must be 'approve' or 'reject'" },
        { status: 400 }
      );
    }

    if (body.action === "reject" && !body.rejectionReason?.trim()) {
      return NextResponse.json(
        { error: "Rejection reason is required when rejecting" },
        { status: 400 }
      );
    }

    const updates = {
      status: body.action === "approve" ? "approved" : "rejected",
      reviewedAt: new Date().toISOString(),
      reviewedBy: "Dataspace Administrator",
      notes: body.notes,
      rejectionReason: body.action === "reject" ? body.rejectionReason : undefined,
    } as const;

    const updated = db.update(id, updates);

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}

