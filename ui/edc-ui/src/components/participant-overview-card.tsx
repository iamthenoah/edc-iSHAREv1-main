"use client";

import { useParticipantInfo } from "@/lib/ishare-participant-api";
import Link from "next/link";

type ParticipantConfig = {
  id: string;
  name: string;
  description: string;
  role: string;
  hasOfferCatalog: boolean;
  catalogUrl?: string;
};

type Props = {
  participant: ParticipantConfig;
};

function StatusBadge({ status }: { status: "Active" | "Inactive" }) {
  const isActive = status === "Active";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
        isActive
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
          : "border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-300"
      }`}
      aria-label={`Status: ${status}`}
    >
      <span
        className={`size-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-slate-500"}`}
        aria-hidden="true"
      />
      <span>{status}</span>
    </span>
  );
}

function RoleTypeBadge({ role }: { role: string }) {
  const roleConfig = {
    ServiceProvider: {
      icon: "🏥",
      color:
        "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/40",
    },
    ServiceConsumer: {
      icon: "📱",
      color:
        "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/40",
    },
    EntitledParty: {
      icon: "🔐",
      color:
        "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/40",
    },
    AuthorizationRegistry: {
      icon: "🔐",
      color:
        "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/40",
    },
  };

  const config = roleConfig[role as keyof typeof roleConfig] || {
    icon: "👤",
    color:
      "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/40",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${config.color}`}
    >
      <span>{config.icon}</span>
      <span>{role.replace(/([A-Z])/g, " $1").trim()}</span>
    </span>
  );
}

function ParticipantOverviewSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-white/5">
      <div className="mb-4 space-y-2">
        <div className="h-6 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
        <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-white/10" />
      </div>
      <div className="mb-4 h-8 w-32 rounded-full bg-slate-200 dark:bg-white/10" />
      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="h-16 rounded-lg bg-slate-200 dark:bg-white/10" />
        <div className="h-16 rounded-lg bg-slate-200 dark:bg-white/10" />
      </div>
      <div className="flex gap-2">
        <div className="h-10 flex-1 rounded-lg bg-slate-200 dark:bg-white/10" />
        <div className="h-10 flex-1 rounded-lg bg-slate-200 dark:bg-white/10" />
      </div>
    </div>
  );
}

export function ParticipantOverviewCard({ participant }: Props) {
  const { data: participantInfo, isLoading, error } = useParticipantInfo(participant.id);

  if (isLoading) {
    return <ParticipantOverviewSkeleton />;
  }

  if (error || !participantInfo) {
    return (
      <article className="rounded-xl border border-red-500/30 bg-red-500/5 p-6 dark:border-red-500/40 dark:bg-red-500/10">
        <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
          <span>⚠️</span>
          <span className="font-medium">Failed to load participant</span>
        </div>
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">
          {participant.name}
        </p>
      </article>
    );
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:shadow-lg dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10">
      {/* Header */}
      <header className="mb-4">
        <div className="mb-2 flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              {participantInfo.name}
            </h3>
            <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-400">
              {participantInfo.participantId}
            </p>
          </div>
          <StatusBadge status={participantInfo.status} />
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {participant.description}
        </p>
      </header>

      {/* Role Badge */}
      <div className="mb-4">
        <RoleTypeBadge role={participant.role} />
      </div>

      {/* Key Stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-black/30">
          <p className="text-xs text-slate-500 dark:text-slate-400">Roles</p>
          <p className="mt-1 font-semibold text-slate-900 dark:text-white">
            {participantInfo.roles.length}
          </p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-black/30">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Agreements
          </p>
          <p className="mt-1 font-semibold text-slate-900 dark:text-white">
            {participantInfo.agreements.length}
          </p>
        </div>
      </div>

      {/* Actions */}
      <footer className="flex gap-2">
        <Link
          href={`/participants/${encodeURIComponent(participant.id)}`}
          className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-center text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          View Details
        </Link>

        {participant.hasOfferCatalog && participant.catalogUrl && (
          <Link
            href={participant.catalogUrl}
            className="flex-1 rounded-lg bg-sky-500 px-4 py-2 text-center text-sm font-medium !text-white transition-colors hover:bg-sky-600 dark:bg-sky-600 dark:hover:bg-sky-500 !dark:hover:!text-white"
          >
            View Catalog
          </Link>
        )}
      </footer>
    </article>
  );
}

