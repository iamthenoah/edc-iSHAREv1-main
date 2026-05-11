"use client";

import { TopNav } from "@/components/top-nav";
import { ExpandedNegotiationItem } from "@/components/expanded-negotiation-item";
import { useNegotiations } from "@/hooks/use-negotiation";
import { useTransfers } from "@/hooks/use-transfer";

export default function ContractsPage() {
  const { data: negotiations, isLoading: negotiationsLoading, isError: negotiationsError, error: negotiationsErrorMessage, refetch: refetchNegotiations } = useNegotiations();
  const { data: transfers } = useTransfers();

  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-8">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white sm:text-4xl">
            Contracts & Transfers
          </h1>
          <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Manage your contract negotiations and data transfers. Negotiate contracts with providers, then monitor transfer processes with live delegation validation.
          </p>
          <div className="mt-4 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 px-3 py-1">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
              Live updates
            </span>
          </div>
        </header>

        {/* Error States */}
        {negotiationsError && (
          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-800 dark:text-red-200">
            <p className="font-semibold">Unable to load negotiations</p>
            <p className="mt-1 text-red-700/80 dark:text-red-100/80">
              {negotiationsErrorMessage instanceof Error ? negotiationsErrorMessage.message : "Unexpected error"}
            </p>
            <button
              type="button"
              onClick={() => refetchNegotiations()}
              className="mt-4 inline-flex items-center justify-center rounded-full bg-red-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-red-900 transition hover:bg-white dark:bg-red-100 dark:hover:bg-white"
            >
              Retry
            </button>
          </div>
        )}

        {/* Main Content - Single Column Layout */}
        {!negotiationsError && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Contract Negotiations
              </h2>
              {negotiationsLoading && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
                  Loading...
                </div>
              )}
            </div>

            {negotiationsLoading ? (
              <NegotiationsListSkeleton />
            ) : negotiations && negotiations.length > 0 ? (
              <div className="space-y-4">
                {negotiations.map((negotiation) => (
                  <ExpandedNegotiationItem
                    key={negotiation.id}
                    negotiation={negotiation}
                    transfers={transfers || []}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-100 p-8 text-center text-sm text-slate-600 dark:border-white/5 dark:bg-white/5 dark:text-slate-300">
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  No negotiations yet
                </p>
                <p className="mt-1">
                  Start a contract negotiation from the catalog to see it here.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function NegotiationsListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-white/5 dark:bg-white/5"
        />
      ))}
    </div>
  );
}

