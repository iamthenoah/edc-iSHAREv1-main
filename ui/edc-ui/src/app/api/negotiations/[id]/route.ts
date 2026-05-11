import { NextResponse } from "next/server";
import { z } from "zod";

import { EdcManagementClient, ManagementApiError } from "@/lib/edc-client";

const managementContext = "https://w3id.org/edc/connector/management/v0.0.1";
const queryPayload = {
  "@context": [managementContext],
  "@type": "QuerySpec",
};

const negotiationSchema = z
  .object({
    "@id": z.string(),
    state: z.string(),
    contractAgreementId: z.string().optional(),
    errorDetail: z.string().optional(),
  })
  .passthrough();

const negotiationsResponseSchema = z.union([negotiationSchema, z.array(negotiationSchema)]);

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const negotiations = await EdcManagementClient.queryNegotiations<typeof queryPayload, unknown>(queryPayload);
    const parsed = negotiationsResponseSchema.parse(negotiations);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    const negotiation = list.find((entry) => entry["@id"] === id);

    if (!negotiation) {
      return NextResponse.json({ error: "NEGOTIATION_NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({
      negotiation: {
        id: negotiation["@id"],
        state: negotiation.state,
        agreementId: negotiation.contractAgreementId,
        errorDetail: negotiation.errorDetail,
        raw: negotiation,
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

