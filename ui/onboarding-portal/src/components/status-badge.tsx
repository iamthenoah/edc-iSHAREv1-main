import clsx from "clsx";
import type { ApplicationStatus } from "@/lib/types";

const statusConfig: Record<ApplicationStatus, { label: string; classes: string; icon: string }> = {
  pending: {
    label: "Pending Review",
    classes: "bg-amber-100 text-amber-800 border-amber-300",
    icon: "⏳",
  },
  under_review: {
    label: "Under Review",
    classes: "bg-blue-100 text-blue-800 border-blue-300",
    icon: "🔍",
  },
  approved: {
    label: "Approved",
    classes: "bg-sage-100 text-sage-800 border-sage-300",
    icon: "✓",
  },
  rejected: {
    label: "Rejected",
    classes: "bg-red-100 text-red-800 border-red-300",
    icon: "✕",
  },
};

interface StatusBadgeProps {
  status: ApplicationStatus;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span 
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border font-medium",
        config.classes,
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm"
      )}
    >
      <span>{config.icon}</span>
      <span>{config.label}</span>
    </span>
  );
}

