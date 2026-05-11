"use client";

import { useState } from "react";

export function PolicyExplainer() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between text-left"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl" aria-hidden="true">
            💡
          </span>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            How Policy Constraints Are Evaluated
          </h3>
        </div>
        <span
          className="text-slate-600 dark:text-slate-400"
          aria-hidden="true"
        >
          {expanded ? "▼" : "▶"}
        </span>
      </button>

      {expanded && (
        <div className="mt-4 space-y-4">
          <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
            <div className="flex items-center gap-2">
              <span className="text-xl" aria-hidden="true">
                📋
              </span>
              <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                The Offer & Policy
              </h4>
            </div>
            <p className="text-sm text-amber-800 dark:text-amber-200">
              The catalog offer contains one or more policies that define all constraints
              for accessing the data. These constraints are stated upfront and become
              the basis for the contract negotiation.
            </p>
          </div>

          <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <div className="flex items-center gap-2">
              <span className="text-xl" aria-hidden="true">
                🤝
              </span>
              <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                Contract Negotiation → Contract Agreement
              </h4>
            </div>
            <p className="text-sm text-emerald-800 dark:text-emerald-200">
              During contract negotiation, both parties (consumer and provider) agree
              on the policy constraints. Once agreed, a contract agreement is created.
              At this phase, the following constraints are verified:
            </p>
            
            <div className="grid gap-2 sm:grid-cols-2">
              {/* iSHARE Participant Registry */}
              <div className="rounded-md border border-emerald-300 bg-emerald-100/50 p-3 dark:border-emerald-500/40 dark:bg-emerald-900/20">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                  iSHARE Participant Registry
                </p>
                <ul className="space-y-1.5 text-sm text-emerald-700 dark:text-emerald-300">
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true">🏛️</span>
                    <span><strong>Membership:</strong> Registered in registry</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true">📜</span>
                    <span><strong>Agreement:</strong> Signed dataspace agreements</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true">👤</span>
                    <span><strong>Role:</strong> Has required role</span>
                  </li>
                </ul>
              </div>

              {/* Verifiable Credentials via DCP */}
              <div className="rounded-md border border-violet-300 bg-violet-100/50 p-3 dark:border-violet-500/40 dark:bg-violet-900/20">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-violet-600 dark:text-violet-400">
                  Verifiable Credentials via DCP
                </p>
                <ul className="space-y-1.5 text-sm text-violet-700 dark:text-violet-300">
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true">🎫</span>
                    <span><strong>Compliance:</strong> VC from Credential Issuer</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-sky-200 bg-sky-50 p-4 dark:border-sky-500/30 dark:bg-sky-500/10">
            <div className="flex items-center gap-2">
              <span className="text-xl" aria-hidden="true">
                🔐
              </span>
              <h4 className="text-sm font-semibold text-sky-900 dark:text-sky-100">
                Transfer Process (Based on Contract Agreement)
              </h4>
            </div>
            <p className="text-sm text-sky-800 dark:text-sky-200">
              After a contract agreement is established, the consumer can initiate
              a transfer process to actually retrieve the data. At this phase,
              the following constraints are verified:
            </p>
            <ul className="space-y-1 text-sm text-sky-700 dark:text-sky-300">
              <li className="flex items-start gap-2">
                <span aria-hidden="true">📜</span>
                <span>
                  <strong>Delegation Evidence with licence:</strong> Requires valid delegation evidence with licence
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span aria-hidden="true">🎫</span>
                <span>
                  <strong>Delegation Evidence Registry:</strong> Requires valid delegation evidence from authorization registry
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              <strong className="font-semibold text-slate-900 dark:text-white">
                Key Point:
              </strong>{" "}
              All policy constraints are agreed upon during the contract negotiation phase.
              The difference is in <em>when enforcement happens</em>: negotiation-phase
              constraints are checked before creating the contract agreement, while
              transfer-phase constraints are checked when data is actually transferred.
              This follows the iSHARE trust framework for secure data sharing in dataspaces.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

