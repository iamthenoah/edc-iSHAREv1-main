"use client";

import { PhaseBadge } from "@/components/phase-badge";

/**
 * DataspaceOverview component - Educational content about the dataspace
 *
 * Shows:
 * - What is a dataspace
 * - How the ecosystem works
 * - Key benefits
 */
export function DataspaceOverview() {
  return (
    <section className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Understanding the Dataspace
        </h2>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Learn how secure data sharing works in our ecosystem
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* What is a Dataspace */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <span className="text-xl">🌐</span>
            </div>
            <div className="flex-1 space-y-3">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                What is a Dataspace?
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                A dataspace is a digital ecosystem where organizations can securely share and access data
                while maintaining control and compliance. It enables trusted data exchange between
                participants through standardized protocols and governance frameworks.
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  <span className="text-slate-700 dark:text-slate-300">Secure data sharing</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  <span className="text-slate-700 dark:text-slate-300">Standardized protocols</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  <span className="text-slate-700 dark:text-slate-300">Regulatory compliance</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* How It Works */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
              <span className="text-xl">⚙️</span>
            </div>
            <div className="flex-1 space-y-3">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                How Data Sharing Works
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Our dataspace uses a federated architecture where participants maintain sovereignty
                over their data while enabling controlled sharing through policies and agreements.
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-blue-500">🔍</span>
                  <span className="text-slate-700 dark:text-slate-300">Discover available data</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-blue-500">🤝</span>
                  <span className="text-slate-700 dark:text-slate-300">Negotiate access terms</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-blue-500">🔐</span>
                  <span className="text-slate-700 dark:text-slate-300">Verify authorizations</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Key Technologies */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <span className="text-xl">🔧</span>
            </div>
            <div className="flex-1 space-y-3">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Key Technologies
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Our dataspace leverages industry standards and protocols to ensure interoperability
                and trust between participants.
              </p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-sky-500">🏗️</span>
                  <span className="text-slate-700 dark:text-slate-300">EDC</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sky-500">🔑</span>
                  <span className="text-slate-700 dark:text-slate-300">iSHARE</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sky-500">📋</span>
                  <span className="text-slate-700 dark:text-slate-300">ODRL</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sky-500">🌐</span>
                  <span className="text-slate-700 dark:text-slate-300">DSP</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Your Role */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
              <span className="text-xl">👤</span>
            </div>
            <div className="flex-1 space-y-3">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Your Role in the Ecosystem
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                As NordicHealth App Services, you're a key Service Consumer in our healthcare dataspace,
                enabling secure access to medical data for improved patient care.
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-500">🏥</span>
                  <span className="text-slate-700 dark:text-slate-300">Healthcare applications</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-500">📊</span>
                  <span className="text-slate-700 dark:text-slate-300">Data analytics</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-500">🔒</span>
                  <span className="text-slate-700 dark:text-slate-300">Privacy-compliant access</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Call to Action */}
      <div className="rounded-xl border border-sky-200 bg-sky-50 p-8 text-center dark:border-sky-800/30 dark:bg-sky-900/10">
        <h3 className="text-xl font-semibold text-sky-900 dark:text-sky-100">
          Ready to Start Your Data Journey?
        </h3>
        <p className="mt-2 text-sky-800 dark:text-sky-200">
          Explore the dataspace, discover available data, and establish secure connections with partners.
        </p>
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:justify-center">
          <a
            href="/dataspace"
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-base font-semibold text-white transition hover:bg-sky-700 hover:text-white focus:ring-2 focus:ring-sky-500"
          >
            <span>🚀</span>
            Start Exploring
          </a>
          <a
            href="/catalog"
            className="inline-flex items-center gap-2 rounded-lg border border-sky-300 bg-white px-6 py-3 text-base font-semibold text-sky-700 transition hover:bg-sky-50 focus:ring-2 focus:ring-sky-500 dark:border-sky-600 dark:bg-sky-900/50 dark:text-sky-300 dark:hover:bg-sky-900/70"
          >
            <span>📚</span>
            Browse Data
          </a>
        </div>
      </div>
    </section>
  );
}
