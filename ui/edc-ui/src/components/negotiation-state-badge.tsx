"use client";

type NegotiationState =
  | "REQUESTED"
  | "REQUESTING"
  | "OFFERED"
  | "ACCEPTED"
  | "AGREED"
  | "VERIFIED"
  | "FINALIZED"
  | "TERMINATING"
  | "TERMINATED";

type NegotiationStateBadgeProps = {
  state: string;
};

const STATE_CONFIG: Record<
  NegotiationState,
  {
    label: string;
    colors: string;
  }
> = {
  REQUESTED: {
    label: "Requested",
    colors: "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-200",
  },
  REQUESTING: {
    label: "Requesting",
    colors: "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-200",
  },
  OFFERED: {
    label: "Offered",
    colors: "border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-200",
  },
  ACCEPTED: {
    label: "Accepted",
    colors: "border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-200",
  },
  AGREED: {
    label: "Agreed",
    colors: "border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-200",
  },
  VERIFIED: {
    label: "Verified",
    colors: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200",
  },
  FINALIZED: {
    label: "Finalized",
    colors: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200",
  },
  TERMINATING: {
    label: "Terminating",
    colors: "border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-200",
  },
  TERMINATED: {
    label: "Terminated",
    colors: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-200",
  },
};

export function NegotiationStateBadge({ state }: NegotiationStateBadgeProps) {
  const config = STATE_CONFIG[state as NegotiationState] || {
    label: state,
    colors: "border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${config.colors}`}
      aria-label={`Negotiation state: ${config.label}`}
    >
      {config.label}
    </span>
  );
}

