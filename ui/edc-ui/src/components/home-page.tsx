"use client";

import Link from "next/link";
import { useParticipantInfo } from "@/lib/ishare-participant-api";
import { FeatureCard } from "@/components/feature-card";
import { WelcomeHero } from "@/components/welcome-hero";
import { DataspaceOverview } from "@/components/dataspace-overview";

/**
 * HomePage component - Welcome page for PA1 in the dataspace
 *
 * Features:
 * - Welcome message with participant info
 * - Clear navigation to ecosystem features
 * - Educational content about data sharing
 * - Onboarding section for iSHARE Framework Compliance
 * - Activity overview/stats
 */
export function HomePage() {
  const { data: participant, isLoading, isError } = useParticipantInfo("did:web:pa1.test");

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-sky-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
      {/* Welcome Hero Section */}
      <WelcomeHero participant={participant} isLoading={isLoading} isError={isError} />

      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-12 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-12">
            {/* Feature Cards */}
            <section>
              <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Your Data Ecosystem
                </h2>
                <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">
                  Discover partners, find data, negotiate contracts, and access information securely
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <FeatureCard
                  title="Explore Space"
                  description="Discover dataspace participants, view their capabilities, and understand the ecosystem"
                  icon="🌌"
                  href="/dataspace"
                  color="purple"
                  features={[
                    "View all participants",
                    "Check compliance status",
                    "Browse partner catalogs"
                  ]}
                />

                <FeatureCard
                  title="Browse Catalog"
                  description="Explore available datasets from providers with detailed policy information"
                  icon="📚"
                  href="/catalog"
                  color="blue"
                  features={[
                    "Search datasets",
                    "View policy constraints",
                    "Compare offers"
                  ]}
                />

                <FeatureCard
                  title="Manage Contracts"
                  description="Track contract negotiations, view participant information, and monitor progress"
                  icon="🤝"
                  href="/contracts"
                  color="emerald"
                  features={[
                    "Active negotiations",
                    "Participant verification",
                    "Contract lifecycle"
                  ]}
                />

                <FeatureCard
                  title="Monitor Transfers"
                  description="Track data transfer requests and view delegation evidence validation"
                  icon="🚀"
                  href="/contracts"
                  color="sky"
                  features={[
                    "Transfer status",
                    "Delegation checks",
                    "Data access"
                  ]}
                />
              </div>
            </section>

            {/* iSHARE Framework Compliance Onboarding Section */}
            <OnboardingSection />

            {/* Dataspace Overview */}
            <DataspaceOverview />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Quick Actions
              </h3>
              <div className="mt-4 space-y-3">
                <Link
                  href="/catalog"
                  className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                >
                  <span className="text-2xl">🔍</span>
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">Find Data</div>
                    <div className="text-slate-600 dark:text-slate-400">Browse available datasets</div>
                  </div>
                </Link>

                <Link
                  href="/dataspace"
                  className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                >
                  <span className="text-2xl">🤝</span>
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">Connect Partners</div>
                    <div className="text-slate-600 dark:text-slate-400">Explore ecosystem participants</div>
                  </div>
                </Link>

                <Link
                  href="/contracts"
                  className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                >
                  <span className="text-2xl">📋</span>
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">View Contracts</div>
                    <div className="text-slate-600 dark:text-slate-400">Check negotiation status</div>
                  </div>
                </Link>
              </div>
            </div>

            {/* Educational Content */}
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-6 dark:border-blue-800/30 dark:bg-blue-900/10">
              <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100">
                How Data Sharing Works
              </h3>
              <div className="mt-4 space-y-3 text-sm text-blue-800 dark:text-blue-200">
                <div className="flex items-start gap-3">
                  <span className="text-lg">1️⃣</span>
                  <div>
                    <strong>Find Partners</strong> in the Space to understand who you can work with
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-lg">2️⃣</span>
                  <div>
                    <strong>Browse Data</strong> in Catalogs to see what information is available
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-lg">3️⃣</span>
                  <div>
                    <strong>Negotiate Contracts</strong> to establish terms for data access
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-lg">4️⃣</span>
                  <div>
                    <strong>Transfer Data</strong> securely with automatic compliance checks
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * OnboardingSection - Dedicated section for iSHARE Framework Compliance Credential onboarding
 */
function OnboardingSection() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 dark:border-emerald-800/30 dark:from-emerald-950/30 dark:via-teal-950/30 dark:to-cyan-950/30">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-30">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23059669' fill-opacity='0.1'%3E%3Cpath d='M0 20L20 0v20H0zm20 0L40 0v20H20zm0 0v20L0 20h20zm0 0h20L20 40V20z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
      </div>

      <div className="relative p-8">
        {/* Header */}
        <div className="flex items-start gap-4 mb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-600 text-2xl text-white shadow-lg">
            🎫
          </div>
          <div>
            <h2 className="text-2xl font-bold text-emerald-900 dark:text-emerald-100">
              iSHARE Framework Compliance Credential
            </h2>
            <p className="mt-1 text-emerald-700 dark:text-emerald-300">
              Unlock access to compliance-protected data assets in the dataspace
            </p>
          </div>
        </div>

        {/* Content Grid */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* What is it */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-emerald-900 dark:text-emerald-100">
              What is it?
            </h3>
            <p className="text-sm text-emerald-800 dark:text-emerald-200">
              The iSHARE Framework Compliance Credential is a{" "}
              <strong>Verifiable Credential</strong> that proves your organization is
              compliant with the iSHARE trust framework. This credential is required
              to access premium data assets that enforce compliance policies.
            </p>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-200">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs text-white">
                  ✓
                </span>
                <span>Issued by the iSHARE Compliance Issuer</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-200">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs text-white">
                  ✓
                </span>
                <span>W3C Verifiable Credential format (VC1.0 JWT)</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-200">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs text-white">
                  ✓
                </span>
                <span>Valid for 1 year from issuance</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-200">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs text-white">
                  ✓
                </span>
                <span>Stored securely in your EDC Wallet</span>
              </div>
            </div>
          </div>

          {/* How to get it */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-emerald-900 dark:text-emerald-100">
              How to get it?
            </h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  1
                </span>
                <div>
                  <p className="font-medium text-emerald-900 dark:text-emerald-100">
                    Apply via Onboarding Portal
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    Submit your organization details and DID at the onboarding portal
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  2
                </span>
                <div>
                  <p className="font-medium text-emerald-900 dark:text-emerald-100">
                    Admin Review & Approval
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    Dataspace admin reviews and activates your participant entry
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  3
                </span>
                <div>
                  <p className="font-medium text-emerald-900 dark:text-emerald-100">
                    Request Credential
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    Use the participant dropdown to request your compliance credential
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  4
                </span>
                <div>
                  <p className="font-medium text-emerald-900 dark:text-emerald-100">
                    Access Protected Assets
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    Browse and negotiate for compliance-protected data offers
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-8 flex flex-col items-center gap-4 rounded-xl border border-emerald-300 bg-white/60 p-6 backdrop-blur-sm sm:flex-row sm:justify-between dark:border-emerald-700/50 dark:bg-slate-900/60">
          <div className="text-center sm:text-left">
            <p className="font-semibold text-emerald-900 dark:text-emerald-100">
              Ready to get started?
            </p>
            <p className="text-sm text-emerald-700 dark:text-emerald-300">
              Join the iSHARE dataspace and unlock access to trusted data exchange.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href="http://onboarding.test"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
            >
              <span>🏛️</span>
              Go to Onboarding Partner
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
            <Link
              href="/catalog"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-600 bg-white px-5 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:border-emerald-500 dark:bg-slate-800 dark:text-emerald-400 dark:hover:bg-slate-700"
            >
              <span>📚</span>
              Browse Catalog
            </Link>
          </div>
        </div>

        {/* Assets Preview */}
        <div className="mt-6">
          <p className="mb-3 text-sm font-medium text-emerald-800 dark:text-emerald-300">
            🎫 Assets requiring Compliance Credential:
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[
              "Premium Health Analytics API",
              "Secure Patient Records",
              "Clinical Research Data",
            ].map((asset, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-white/80 px-3 py-2 text-sm dark:border-emerald-700/50 dark:bg-slate-800/80"
              >
                <span className="text-emerald-600 dark:text-emerald-400">🎫</span>
                <span className="text-emerald-900 dark:text-emerald-100">{asset}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
