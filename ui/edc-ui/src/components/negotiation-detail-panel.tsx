"use client";

import { CompactParticipantCard } from "@/components/participant-card";
import { TransferStateBadge } from "@/components/transfer-state-badge";
import { shortenIdentifier } from "@/lib/text";
import { formatDate } from "@/lib/utils";
import type { Negotiation } from "@/hooks/use-negotiation";
import type { Transfer } from "@/hooks/use-transfer";

type Props = {
  negotiation: Negotiation | null;
  transfers: Transfer[];
};

export function NegotiationDetailPanel({ negotiation, transfers }: Props) {
  if (!negotiation) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-white/5">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Select a contract negotiation to view details
        </p>
      </div>
    );
  }

  const relatedTransfers = transfers.filter(
    (t) => t.contractId === negotiation.agreementId
  );

  return (
    <div className="space-y-6">
      {/* Agreement Information */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-white/5">
        <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
          Agreement Details
        </h3>
        <div className="space-y-4">
          {negotiation.agreementId && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Agreement ID
              </div>
              <div className="mt-1 font-mono text-sm text-slate-900 dark:text-white">
                {negotiation.agreementId}
              </div>
            </div>
          )}

          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Negotiation ID
            </div>
            <div className="mt-1 font-mono text-sm text-slate-900 dark:text-white">
              {negotiation.id}
            </div>
          </div>

          {negotiation.createdAt && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Created
              </div>
              <div className="mt-1 text-sm text-slate-900 dark:text-white">
                {formatDate(negotiation.createdAt)}
              </div>
            </div>
          )}

          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              State
            </div>
            <div className="mt-2">
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-900 dark:border-white/10 dark:bg-slate-800 dark:text-white">
                {negotiation.state}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Provider Information */}
      {negotiation.counterPartyId && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-white/5">
          <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
            Provider
          </h3>
          <CompactParticipantCard participantId={negotiation.counterPartyId} />
        </div>
      )}

      {/* Transfers Table */}
      <div className="rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/5">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-white/10">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Transfers
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {relatedTransfers.length} transfer{relatedTransfers.length !== 1 ? "s" : ""} for this agreement
          </p>
        </div>

        {relatedTransfers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                    Transfer ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {relatedTransfers.map((transfer) => (
                  <tr
                    key={transfer.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-6 py-4">
                      <div className="font-mono text-sm text-slate-900 dark:text-white">
                        {shortenIdentifier(transfer.id)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <TransferStateBadge state={transfer.state} />
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-slate-700 dark:text-slate-300">
                        {transfer.type || "HttpData-PULL"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-slate-700 dark:text-slate-300">
                        {transfer.stateTimestamp ? formatDate(transfer.stateTimestamp) : "-"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-slate-600 dark:text-slate-400">
            <p>No transfers yet for this agreement</p>
            <p className="mt-1 text-xs">
              Request a transfer from a finalized contract to see it here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
