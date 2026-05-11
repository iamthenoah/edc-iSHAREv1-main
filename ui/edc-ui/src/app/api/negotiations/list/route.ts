import { NextResponse } from "next/server";
import { z } from "zod";

import { EdcManagementClient, ManagementApiError } from "@/lib/edc-client";

const managementContext = "https://w3id.org/edc/connector/management/v0.0.1";

const negotiationSchema = z
  .object({
    "@id": z.string(),
    "@type": z.string().optional(),
    state: z.string(),
    contractAgreementId: z.string().optional(),
    errorDetail: z.string().optional(),
    createdAt: z.number().optional(),
    contractOfferId: z.string().optional(),
    counterPartyId: z.string().optional(),
    counterPartyAddress: z.string().optional(),
    protocol: z.string().optional(),
    assetId: z.string().optional(),
  })
  .passthrough();

const negotiationsListSchema = z.array(negotiationSchema);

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

    const response = await EdcManagementClient.queryNegotiations<typeof queryPayload, unknown>(queryPayload);
    const parsed = negotiationsListSchema.parse(response);

    const negotiations = parsed.map((negotiation) => ({
      id: negotiation["@id"],
      state: negotiation.state,
      agreementId: negotiation.contractAgreementId,
      errorDetail: negotiation.errorDetail,
      createdAt: negotiation.createdAt,
      contractOfferId: negotiation.contractOfferId,
      counterPartyId: negotiation.counterPartyId,
      counterPartyAddress: negotiation.counterPartyAddress,
      protocol: negotiation.protocol,
      type: negotiation["@type"],
      assetId: negotiation.assetId,
    }));

    return NextResponse.json({ negotiations });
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

