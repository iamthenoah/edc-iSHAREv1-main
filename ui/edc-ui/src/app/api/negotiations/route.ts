import { NextResponse } from "next/server";
import { z } from "zod";

import { CatalogSchemas } from "@/lib/catalog-normalizer";
import { EdcManagementClient, ManagementApiError } from "@/lib/edc-client";
import { serverEnv } from "@/lib/env.server";

const managementContext = "https://w3id.org/edc/connector/management/v0.0.1";

const createNegotiationSchema = z.object({
  datasetId: z.string(),
  policy: z.object({
    id: z.string(),
    assigner: z.string().optional(),
    target: z.string().optional(),
    raw: CatalogSchemas.policy,
  }),
});

const negotiationCreatedSchema = z
  .object({
    "@id": z.string(),
  })
  .passthrough();

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const { datasetId, policy } = createNegotiationSchema.parse(json);

    const rawPolicy = policy.raw;

    const negotiationPayload = {
      "@context": [managementContext],
      "@type": "ContractRequest",
      counterPartyAddress: serverEnv.COUNTERPARTY_ADDRESS,
      counterPartyId: serverEnv.COUNTERPARTY_ID,
      protocol: "dataspace-protocol-http",
      policy: {
        "@type": "Offer",
        "@id": rawPolicy["@id"],
        assigner: rawPolicy.assigner ?? policy.assigner ?? serverEnv.COUNTERPARTY_ID,
        permission: rawPolicy["odrl:permission"] ?? [],
        prohibition: rawPolicy["odrl:prohibition"] ?? [],
        obligation: rawPolicy["odrl:obligation"] ?? [],
        target: rawPolicy.target ?? rawPolicy["odrl:target"] ?? policy.target ?? datasetId,
      },
      callbackAddresses: [],
    };

    const response = await EdcManagementClient.createNegotiation<typeof negotiationPayload, unknown>(
      negotiationPayload,
    );

    const parsed = negotiationCreatedSchema.parse(response);

    return NextResponse.json({
      negotiation: {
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

