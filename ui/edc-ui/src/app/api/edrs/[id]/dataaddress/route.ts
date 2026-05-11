import { NextResponse } from "next/server";
import { z } from "zod";

import { EdcManagementClient, ManagementApiError } from "@/lib/edc-client";

const dataAddressSchema = z
  .object({
    "@type": z.string().optional(),
    type: z.string(),
    endpoint: z.string(),
    authorization: z.string().optional(),
    authType: z.string().optional(),
  })
  .passthrough();

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const data = await EdcManagementClient.getEdrDataAddress<unknown>(id);
    const parsed = dataAddressSchema.parse(data);

    return NextResponse.json({ edr: parsed });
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


