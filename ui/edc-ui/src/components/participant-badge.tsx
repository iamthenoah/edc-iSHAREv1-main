"use client";

import { useParticipantInfo } from "@/lib/ishare-participant-api";
import { RoleBadge } from "@/components/participant-card";

type Props = {
  participantId: string;
  variant?: "compact" | "detailed";
  showRoles?: boolean;
};

/**
 * ParticipantBadge component displays participant information from iSHARE registry
 * 
 * Features:
 * - Shows participant name and status
 * - Displays roles (optional)
 * - Compact or detailed view
 * - Loading and error states
 */
export function ParticipantBadge({ participantId, variant = "compact", showRoles = false }: Props) {
  const { data, isLoading, isError } = useParticipantInfo(participantId);

  if (isLoading) {
    return (
      <div className="inline-flex items-center gap-2">
        <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
          {participantId}
        </span>
        <div className="h-4 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="inline-flex items-center gap-2">
        <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
          {participantId}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">(info unavailable)</span>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className="inline-flex items-center gap-3 text-sm">
        {data.status === "Active" ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
            <span className="size-2 rounded-full bg-emerald-500" />
            Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
            <span className="size-2 rounded-full bg-slate-400" />
            Inactive
          </span>
        )}
        <span className="font-medium text-slate-900 dark:text-white">
          {data.name}
        </span>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          {participantId}
        </span>
        {showRoles && data.roles.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {data.roles.map((role, idx) => (
              <RoleBadge key={idx} role={role.role} />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Detailed variant
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-3">
            <span className="text-base font-semibold text-slate-900 dark:text-white">
              {data.name}
            </span>
            {data.status === "Active" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                <span className="size-2 rounded-full bg-emerald-500" />
                Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800 dark:bg-slate-800/30 dark:text-slate-300">
                <span className="size-2 rounded-full bg-slate-400" />
                Inactive
              </span>
            )}
          </div>
          <div className="font-mono text-xs text-slate-600 dark:text-slate-400">
            {participantId}
          </div>
        </div>
      </div>

      {showRoles && data.roles.length > 0 && (
        <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-white/10">
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Roles
          </div>
          <div className="flex flex-wrap gap-2">
            {data.roles.map((role, idx) => (
              <RoleBadge key={idx} role={role.role} />
            ))}
          </div>
        </div>
      )}

      {data.agreements.length > 0 && (
        <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-white/10">
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Agreements
          </div>
          <div className="space-y-1.5">
            {data.agreements.map((agreement, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="text-slate-600 dark:text-slate-400">
                  {agreement.title}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    agreement.status === "Accepted"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-800 dark:bg-slate-800/30 dark:text-slate-300"
                  }`}
                >
                  {agreement.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

