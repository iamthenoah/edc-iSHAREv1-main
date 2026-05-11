"use client";

import { useState } from "react";
import { OfferCard } from "@/components/offer-card";
import { PolicyExplainer } from "@/components/policy-explainer";
import { ProviderSelector, type Provider } from "@/components/provider-selector";
import { RawDataViewer } from "@/components/raw-data-viewer";
import { useCatalog } from "@/hooks/use-catalog";

export function CatalogScreen() {
  const [selectedProvider, setSelectedProvider] = useState<Provider>({
    id: "did:web:pa0.test",
    name: "PA0 - AlpineCare Medical Center",
    dspEndpoint: "https://pa0.test/api/dsp",
  });

  const { data, isLoading, isError, error, refetch } = useCatalog(selectedProvider.dspEndpoint);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 pb-16 pt-12">
      <header className="space-y-6">
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white sm:text-4xl">Discover data offers</h1>
          <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Browse available data assets and review their usage policies. Each offer specifies access constraints
            that are evaluated in two phases: during contract negotiation (membership and role verification)
            and during data transfer (delegation evidence validation).
          </p>
          <div className="mt-4 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 px-3 py-1">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
              Live updates
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <ProviderSelector
            value={selectedProvider.dspEndpoint}
            onChange={setSelectedProvider}
            disabled={isLoading}
          />
        </div>
      </header>

      <PolicyExplainer />

      {isLoading ? <CatalogSkeleton /> : null}

      {isError ? (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-800 dark:text-red-200">
          <p className="font-semibold">Unable to load catalog</p>
          <p className="mt-1 text-red-700/80 dark:text-red-100/80">{error instanceof Error ? error.message : "Unexpected error"}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 inline-flex items-center justify-center rounded-full bg-red-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-red-900 transition hover:bg-white dark:bg-red-100 dark:hover:bg-white"
          >
            Retry
          </button>
        </div>
      ) : null}

      {!isLoading && data && data.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-100 p-8 text-sm text-slate-600 dark:border-white/5 dark:bg-white/5 dark:text-slate-300">
          <p className="font-medium text-slate-900 dark:text-slate-100">No offers available yet</p>
          <p className="mt-1">Make sure the provider has created offers that are discoverable.</p>
        </div>
      ) : null}

      {data && data.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {data.map((offer) => (
            <OfferCard key={offer.policies[0]?.id || offer.datasetId} offer={offer} />
          ))}
        </div>
      ) : null}

      {/* Raw Catalog Data */}
      {data && data.length > 0 ? (
        <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-white/5">
          <header>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Raw Catalog Data</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Complete JSON response from the EDC Catalog API for debugging and transparency.
            </p>
          </header>
          <RawDataViewer
            data={data}
            title="Raw Catalog Response"
            defaultExpanded={false}
          />
        </section>
      ) : null}
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="h-56 animate-pulse rounded-3xl border border-slate-200 bg-slate-100 dark:border-white/5 dark:bg-white/5"
        />
      ))}
    </div>
  );
}

