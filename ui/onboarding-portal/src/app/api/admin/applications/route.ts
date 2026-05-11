import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database";
import { ApplicationStatus } from "@/lib/types";

// Simple auth check for demo - in production use proper authentication
function isAuthenticated(request: NextRequest): boolean {
  const authHeader = request.headers.get("x-admin-key");
  return authHeader === "admin-secret";
}

export async function GET(request: NextRequest) {
  if (!isAuthenticated(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") as ApplicationStatus | null;

  const applications = status 
    ? db.findByStatus(status)
    : db.findAll();

  return NextResponse.json(applications);
}

