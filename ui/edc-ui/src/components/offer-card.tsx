"use client";

import Link from "next/link";

import { CompactParticipantCard } from "@/components/participant-card";
import { shortenIdentifier } from "@/lib/text";
import type { CatalogOffer, ConstraintType, PolicyConstraint } from "@/types/catalog";
import { extractProviderParticipantId } from "@/lib/constraint-helpers";

type Props = {
  offer: CatalogOffer;
};

const CONSTRAINT_TYPE_INFO: Record<
  ConstraintType,
  { label: string; icon: string; description: string }
> = {
  participant_registry: {
    label: "Membership",
    icon: "🏛️",
    description: "hasDataspaceMembership",
  },
  dataspace_agreement: {
    label: "Agreement",
    icon: "📜",
    description: "hasDataspaceAgreement",
  },
  participant_identity: {
    label: "Role",
    icon: "👤",
    description: "hasRole",
  },
  authorization_registry: {
    label: "Registry",
    icon: "📜",
    description: "hasDelegationEvidence",
  },
  resource_access: {
    label: "Licence",
    icon: "🎫",
    description: "hasResourceAccess",
  },
  action_permission: {
    label: "Action",
    icon: "📋",
    description: "hasActionPermission",
  },
  generic: {
    label: "Constraint",
    icon: "⚙️",
    description: "Custom constraint",
  },
};

/**
 * Check if a constraint is related to compliance credentials
 */
function isComplianceCredentialConstraint(constraint: PolicyConstraint): boolean {
  const operand = constraint.rightOperand?.toString().toLowerCase() || "";
  const left = constraint.leftOperand.toLowerCase();
  
  return (
    operand.includes("compliancecredential") ||
    operand.includes("compliance") ||
    left.includes("compliancecredential") ||
    left.includes("frameworkcompliance")
  );
}

function _formatRightOperand(value?: string | number | boolean): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") {
    // Shorten long values
    if (value.length > 30) {
      return value.substring(0, 27) + "...";
    }
    return value;
  }
  return String(value);
}

function getAllConstraints(offer: CatalogOffer): PolicyConstraint[] {
  const allConstraints = offer.policies.flatMap((policy) => policy.constraints);

  // Deduplicate constraints by type and rightOperand to avoid showing duplicates
  // when multiple policies have the same constraint
  const seen = new Set<string>();
  return allConstraints.filter((constraint) => {
    const key = `${constraint.type}:${constraint.rightOperand}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

/**
 * Get constraint badge info for compact display
 */
function getConstraintBadges(constraints: PolicyConstraint[]): {
  icon: string;
  label: string;
  type: ConstraintType | "compliance";
}[] {
  const badges: { icon: string; label: string; type: ConstraintType | "compliance" }[] = [];
  const seenTypes = new Set<string>();

  for (const constraint of constraints) {
    if (isComplianceCredentialConstraint(constraint)) {
      if (!seenTypes.has("compliance")) {
        badges.push({ icon: "🎫", label: "Compliance", type: "compliance" });
        seenTypes.add("compliance");
      }
    } else {
      const info = CONSTRAINT_TYPE_INFO[constraint.type];
      if (!seenTypes.has(constraint.type)) {
        badges.push({ icon: info.icon, label: info.label, type: constraint.type });
        seenTypes.add(constraint.type);
      }
    }
  }

  return badges;
}

export function OfferCard({ offer }: Props) {
  const primaryPolicy = offer.policies[0];
  const datasetLabel = shortenIdentifier(offer.datasetId);
  const policyLabel = primaryPolicy
    ? shortenIdentifier(primaryPolicy.id)
    : undefined;

  const providerParticipantId =
    extractProviderParticipantId(offer) || "did:web:pa0.test";

  // Get all deduplicated constraints
  const allConstraints = getAllConstraints(offer);

  // Check for compliance requirement
  const hasComplianceRequirement = allConstraints.some(isComplianceCredentialConstraint);
  const hasDelegation = allConstraints.some(
    (c) => c.type === "authorization_registry" || c.type === "resource_access"
  );

  // Get constraint badges for compact display
  const constraintBadges = getConstraintBadges(allConstraints);

  return (
    <article className="group flex h-full flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50 transition hover:border-slate-300 hover:shadow-slate-300/50 dark:border-white/5 dark:bg-white/5 dark:shadow-black/30 dark:hover:border-slate-100/20 dark:hover:bg-white/10">
      <div className="flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">
            Data Asset
          </span>
          <div className="flex items-center gap-2">
            {hasComplianceRequirement && (
              <span
                className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                title="Requires iSHARE Framework Compliance Credential"
              >
                🎫 Compliance Required
              </span>
            )}
            {hasDelegation && !hasComplianceRequirement && (
              <span
                className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700 dark:bg-sky-900/30 dark:text-sky-300"
                title="Requires delegation evidence"
              >
                🔐 Delegation
              </span>
            )}
            <span className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Offer
            </span>
          </div>
        </div>

        {/* Asset Information */}
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {offer.title}
          </h3>
          {offer.description ? (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {offer.description}
            </p>
          ) : (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              No description provided.
            </p>
          )}
        </div>

        {/* Provider Section */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-slate-900 dark:text-white">
            Provider Information
          </h4>
          <CompactParticipantCard participantId={providerParticipantId} />
        </div>

        {/* Policy Section */}
        {primaryPolicy && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-t border-slate-200 pt-3 dark:border-white/10">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Usage Policy
              </span>
            </div>

            {/* Contract Policy Badges */}
            {constraintBadges.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Contract Policy
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {constraintBadges.map((badge, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                        badge.type === "compliance"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <span className="text-xs">{badge.icon}</span>
                      {badge.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Permission & Action - only show if no badges (no constraints) */}
            {constraintBadges.length === 0 && (
              <div className="rounded-lg border border-violet-200 bg-violet-50 p-3 dark:border-violet-500/30 dark:bg-violet-500/10">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-violet-700 dark:text-violet-300">
                    Permission
                  </span>
                  <span className="rounded bg-violet-100 px-2 py-1 text-xs font-medium text-violet-900 dark:bg-violet-900/30 dark:text-violet-200">
                    Use
                  </span>
                </div>
                <p className="mt-2 text-xs text-violet-600 dark:text-violet-400">
                  No specific constraints defined.
                </p>
              </div>
            )}
          </div>
        )}

        {!primaryPolicy && (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No policy attached to this offer.
          </p>
        )}
      </div>

      {/* Footer: IDs and Action */}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-white/5">
        <dl className="text-xs text-slate-500 dark:text-slate-400">
          <div>
            <dt className="font-medium text-slate-700 dark:text-slate-300">
              Asset ID
            </dt>
            <dd
              className="truncate font-mono text-slate-500 dark:text-slate-400"
              title={offer.datasetId}
            >
              {datasetLabel}
            </dd>
          </div>
          {primaryPolicy ? (
            <div className="mt-2">
              <dt className="font-medium text-slate-700 dark:text-slate-300">
                Policy ID
              </dt>
              <dd
                className="truncate font-mono text-slate-500 dark:text-slate-400"
                title={primaryPolicy.id}
              >
                {policyLabel}
              </dd>
            </div>
          ) : null}
        </dl>
        <Link
          href={`/offers/${encodeURIComponent(offer.datasetId)}`}
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}
