import { NextResponse } from "next/server";
import { z } from "zod";

import { EdcManagementClient, ManagementApiError } from "@/lib/edc-client";

const managementContext = "https://w3id.org/edc/connector/management/v0.0.1";

const transferSchema = z
  .object({
    "@id": z.string(),
    "@type": z.string().optional(),
    state: z.string(),
    stateTimestamp: z.number().optional(),
    errorDetail: z.string().optional(),
    contractId: z.string().optional(),
    createdAt: z.number().optional(),
    type: z.string().optional(),
    counterPartyId: z.string().optional(),
    counterPartyAddress: z.string().optional(),
    protocol: z.string().optional(),
    dataDestination: z
      .object({
        type: z.string().optional(),
      })
      .optional(),
  })
  .passthrough();

const transfersListSchema = z.array(transferSchema);

export async function GET() {
  try {
    const queryPayload = {
      "@context": [managementContext],
      "@type": "QuerySpec",
      offset: 0,
      limit: 100,
      sortOrder: "DESC",
      sortField: "createdAt",
    };

    const response = await EdcManagementClient.queryTransfers<typeof queryPayload, unknown>(queryPayload);
    const parsed = transfersListSchema.parse(response);

    const transfers = parsed.map((transfer) => ({
      id: transfer["@id"],
      state: transfer.state,
      stateTimestamp: transfer.stateTimestamp,
      errorDetail: transfer.errorDetail,
      contractId: transfer.contractId,
      createdAt: transfer.createdAt,
      type: transfer.type,
      counterPartyId: transfer.counterPartyId,
      counterPartyAddress: transfer.counterPartyAddress,
      protocol: transfer.protocol,
      dataDestinationType: transfer.dataDestination?.type,
    }));

    return NextResponse.json({ transfers });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "INVALID_RESPONSE", details: error.flatten() }, { status: 500 });
    }

    if (error instanceof ManagementApiError) {
      return NextResponse.json(
        { error: "MANAGEMENT_API_ERROR", message: error.message, status: error.status, details: error.body },
        { status: error.status },
      );
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: "UNEXPECTED_ERROR", message: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: "UNKNOWN_ERROR" }, { status: 500 });
  }
}

