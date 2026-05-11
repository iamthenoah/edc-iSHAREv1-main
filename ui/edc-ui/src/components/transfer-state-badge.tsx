"use client";

type TransferState =
  | "INITIAL"
  | "PROVISIONING"
  | "PROVISIONED"
  | "REQUESTING"
  | "REQUESTED"
  | "STARTING"
  | "STARTED"
  | "SUSPENDING"
  | "SUSPENDED"
  | "COMPLETING"
  | "COMPLETED"
  | "TERMINATING"
  | "TERMINATED"
  | "DEPROVISIONING"
  | "DEPROVISIONED";

type TransferStateBadgeProps = {
  state: string;
};

const STATE_CONFIG: Record<
  TransferState,
  {
    label: string;
    colors: string;
  }
> = {
  INITIAL: {
    label: "Initial",
    colors: "border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-200",
  },
  PROVISIONING: {
    label: "Provisioning",
    colors: "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-200",
  },
  PROVISIONED: {
    label: "Provisioned",
    colors: "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-200",
  },
  REQUESTING: {
    label: "Requesting",
    colors: "border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-200",
  },
  REQUESTED: {
    label: "Requested",
    colors: "border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-200",
  },
  STARTING: {
    label: "Starting",
    colors: "border-yellow-500/40 bg-yellow-500/10 text-yellow-700 dark:text-yellow-200",
  },
  STARTED: {
    label: "Started",
    colors: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200",
  },
  SUSPENDING: {
    label: "Suspending",
    colors: "border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-200",
  },
  SUSPENDED: {
    label: "Suspended",
    colors: "border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-200",
  },
  COMPLETING: {
    label: "Completing",
    colors: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200",
  },
  COMPLETED: {
    label: "Completed",
    colors: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200",
  },
  TERMINATING: {
    label: "Terminating",
    colors: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-200",
  },
  TERMINATED: {
    label: "Terminated",
    colors: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-200",
  },
  DEPROVISIONING: {
    label: "Deprovisioning",
    colors: "border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-200",
  },
  DEPROVISIONED: {
    label: "Deprovisioned",
    colors: "border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-200",
  },
};

export function TransferStateBadge({ state }: TransferStateBadgeProps) {
  const config = STATE_CONFIG[state as TransferState] || {
    label: state,
    colors: "border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${config.colors}`}
      aria-label={`Transfer state: ${config.label}`}
    >
      {config.label}
    </span>
  );
}

