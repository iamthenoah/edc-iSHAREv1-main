"use client";

import { useQuery } from "@tanstack/react-query";

type EdrDataAddress = {
  type: string;
  endpoint: string;
  authorization?: string;
  authType?: string;
};

async function fetchEdr(transferId: string) {
  const response = await fetch(`/api/edrs/${encodeURIComponent(transferId)}/dataaddress`);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const details = typeof data === "string" ? data : JSON.stringify(data);
    throw new Error(`Failed to retrieve EDR (status ${response.status}) ${details ? `- ${details}` : ""}`);
  }
  const json = (await response.json()) as { edr: EdrDataAddress };
  return json.edr;
}

export function useEdrDataAddress(transferId?: string, transferState?: string) {
  return useQuery<EdrDataAddress | undefined, Error, EdrDataAddress | undefined, [string, string | undefined]>({
    queryKey: ["edr", transferId],
    queryFn: () => fetchEdr(transferId as string),
    enabled: Boolean(transferId),
    select: (edr) => edr,
    refetchOnWindowFocus: false,
    // Poll for EDR when transfer is active but EDR not yet available
    refetchInterval: (query) => {
      const hasEdr = Boolean(query.state.data?.endpoint);
      const isTerminal = transferState === "COMPLETED" || transferState === "TERMINATED";
      // Stop polling if we have EDR or transfer is terminal
      if (hasEdr || isTerminal) {
        return false;
      }
      // Poll every 1 second while transfer is active and EDR not available
      return transferId && transferState ? 1000 : false;
    },
  });
}


