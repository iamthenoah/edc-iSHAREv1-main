"use client";

import { ParticipantInfo } from "@/lib/ishare-participant-api";
import clsx from "clsx";

type Props = {
  participant: ParticipantInfo | undefined;
  isLoading: boolean;
  isError: boolean;
};

/**
 * WelcomeHero component - Hero section welcoming the participant
 *
 * Shows:
 * - Welcome message with participant name
 * - Participant status and key info
 * - Brief introduction to the dataspace
 */
export function WelcomeHero({ participant, isLoading, isError }: Props) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 dark:from-slate-900 dark:via-slate-800 dark:to-slate-700">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      <div className="relative mx-auto max-w-7xl px-6 py-16 sm:py-24">
        <div className="text-center">
          {/* Loading State */}
          {isLoading && (
            <div className="space-y-6">
              <div className="mx-auto h-16 w-96 animate-pulse rounded-lg bg-white/10" />
              <div className="mx-auto h-6 w-64 animate-pulse rounded bg-white/10" />
              <div className="mx-auto h-4 w-48 animate-pulse rounded bg-white/10" />
            </div>
          )}

          {/* Error State */}
          {isError && (
            <div className="space-y-6">
              <h1 className="text-4xl font-bold text-white sm:text-6xl">
                Welcome to the Dataspace
              </h1>
              <p className="mx-auto max-w-2xl text-xl text-slate-300">
                Your gateway to secure data sharing and collaboration
              </p>
              <div className="mx-auto max-w-md rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-amber-200">
                ⚠️ Participant information temporarily unavailable
              </div>
            </div>
          )}

          {/* Participant Loaded */}
          {participant && (
            <div className="space-y-8">
              {/* Welcome Header */}
              <div className="space-y-4">
                <h1 className="text-4xl font-bold text-white sm:text-6xl">
                  Welcome back,
                  <br />
                  <span className="bg-gradient-to-r from-sky-400 to-blue-400 bg-clip-text text-transparent">
                    {participant.name}
                  </span>
                </h1>

                <p className="mx-auto max-w-2xl text-xl text-slate-300">
                  Your gateway to secure data sharing in the iSHARE-EDC data spaces ecosystem
                </p>
              </div>

              {/* Participant Status */}
              <div className="mx-auto max-w-md">
                <div className="flex items-center justify-center gap-4 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                  <div className="flex items-center gap-2">
                    <span className={`h-3 w-3 rounded-full ${
                      participant.status === "Active" ? "bg-emerald-500" : "bg-slate-400"
                    }`} />
                    <span className="text-sm font-medium text-white">
                      {participant.status}
                    </span>
                  </div>

                  <div className="h-4 w-px bg-white/20" />

                  <div className="text-sm text-slate-300">
                    {participant.roles.length} role{participant.roles.length !== 1 ? "s" : ""}
                  </div>

                  <div className="h-4 w-px bg-white/20" />

                  <div className="text-sm text-slate-300">
                    {participant.agreements.length} agreement{participant.agreements.length !== 1 ? "s" : ""}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* Call to Action */}
          <div className="mt-12">
            <p className="text-lg text-slate-400">
              Ready to explore the dataspace?
            </p>
            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:justify-center">
              <a
                href="/dataspace"
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-base font-semibold text-white transition hover:bg-sky-700 hover:text-white focus:ring-2 focus:ring-sky-500 focus:ring-offset-2"
              >
                <span>🌌</span>
                Explore Space
              </a>
              <a
                href="/catalog"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 hover:text-white focus:ring-2 focus:ring-white/50"
              >
                <span>📚</span>
                Browse Catalog
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
