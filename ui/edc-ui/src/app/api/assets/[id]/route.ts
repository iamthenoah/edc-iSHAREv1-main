import { NextResponse } from "next/server";
import { z } from "zod";

import { EdcManagementClient, ManagementApiError } from "@/lib/edc-client";

const assetSchema = z
  .object({
    "@id": z.string(),
    properties: z
      .object({
        name: z.string().optional(),
        description: z.string().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const asset = await EdcManagementClient.getAsset<unknown>(id);
    const parsed = assetSchema.parse(asset);

    return NextResponse.json({
      asset: {
        id: parsed["@id"],
        name: parsed.properties?.name || parsed["@id"],
        description: parsed.properties?.description,
        raw: parsed,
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
