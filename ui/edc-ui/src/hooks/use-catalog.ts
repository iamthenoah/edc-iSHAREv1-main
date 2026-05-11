"use client";

import type { CatalogOffer } from "@/types/catalog";
import { useQuery } from "@tanstack/react-query";

type CatalogResponse = {
  offers: CatalogOffer[];
};

async function fetchCatalog(provider?: string): Promise<CatalogOffer[]> {
  const url = provider ? `/api/catalog?provider=${encodeURIComponent(provider)}` : "/api/catalog";
  const response = await fetch(url, { cache: "no-store" });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    // Log detailed server error but show a generic message to the user
    console.error("Catalog request failed", { status: response.status, payload });
    throw new Error("Failed to load catalog. Maybe credentials were not set up or the provider catalog request did not succeed.");
  }

  const json = (await response.json()) as CatalogResponse;
  return json.offers;
}

export function useCatalog(provider?: string) {
  return useQuery({
    queryKey: ["catalog", provider],
    queryFn: () => fetchCatalog(provider)
  });
}

