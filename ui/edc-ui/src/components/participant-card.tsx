"use client";

import { useParticipantInfo } from "@/lib/ishare-participant-api";
import type { DataspaceAgreement } from "@/lib/ishare-participant-api";
import { RawDataViewer } from "@/components/raw-data-viewer";

type ParticipantCardProps = {
  participantId: string;
};

type CompactParticipantCardProps = {
  participantId: string;
};

type StatusBadgeProps = {
  status: "Active" | "Inactive";
};

type RoleBadgeProps = {
  role: string;
};

type AgreementCardProps = {
  agreement: DataspaceAgreement;
};

function StatusBadge({ status }: StatusBadgeProps) {
  const isActive = status === "Active";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
        isActive
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
          : "border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-200"
      }`}
      aria-label={`Status: ${status}`}
    >
      <span
        className={`size-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-slate-500"}`}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}

export function RoleBadge({ role }: RoleBadgeProps) {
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
      "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/40",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${config.color}`}
    >
      <span className="text-sm">{config.icon}</span>
      <span>{role.replace(/([A-Z])/g, " $1").trim()}</span>
    </span>
  );
}

function AgreementCard({ agreement }: AgreementCardProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-medium text-slate-900 dark:text-white">
              {agreement.title}
            </h4>
            <span className="inline-flex items-center rounded-full border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-slate-600 dark:border-white/20 dark:bg-white/10 dark:text-slate-400">
              {agreement.type}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-medium">Framework:</span>
            <span>{agreement.framework}</span>
          </div>
          {agreement.hash_file && (
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-medium">Hash:</span>
              <span className="font-mono">{agreement.hash_file}</span>
            </div>
          )}
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
            agreement.status === "Accepted" || agreement.status === "Active"
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
              : "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300"
          }`}
        >
          {agreement.status}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span>Signed: {new Date(agreement.sign_date).toLocaleDateString()}</span>
        {agreement.expiry_date && (
          <span>Expires: {new Date(agreement.expiry_date).toLocaleDateString()}</span>
        )}
      </div>
    </div>
  );
}

function ParticipantCardSkeleton() {
  return (
    <div className="animate-pulse space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-white/5">
      <div className="h-6 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="space-y-2">
        <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-700" />
      </div>
    </div>
  );
}

function ParticipantCardError({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 dark:border-red-500/40 dark:bg-red-500/10">
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden="true">
          ⚠️
        </span>
        <div className="flex-1">
          <h3 className="font-semibold text-red-800 dark:text-red-200">
            Failed to load participant information
          </h3>
          <p className="mt-1 text-sm text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center rounded-lg bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-900 transition hover:bg-red-200 dark:bg-red-900/30 dark:text-red-100 dark:hover:bg-red-900/50"
          >
            Retry
          </button>
        </div>
      </div>
    </div>
  );
}

export function FullParticipantCard({ participantId }: ParticipantCardProps) {
  const { data, isLoading, isError, error, refetch } =
    useParticipantInfo(participantId);

  if (isLoading) {
    return <ParticipantCardSkeleton />;
  }

  if (isError) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    return <ParticipantCardError error={errorMessage} onRetry={refetch} />;
  }

  if (!data) {
    return null;
  }

  return (
    <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
      <header className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
              {data.name}
            </h3>
            <p className="mt-1 font-mono text-sm text-slate-600 dark:text-slate-400">
              {data.participantId}
            </p>
          </div>
          <StatusBadge status={data.status} />
        </div>

        {data.roles.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {data.roles.map((role, index) => (
              <RoleBadge key={`${role.role}-${index}`} role={role.role} />
            ))}
          </div>
        )}
      </header>

      <div className="space-y-4">
        {data.adherence && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
            <h4 className="text-sm font-medium text-slate-900 dark:text-white">
              Adherence Status
            </h4>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-sm text-slate-600 dark:text-slate-300">
                {data.adherence.status}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Valid until:{" "}
                {new Date(data.adherence.validUntil).toLocaleDateString()}
              </span>
            </div>
          </div>
        )}

        {data.agreements.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-slate-900 dark:text-white">
              Dataspace Agreements ({data.agreements.length})
            </h4>
            <div className="space-y-2">
              {data.agreements.map((agreement, index) => (
                <AgreementCard
                  key={`${agreement.type}-${index}`}
                  agreement={agreement}
                />
              ))}
            </div>
          </div>
        )}

        {data.certificates && data.certificates.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-slate-900 dark:text-white">
              Certificates ({data.certificates.length})
            </h4>
            <div className="space-y-2">
              {data.certificates.map((cert, index) => (
                <div
                  key={`${cert.x5t_s256}-${index}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5"
                >
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {cert.subject_name}
                  </p>
                  <div className="mt-1 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      From: {new Date(cert.enabled_from).toLocaleDateString()}
                    </span>
                    <span>
                      Until: {new Date(cert.enabled_until).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Raw API Response */}
        <div className="pt-4 border-t border-slate-200 dark:border-white/10">
          <RawDataViewer
            data={data}
            title="Raw Participant API Response"
            defaultExpanded={false}
          />
        </div>
      </div>
    </article>
  );
}

export function CompactParticipantCard({
  participantId,
}: CompactParticipantCardProps) {
  const { data, isLoading, isError, error } = useParticipantInfo(participantId);

  if (isLoading) {
    return (
      <div className="inline-flex animate-pulse items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 dark:border-white/10 dark:bg-white/5">
        <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-700" />
      </div>
    );
  }

  if (isError) {
    const errorMessage =
      error instanceof Error ? error.message : "Failed to load";
    return (
      <div
        className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2"
        title={errorMessage}
      >
        <span className="text-sm text-red-700 dark:text-red-300">
          ⚠️ Error loading participant
        </span>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const isActive = data.status === "Active";

  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm dark:border-white/10 dark:bg-white/5">
      <div className="flex flex-col">
        <span className="text-sm font-medium text-slate-900 dark:text-white">
          {data.name}
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className={`size-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-slate-500"}`}
            aria-label={`Status: ${data.status}`}
          />
          <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
            {data.participantId}
          </span>
        </div>
      </div>
      {data.roles.length > 0 && (
        <div className="flex gap-1">
          {data.roles.slice(0, 2).map((role, index) => (
            <RoleBadge key={`${role.role}-${index}`} role={role.role} />
          ))}
          {data.roles.length > 2 && (
            <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2 py-1 text-xs text-slate-600 dark:border-white/20 dark:bg-white/10 dark:text-slate-300">
              +{data.roles.length - 2}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

