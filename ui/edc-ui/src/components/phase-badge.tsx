"use client";

import type { ConstraintPhase } from "@/types/catalog";

type PhaseBadgeProps = {
  phase: ConstraintPhase;
  compact?: boolean;
};

const PHASE_CONFIG: Record<
  ConstraintPhase,
  {
    label: string;
    icon: string;
    description: string;
    colors: string;
  }
> = {
  negotiation: {
    label: "Contract Negotiation",
    icon: "🤝",
    description: "Verified during contract negotiation (before contract agreement is created)",
    colors:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200",
  },
  transfer: {
    label: "Transfer Process",
    icon: "🔐",
    description: "Verified during transfer process (after contract agreement is established)",
    colors:
      "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-200",
  },
};

export function PhaseBadge({ phase, compact = false }: PhaseBadgeProps) {
  const config = PHASE_CONFIG[phase];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium tracking-wide ${config.colors}`}
      title={config.description}
      aria-label={`${config.label} phase`}
    >
      <span aria-hidden="true">{config.icon}</span>
      {!compact && <span>{config.label}</span>}
    </span>
  );
}

