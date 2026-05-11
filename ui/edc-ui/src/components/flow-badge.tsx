"use client";

import clsx from "clsx";
import type { FlowType } from "@/types/catalog";

type Props = {
  flow: FlowType;
};

const LABELS: Record<FlowType, string> = {
  membership: "Membership Required",
  delegation: "Delegation Required",
  general: "Standard Offer",
  pull: "Pull Flow",
};

const DESCRIPTIONS: Record<FlowType, string> = {
  membership: "Requires dataspace membership verification",
  delegation: "Requires delegation evidence from authorization registry",
  general: "Standard data offer with basic constraints",
  pull: "Consumer pulls data from provider",
};

export function FlowBadge({ flow }: Props) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium tracking-wide",
        flow === "membership" && "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200",
        flow === "delegation" && "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-200",
        flow === "general" && "border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-200",
        flow === "pull" && "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-200",
      )}
      title={DESCRIPTIONS[flow]}
      aria-label={`${LABELS[flow]} - ${DESCRIPTIONS[flow]}`}
    >
      {LABELS[flow]}
    </span>
  );
}

