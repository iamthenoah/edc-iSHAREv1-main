"use client";

import { useState } from "react";

import { CompactParticipantCard } from "@/components/participant-card";
import { NegotiationStateBadge } from "@/components/negotiation-state-badge";
import { useStartTransfer } from "@/hooks/use-transfer";
import type { Negotiation } from "@/hooks/use-negotiation";
import { shortenIdentifier } from "@/lib/text";

type NegotiationCardProps = {
  negotiation: Negotiation;
};

export function NegotiationCard({ negotiation }: NegotiationCardProps) {
  const [isStartingTransfer, setIsStartingTransfer] = useState(false);
  const startTransferMutation = useStartTransfer();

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
      // Success - the transfer was started
    } catch (error) {
      console.error("Failed to start transfer", error);
    } finally {
      setIsStartingTransfer(false);
    }
  };

  const createdDate = negotiation.createdAt
    ? new Date(negotiation.createdAt).toLocaleString()
    : "Unknown";

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50 dark:border-white/5 dark:bg-white/5 dark:shadow-black/30">
      {/* Header Section */}
      <header className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 p-6 dark:border-white/5 dark:bg-black/20">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-3">
            <h3 className="font-mono text-base font-semibold text-slate-900 dark:text-white">
              {shortenIdentifier(negotiation.id)}
            </h3>
            <NegotiationStateBadge state={negotiation.state} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Created: {createdDate}
          </p>
        </div>
      </header>

      {/* Content Section */}
      <div className="flex flex-col gap-4 p-6">
        {negotiation.errorDetail && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 dark:border-red-500/40 dark:bg-red-500/10">
            <p className="text-sm font-semibold text-red-800 dark:text-red-200">
              Error
            </p>
            <p className="mt-1 overflow-hidden break-words text-xs text-red-700 dark:text-red-300">
              {negotiation.errorDetail}
            </p>
          </div>
        )}

        {negotiation.agreementId && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <h4 className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Agreement ID
            </h4>
            <p className="mt-1 font-mono text-sm text-emerald-900 dark:text-emerald-100">
              {shortenIdentifier(negotiation.agreementId)}
            </p>
          </div>
        )}

        {negotiation.counterPartyId && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-slate-900 dark:text-white">
              Provider Information
            </h4>
            <CompactParticipantCard participantId={negotiation.counterPartyId} />
          </div>
        )}
      </div>

      {/* Footer Section */}
      <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 p-4 dark:border-white/5 dark:bg-black/20">
        <button
          type="button"
          onClick={handleRequestTransfer}
          disabled={!canRequestTransfer || isStartingTransfer}
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          {isStartingTransfer ? "Starting..." : "Request Transfer"}
        </button>
      </div>
    </article>
  );
}

