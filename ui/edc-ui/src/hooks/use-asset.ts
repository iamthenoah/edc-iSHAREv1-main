"use client";

import { useQuery } from "@tanstack/react-query";

export type Asset = {
  id: string;
  name: string;
  description?: string;
  raw: unknown;
};

type AssetResponse = {
  asset: Asset;
};

async function fetchAsset(assetId: string): Promise<Asset> {
  const response = await fetch(`/api/assets/${encodeURIComponent(assetId)}`);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const details = typeof data === "string" ? data : JSON.stringify(data);
    throw new Error(`Failed to fetch asset (status ${response.status}) ${details ? `- ${details}` : ""}`);
  }
  const json = (await response.json()) as AssetResponse;
  return json.asset;
}

export function useAsset(assetId?: string) {
  return useQuery({
    queryKey: ["asset", assetId],
    queryFn: () => fetchAsset(assetId!),
    enabled: !!assetId,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
}
