"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

type StartTransferPayload = {
  agreementId: string;
};

type TransferCreateResponse = {
  transfer: {
    id: string;
  };
};

export type Transfer = {
  id: string;
  state: string;
  stateTimestamp?: number;
  errorDetail?: string;
  contractId?: string;
  createdAt?: number;
  type?: string;
  counterPartyId?: string;
  counterPartyAddress?: string;
  protocol?: string;
  dataDestinationType?: string;
};

type TransferStatusResponse = {
  transfer: Transfer;
};

type TransfersListResponse = {
  transfers: Transfer[];
};

type TransferSelected = {
  state: string;
  errorDetail?: string;
};

async function startTransfer(payload: StartTransferPayload) {
  const response = await fetch("/api/transfers", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    console.error("Start transfer failed", { status: response.status, data });
    throw new Error("Failed to start transfer");
  }

  const json = (await response.json()) as TransferCreateResponse;
  return json.transfer;
}

async function fetchTransferStatus(transferId: string) {
  const response = await fetch(`/api/transfers/${encodeURIComponent(transferId)}`);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    console.error("Transfer status fetch failed", { status: response.status, data, transferId });
    throw new Error("Failed to retrieve transfer status");
  }

  const json = (await response.json()) as TransferStatusResponse;
  return json.transfer;
}

async function fetchAllTransfers() {
  const response = await fetch("/api/transfers/list");

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    console.error("Transfers list fetch failed", { status: response.status, data });
    throw new Error("Failed to retrieve transfers list");
  }

  const json = (await response.json()) as TransfersListResponse;
  return json.transfers;
}

export function useStartTransfer() {
  return useMutation({ mutationFn: startTransfer });
}

export function useTransferStatus(transferId?: string) {
  return useQuery<TransferStatusResponse["transfer"], Error, TransferSelected, [string, string | undefined]>({
    queryKey: ["transfers", transferId],
    queryFn: () => fetchTransferStatus(transferId as string),
    enabled: Boolean(transferId),
    // Only re-render when the data object changes, not on isFetching flips
    notifyOnChangeProps: ["data"],
    // Narrow the selected data to stable primitives used by the UI
    select: (t): TransferSelected => ({ state: t.state, errorDetail: t.errorDetail }),
    // Avoid extra refetches caused by window focus
    refetchOnWindowFocus: false,
    // Keep polling until terminal state, otherwise every 1s
    refetchInterval: (query) => {
      const current = query.state.data as TransferSelected | undefined;
      if (!current) {
        return 1000;
      }

      return current.state === "COMPLETED" || current.state === "TERMINATED" ? false : 1000;
    },
  });
}

export function useTransfers() {
  return useQuery({
    queryKey: ["transfers"],
    queryFn: fetchAllTransfers,
    refetchInterval: 2000,
  });
}

