"use client";

import type { ConstraintType } from "@/types/catalog";

type ConstraintTypeBadgeProps = {
  type: ConstraintType;
  compact?: boolean;
};

const TYPE_CONFIG: Record<
  ConstraintType,
  {
    label: string;
    icon: string;
    description: string;
    colors: string;
  }
> = {
  participant_registry: {
    label: "Dataspace Membership",
    icon: "🏛️",
    description: "Verifies participant is registered in specified registry (checked during contract negotiation)",
    colors:
      "border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-200",
  },
  dataspace_agreement: {
    label: "Dataspace Agreement",
    icon: "📋",
    description: "Requires acceptance of dataspace terms and agreements (checked during contract negotiation)",
    colors:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200",
  },
  authorization_registry: {
    label: "Delegation Evidence Registry",
    icon: "📜",
    description: "Requires delegation evidence from authorization registry (checked during transfer process)",
    colors:
      "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-200",
  },
  participant_identity: {
    label: "Participant Role",
    icon: "👤",
    description: "Matches participant identifier and role (checked during contract negotiation)",
    colors:
      "border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-200",
  },
  resource_access: {
    label: "Delegation Evidence Licence",
    icon: "🎫",
    description: "Specifies resource type and identifier requirements (checked during transfer process)",
    colors:
      "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-200",
  },
  action_permission: {
    label: "Action Permission",
    icon: "📋",
    description: "Defines allowed actions on the resource (checked during transfer process)",
    colors:
      "border-teal-500/40 bg-teal-500/10 text-teal-700 dark:text-teal-200",
  },
  generic: {
    label: "Generic",
    icon: "⚙️",
    description: "General constraint",
    colors:
      "border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-200",
  },
};

export function ConstraintTypeBadge({
  type,
  compact = false,
}: ConstraintTypeBadgeProps) {
  const config = TYPE_CONFIG[type];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium tracking-wide ${config.colors}`}
      title={config.description}
      aria-label={`${config.label} constraint`}
    >
      <span aria-hidden="true">{config.icon}</span>
      {!compact && <span>{config.label}</span>}
    </span>
  );
}

