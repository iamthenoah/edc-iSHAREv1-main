import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const application = db.findById(id);

  if (!application) {
    return NextResponse.json(
      { error: "Application not found" },
      { status: 404 }
    );
  }

  // Return limited info for public status checks
  return NextResponse.json({
    id: application.id,
    organizationName: application.organizationName,
    status: application.status,
    submittedAt: application.submittedAt,
    reviewedAt: application.reviewedAt,
    rejectionReason: application.status === "rejected" ? application.rejectionReason : undefined,
  });
}

