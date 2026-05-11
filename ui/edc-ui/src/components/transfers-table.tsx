"use client";

import { TransferStateBadge } from "@/components/transfer-state-badge";
import { formatDate } from "@/lib/utils";

type Transfer = {
  id: string;
  state: string;
  stateTimestamp: number;
  assetId: string;
  contractId: string;
  transferType: string;
};

type Props = {
  transfers: Transfer[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
};

export function TransfersTable({
  transfers,
  isLoading,
  isError,
  error,
  onRetry,
}: Props) {
  if (isLoading) {
    return <TransfersTableSkeleton />;
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-800 dark:text-red-200">
        <p className="font-semibold">Unable to load transfers</p>
        <p className="mt-1 text-red-700/80 dark:text-red-100/80">
          {error instanceof Error ? error.message : "Unexpected error"}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center justify-center rounded-full bg-red-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-red-900 transition hover:bg-white dark:bg-red-100 dark:hover:bg-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (transfers.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-100 p-8 text-sm text-slate-600 dark:border-white/5 dark:bg-white/5 dark:text-slate-300">
        <p className="font-medium text-slate-900 dark:text-slate-100">
          No transfers yet
        </p>
        <p className="mt-1">
          Request a transfer from a finalized contract negotiation to see it here.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/5">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-800/50">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">
                Asset
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">
                Contract
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">
                Status
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">
                Type
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">
                Started
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-white/10">
            {transfers.map((transfer) => (
              <tr
                key={transfer.id}
                className="hover:bg-slate-50 dark:hover:bg-slate-800/30"
              >
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className="font-mono text-sm text-slate-900 dark:text-white">
                      {transfer.assetId}
                    </span>
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      ID: {transfer.id}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="font-mono text-sm text-slate-900 dark:text-white">
                    {transfer.contractId}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <TransferStateBadge state={transfer.state} />
                </td>
                <td className="px-6 py-4">
                  <span className="text-sm text-slate-700 dark:text-slate-300">
                    {transfer.transferType}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-sm text-slate-700 dark:text-slate-300">
                    {formatDate(transfer.stateTimestamp)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TransfersTableSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/5">
      <div className="animate-pulse">
        <div className="border-b border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-800/50">
          <div className="flex gap-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-700" />
            ))}
          </div>
        </div>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="border-b border-slate-200 p-4 last:border-b-0 dark:border-white/10">
            <div className="flex gap-6">
              <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-6 w-20 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-700" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
