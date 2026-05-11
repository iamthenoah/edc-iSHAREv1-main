"use client";

import { useState } from "react";
import { NegotiationStateBadge } from "@/components/negotiation-state-badge";
import { shortenIdentifier } from "@/lib/text";
import { formatDate } from "@/lib/utils";
import type { Negotiation } from "@/hooks/use-negotiation";
import type { Transfer } from "@/hooks/use-transfer";

type Props = {
  negotiation: Negotiation;
  transfers: Transfer[];
  isSelected: boolean;
  onSelect: () => void;
};

export function NegotiationListItem({
  negotiation,
  transfers,
  isSelected,
  onSelect,
}: Props) {
  const [isExpanded, setIsExpanded] = useState(isSelected);

  const relatedTransfers = transfers.filter(
    (t) => t.contractId === negotiation.agreementId
  );

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
    if (!isExpanded) {
      onSelect();
    }
  };

  return (
    <div
      className={`rounded-xl border transition-all ${
        isSelected
          ? "border-sky-500/50 bg-sky-50/50 dark:border-sky-500/30 dark:bg-sky-950/20"
          : "border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-white/5 dark:hover:border-white/20"
      }`}
    >
      {/* Header - Always Visible */}
      <button
        onClick={handleToggle}
        className="w-full px-4 py-3 text-left transition hover:bg-slate-50/50 dark:hover:bg-white/5"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0">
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
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-medium text-slate-900 dark:text-white">
                    {shortenIdentifier(negotiation.id)}
                  </span>
                  <NegotiationStateBadge state={negotiation.state} />
                </div>
                {negotiation.counterPartyId && (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Provider: {shortenIdentifier(negotiation.counterPartyId)}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {relatedTransfers.length > 0 && (
              <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">
                {relatedTransfers.length} transfer{relatedTransfers.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>
      </button>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="border-t border-slate-200 px-4 py-3 dark:border-white/10">
          {/* Agreement Info */}
          {negotiation.agreementId && (
            <div className="mb-3 space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Agreement ID
              </div>
              <div className="font-mono text-sm text-slate-900 dark:text-white">
                {shortenIdentifier(negotiation.agreementId)}
              </div>
            </div>
          )}

          {/* Transfers Sub-list */}
          {relatedTransfers.length > 0 ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Transfers
              </div>
              <div className="space-y-1 rounded-lg bg-slate-50/50 p-2 dark:bg-slate-900/30">
                {relatedTransfers.map((transfer) => (
                  <div
                    key={transfer.id}
                    className="flex items-center justify-between gap-3 rounded border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-slate-800/50"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-xs text-slate-900 dark:text-white">
                        {shortenIdentifier(transfer.id)}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        {transfer.type || "HttpData-PULL"}
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {transfer.state}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500 dark:text-slate-400">
              No transfers yet
            </div>
          )}
        </div>
      )}
    </div>
  );
}
