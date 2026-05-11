import { NextResponse } from "next/server";
import { z } from "zod";

import { EdcManagementClient, ManagementApiError } from "@/lib/edc-client";

const dataAddressSchema = z
  .object({
    type: z.string().optional(),
    endpoint: z.string(),
    authorization: z.string().optional(),
    authType: z.string().optional(),
    // Some EDC versions provide auth as key/value instead of a ready header
    authKey: z.string().optional(),
    authCode: z.string().optional(),
  })
  .passthrough();

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const data = await EdcManagementClient.getEdrDataAddress<unknown>(id);
    const edr = dataAddressSchema.parse(data);

    const headers: HeadersInit = {};
    if (edr.authorization) {
      headers["Authorization"] = edr.authorization;
    } else if (edr.authKey && edr.authCode) {
      headers[edr.authKey] = edr.authCode;
    }

    const upstream = await fetch(edr.endpoint, { headers, cache: "no-store" });

    if (!upstream.ok || !upstream.body) {
      const text = await upstream.text().catch(() => "");
      return NextResponse.json(
        { error: "UPSTREAM_ERROR", status: upstream.status, details: text || undefined },
        { status: 502 },
      );
    }

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const contentDisposition = upstream.headers.get("content-disposition") || 'attachment; filename="data"';

    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "content-type": contentType,
        "content-disposition": contentDisposition,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof ManagementApiError) {
      return NextResponse.json(
        { error: "MANAGEMENT_API_ERROR", message: error.message, status: error.status, details: error.body },
        { status: error.status },
      );
    }

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "INVALID_RESPONSE", details: error.flatten() }, { status: 502 });
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: "UNEXPECTED_ERROR", message: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: "UNKNOWN_ERROR" }, { status: 500 });
  }
}


