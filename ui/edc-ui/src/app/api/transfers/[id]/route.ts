import { NextResponse } from "next/server";
import { z } from "zod";

import { EdcManagementClient, ManagementApiError } from "@/lib/edc-client";

const managementContext = "https://w3id.org/edc/connector/management/v0.0.1";
const queryPayload = {
  "@context": [managementContext],
  "@type": "QuerySpec",
};

const transferSchema = z
  .object({
    "@id": z.string(),
    state: z.string(),
    errorDetail: z.string().optional(),
    contractId: z.string().optional(),
  })
  .passthrough();

const transfersResponseSchema = z.union([transferSchema, z.array(transferSchema)]);

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const transfers = await EdcManagementClient.queryTransfers<typeof queryPayload, unknown>(queryPayload);
    const parsed = transfersResponseSchema.parse(transfers);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    const transfer = list.find((entry) => entry["@id"] === id);

    if (!transfer) {
      return NextResponse.json({ error: "TRANSFER_NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({
      transfer: {
        id: transfer["@id"],
        state: transfer.state,
        errorDetail: transfer.errorDetail,
        contractId: transfer.contractId,
        raw: transfer,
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

