"use client";

import type { OfferPolicy } from "@/types/catalog";
import { useMutation, useQuery } from "@tanstack/react-query";

type CreateNegotiationPayload = {
  datasetId: string;
  policy: {
    id: string;
    assigner?: string;
    target?: string;
    raw: OfferPolicy["raw"];
  };
};

type NegotiationCreateResponse = {
  negotiation: {
    id: string;
  };
};

export type Negotiation = {
  id: string;
  state: string;
  agreementId?: string;
  errorDetail?: string;
  createdAt?: number;
  contractOfferId?: string;
  counterPartyId?: string;
  counterPartyAddress?: string;
  protocol?: string;
  type?: string;
  assetId?: string;
};

type NegotiationStatusResponse = {
  negotiation: Negotiation;
};

type NegotiationsListResponse = {
  negotiations: Negotiation[];
};

async function createNegotiation(payload: CreateNegotiationPayload) {
  const response = await fetch("/api/negotiations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    console.error("Create negotiation failed", { status: response.status, data });
    throw new Error("Failed to start negotiation");
  }

  const json = (await response.json()) as NegotiationCreateResponse;
  return json.negotiation;
}

async function fetchNegotiationStatus(negotiationId: string) {
  const response = await fetch(`/api/negotiations/${encodeURIComponent(negotiationId)}`);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    console.error("Negotiation status fetch failed", { status: response.status, data, negotiationId });
    throw new Error("Failed to retrieve negotiation status");
  }

  const json = (await response.json()) as NegotiationStatusResponse;
  return json.negotiation;
}

async function fetchAllNegotiations() {
  const response = await fetch("/api/negotiations/list");

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    console.error("Negotiations list fetch failed", { status: response.status, data });
    throw new Error("Failed to retrieve negotiations list");
  }

  const json = (await response.json()) as NegotiationsListResponse;
  return json.negotiations;
}

export function useCreateNegotiation() {
  return useMutation({ mutationFn: createNegotiation });
}

export function useNegotiationStatus(negotiationId?: string) {
  return useQuery({
    queryKey: ["negotiations", negotiationId],
    queryFn: () => fetchNegotiationStatus(negotiationId as string),
    enabled: Boolean(negotiationId),
    refetchInterval: (query) => {
      if (!query.state.data) {
        return 1000;
      }

      return query.state.data.state === "FINALIZED" || query.state.data.state === "TERMINATED" ? false : 1000;
    },
  });
}

export function useNegotiations() {
  return useQuery({
    queryKey: ["negotiations"],
    queryFn: fetchAllNegotiations,
    refetchInterval: 2000,
  });
}

