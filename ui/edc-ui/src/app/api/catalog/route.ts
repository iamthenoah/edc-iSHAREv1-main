import { NextResponse } from "next/server";

import { parseCatalog } from "@/lib/catalog-normalizer";
import { EdcManagementClient, ManagementApiError } from "@/lib/edc-client";
import { serverEnv } from "@/lib/env.server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const providerUrl = searchParams.get("provider");

    // Use provided provider URL or fall back to environment default
    const counterPartyAddress = providerUrl || serverEnv.COUNTERPARTY_ADDRESS;
    const counterPartyId = searchParams.get("providerId") || serverEnv.COUNTERPARTY_ID;

    const CATALOG_REQUEST_BODY = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
      },
      counterPartyAddress,
      counterPartyId,
      protocol: "dataspace-protocol-http",
    };

    const catalog = await EdcManagementClient.requestCatalog<typeof CATALOG_REQUEST_BODY, unknown>(
      CATALOG_REQUEST_BODY,
    );
    const offers = parseCatalog(catalog);
    return NextResponse.json({ offers });
  } catch (error) {
    if (error instanceof ManagementApiError) {
      return NextResponse.json(
        {
          error: "MANAGEMENT_API_ERROR",
          message: error.message,
          status: error.status,
          details: error.body,
        },
        { status: error.status },
      );
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: "UNEXPECTED_ERROR", message: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: "UNKNOWN_ERROR" }, { status: 500 });
  }
}

