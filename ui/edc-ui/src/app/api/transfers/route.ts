import { NextResponse } from "next/server";
import { z } from "zod";

import { EdcManagementClient, ManagementApiError } from "@/lib/edc-client";
import { serverEnv } from "@/lib/env.server";

const managementContext = "https://w3id.org/edc/connector/management/v0.0.1";

const startTransferSchema = z.object({
  agreementId: z.string(),
});

const transferCreatedSchema = z
  .object({
    "@id": z.string(),
  })
  .passthrough();

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const { agreementId } = startTransferSchema.parse(json);

    const transferPayload = {
      "@context": [managementContext],
      "@type": "TransferRequestDto",
      connectorId: serverEnv.COUNTERPARTY_ID,
      counterPartyAddress: serverEnv.COUNTERPARTY_ADDRESS,
      contractId: agreementId,
      protocol: "dataspace-protocol-http",
      transferType: "HttpData-PULL",
      dataDestination: {
        type: "HttpProxy",
      },
    };

    const response = await EdcManagementClient.startTransfer<typeof transferPayload, unknown>(transferPayload);
    const parsed = transferCreatedSchema.parse(response);

    return NextResponse.json({
      transfer: {
        id: parsed["@id"],
        raw: parsed,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "INVALID_REQUEST", details: error.flatten() }, { status: 400 });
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

