"use client";

import Link from "next/link";
import { useState } from "react";
import { NegotiationStateBadge } from "@/components/negotiation-state-badge";
import { TransferStateBadge } from "@/components/transfer-state-badge";
import { CompactParticipantCard } from "@/components/participant-card";
import { useStartTransfer } from "@/hooks/use-transfer";
import { useAsset } from "@/hooks/use-asset";
import { shortenIdentifier } from "@/lib/text";
import { formatDate } from "@/lib/utils";
import type { Negotiation } from "@/hooks/use-negotiation";
import type { Transfer } from "@/hooks/use-transfer";

type Props = {
  negotiation: Negotiation;
  transfers: Transfer[];
};

export function ExpandedNegotiationItem({ negotiation, transfers }: Props) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isStartingTransfer, setIsStartingTransfer] = useState(false);
  const startTransferMutation = useStartTransfer();
  const { data: asset, isLoading: assetLoading } = useAsset(negotiation.assetId);

  const relatedTransfers = transfers.filter(
    (t) => t.contractId === negotiation.agreementId
  );

  const isFinalized = negotiation.state === "FINALIZED";
  const canRequestTransfer = isFinalized && negotiation.agreementId;

  const handleRequestTransfer = async () => {
    if (!negotiation.agreementId) {
      return;
    }

    setIsStartingTransfer(true);
    try {
      await startTransferMutation.mutateAsync({
        agreementId: negotiation.agreementId,
      });
      // Success - the transfer was started, page will refresh with new transfer
    } catch (error) {
      console.error("Failed to start transfer", error);
    } finally {
      setIsStartingTransfer(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white transition-all dark:border-white/10 dark:bg-white/5">
      {/* Header - Always Visible */}
      <div className="w-full px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex-shrink-0"
            >
              <svg
                className={`h-5 w-5 text-slate-400 transition-transform ${
                  isExpanded ? "rotate-90" : ""
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {assetLoading ? (
                <span className="text-sm text-slate-500 dark:text-slate-400">Loading asset...</span>
              ) : asset ? (
                <span className="text-base font-semibold text-slate-900 dark:text-white">
                  {asset.name}
                </span>
              ) : negotiation.assetId ? (
                <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                  {shortenIdentifier(negotiation.assetId, 40, 10)}
                </span>
              ) : (
                <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                  {shortenIdentifier(negotiation.id, 40, 10)}
                </span>
              )}
              {negotiation.assetId && (
                <Link
                  href={`/offers/${encodeURIComponent(negotiation.assetId)}`}
                  className="text-sm text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  View details
                </Link>
              )}
            </div>
          </div>
          <div className="flex-shrink-0 flex items-center gap-3">
            {relatedTransfers.length > 0 && (
              <span className="text-xs text-slate-600 dark:text-slate-400">
                {relatedTransfers.length} transfer{relatedTransfers.length !== 1 ? "s" : ""}
              </span>
            )}
            <NegotiationStateBadge state={negotiation.state} />
          </div>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="border-t border-slate-200 px-6 py-6 space-y-6 dark:border-white/10">
          {/* Agreement Information */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                Negotiation ID
              </div>
              <div className="font-mono text-sm text-slate-900 dark:text-white">
                {negotiation.id}
              </div>
            </div>

            {negotiation.agreementId && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                  Agreement ID
                </div>
                <div className="font-mono text-sm text-slate-900 dark:text-white">
                  {negotiation.agreementId}
                </div>
              </div>
            )}

            {negotiation.createdAt && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                  Created
                </div>
                <div className="text-sm text-slate-900 dark:text-white">
                  {formatDate(negotiation.createdAt)}
                </div>
              </div>
            )}

            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                State
              </div>
              <div>
                <NegotiationStateBadge state={negotiation.state} />
              </div>
            </div>
          </div>

          {/* Provider Information with Start Transfer Button */}
          {negotiation.counterPartyId && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
                Provider
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <CompactParticipantCard participantId={negotiation.counterPartyId} />
                </div>
                {canRequestTransfer && (
                  <button
                    onClick={handleRequestTransfer}
                    disabled={isStartingTransfer}
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Start Transfer
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Transfers Sub-list */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
              Transfers ({relatedTransfers.length})
            </div>

            {relatedTransfers.length > 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-900/30 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-slate-200 bg-white dark:border-white/10 dark:bg-slate-800/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                          Transfer ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                          Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                          Type
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                          Created
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                      {relatedTransfers.map((transfer) => (
                        <tr
                          key={transfer.id}
                          className="bg-white hover:bg-slate-50 dark:bg-slate-800/30 dark:hover:bg-slate-800/50"
                        >
                          <td className="px-4 py-3">
                            <div className="font-mono text-sm text-slate-900 dark:text-white">
                              {shortenIdentifier(transfer.id)}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <TransferStateBadge state={transfer.state} />
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm text-slate-700 dark:text-slate-300">
                              {transfer.type || "HttpData-PULL"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm text-slate-700 dark:text-slate-300">
                              {transfer.stateTimestamp ? formatDate(transfer.stateTimestamp) : "-"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-600 dark:border-white/10 dark:bg-slate-900/30 dark:text-slate-400">
                <p>No transfers yet for this agreement</p>
                <p className="mt-1 text-xs">
                  Request a transfer from a finalized contract to see it here.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
