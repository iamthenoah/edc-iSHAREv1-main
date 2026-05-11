"use client";

import { TopNav } from "@/components/top-nav";
import { ParticipantOverviewCard } from "@/components/participant-overview-card";

// Known participants in the healthcare dataspace
const DATASPACE_PARTICIPANTS = [
  {
    id: "did:web:pa0.test",
    name: "PA0 - AlpineCare Medical Center",
    description: "Leading hospital serving as a healthcare data provider",
    role: "ServiceProvider",
    hasOfferCatalog: true,
    catalogUrl: "/catalog?provider=https://pa0.test/api/dsp",
  },
  {
    id: "did:web:pa1.test",
    name: "PA1 - NordicHealth App Services",
    description: "Healthcare application platform that consumes and creates data services",
    role: "ServiceConsumer",
    hasOfferCatalog: false,
  },
  {
    id: "did:web:pa2.test",
    name: "PA2 - WellPoint Family Practice",
    description: "General practice managing patient data rights and authorizations",
    role: "EntitledParty",
    hasOfferCatalog: false,
  },
];

export default function DataspacePage() {
  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />
      <div className="bg-white dark:bg-slate-900">
      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* Dataspace Identity Banner */}
        <div className="mb-8 rounded-xl border border-emerald-500/20 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20 dark:border-emerald-500/30">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                <span className="text-2xl">🏥</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-emerald-900 dark:text-emerald-100">
                  Health Data Space
                </h2>
                <div className="text-sm font-mono text-emerald-700 dark:text-emerald-300">
                  DSP.EU.iSHAREEDCDEV
                </div>
              </div>
            </div>
            <p className="text-sm text-emerald-800 dark:text-emerald-200">
              A secure dataspace for healthcare data exchange between providers, consumers, and authorized parties.
              Built on iSHARE and EDC standards for trusted, compliant data sharing.
            </p>
          </div>
        </div>

        {/* Page Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Healthcare Dataspace Participants
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Meet the trusted healthcare organizations in our secure data ecosystem
          </p>
        </header>

        {/* Participants Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {DATASPACE_PARTICIPANTS.map((participant) => (
            <ParticipantOverviewCard
              key={participant.id}
              participant={participant}
            />
          ))}
        </div>
      </div>
      </div>
    </main>
  );
}

