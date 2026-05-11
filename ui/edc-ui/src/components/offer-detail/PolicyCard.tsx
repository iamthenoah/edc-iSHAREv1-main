"use client";

import { useState } from "react";
import { shortenIdentifier } from "@/lib/text";
import { useCredentials, findCredentialByType } from "@/lib/credentials-api";
import type { OfferPolicy, ConstraintType, PolicyConstraint } from "@/types/catalog";
import type { VerifiableCredential, CredentialType as VCCredentialType } from "@/types/credentials";
import { formatCredentialDate } from "@/types/credentials";
import { FieldLabel } from "./FieldLabel";
import { RequestCredentialModal } from "@/components/request-credential-modal";

type PolicyCardProps = {
  policy: OfferPolicy;
  assetId: string;
  participantId?: string;
};

const CONSTRAINT_TYPE_INFO: Record<
  ConstraintType,
  { label: string; icon: string; description: string }
> = {
  participant_registry: {
    label: "Dataspace Membership",
    icon: "🏛️",
    description: "hasDataspaceMembership",
  },
  dataspace_agreement: {
    label: "Dataspace Agreement",
    icon: "📜",
    description: "hasDataspaceAgreement",
  },
  participant_identity: {
    label: "Participant Role",
    icon: "👤",
    description: "hasRole",
  },
  authorization_registry: {
    label: "Delegation Evidence Registry",
    icon: "📜",
    description: "hasDelegationEvidence",
  },
  resource_access: {
    label: "Delegation Evidence Licence",
    icon: "🎫",
    description: "hasResourceAccess",
  },
  action_permission: {
    label: "Action Permission",
    icon: "📋",
    description: "hasActionPermission",
  },
  generic: {
    label: "Generic Constraint",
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

/**
 * Get the credential type required by a constraint
 */
function getRequiredCredentialType(constraint: PolicyConstraint): VCCredentialType | null {
  const operand = constraint.rightOperand?.toString() || "";
  
  if (
    operand.includes("IshareFrameworkComplianceCredential") ||
    operand.includes("compliance")
  ) {
    return "IshareFrameworkComplianceCredential";
  }
  
  if (
    operand.includes("DataspaceMembershipCredential") ||
    operand.includes("membership")
  ) {
    return "DataspaceMembershipCredential";
  }
  
  return null;
}

function formatRightOperand(value?: string | number | boolean): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") {
    // Don't shorten on detail page - show full value
    return value;
  }
  return String(value);
}

/**
 * Check if user has the credential to satisfy a constraint
 */
function checkConstraintCompliance(
  constraint: PolicyConstraint,
  credentials: VerifiableCredential[] | undefined
): { met: boolean; credential?: VerifiableCredential } {
  if (!credentials) {
    return { met: false };
  }

  const requiredType = getRequiredCredentialType(constraint);
  if (!requiredType) {
    // For non-credential constraints, assume met (would need actual check)
    return { met: true };
  }

  const credential = findCredentialByType(credentials, requiredType);
  if (credential && credential.status === "active") {
    return { met: true, credential };
  }

  return { met: false };
}

export function PolicyCard({ policy, assetId, participantId = "did:web:pa1.test" }: PolicyCardProps) {
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const { data: credentials } = useCredentials(participantId);
  
  const policyLabel = shortenIdentifier(policy.id, 16, 8);
  const targetLabel = policy.target
    ? shortenIdentifier(policy.target, 18, 8)
    : undefined;

  // Calculate constraint compliance
  const constraintResults = policy.constraints.map(constraint => ({
    constraint,
    ...checkConstraintCompliance(constraint, credentials),
  }));

  return (
    <>
      <article className="w-full space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
        <header className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <h3
              className="text-lg font-semibold text-slate-900 dark:text-white"
              title={policy.id}
            >
              Policy {policyLabel}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="rounded-full bg-violet-100 px-2 py-1 font-medium text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                {policy.constraints.length} constraints
              </span>
            </div>
          </div>
          <div className="grid gap-3 text-xs text-slate-600 dark:text-slate-300 sm:grid-cols-2">
            <div>
              <span className="block text-slate-500 dark:text-slate-400">
                <FieldLabel
                  label="Permission"
                  info="The action permitted by this policy."
                />
              </span>
              <div className="mt-1">
                <span className="inline-block rounded bg-violet-100 px-2 py-1 text-xs font-medium text-violet-900 dark:bg-violet-900/30 dark:text-violet-200">
                  Use
                </span>
              </div>
            </div>
            <div>
              <span className="block text-slate-500 dark:text-slate-400">
                <FieldLabel
                  label="Target"
                  info="Identifier of the asset or dataset this policy governs."
                />
              </span>
              <span
                className="font-mono text-[11px] text-slate-900 dark:text-slate-100"
                title={policy.target ?? undefined}
              >
                {targetLabel ?? policy.target ?? assetId ?? "—"}
              </span>
            </div>
          </div>
        </header>

        {policy.constraints.length > 0 ? (
          <div className="space-y-2">
            <div className="rounded-lg border border-violet-200/60 bg-violet-50/50 p-4 dark:border-violet-500/30 dark:bg-violet-950/30">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-violet-900 dark:text-violet-100">
                  Permission Use Constraints
                </h4>
                <span className="text-xs font-medium text-violet-700 dark:text-violet-300">
                  {policy.constraints.length}
                </span>
              </div>
              <div className="space-y-2">
                {constraintResults.map(({ constraint, met, credential }, idx) => {
                  const info = CONSTRAINT_TYPE_INFO[constraint.type];
                  const isCredentialConstraint = isComplianceCredentialConstraint(constraint);
                  
                  return (
                    <div
                      key={`${constraint.type}-${idx}`}
                      className="rounded-lg border border-violet-200/80 bg-white p-3 shadow-sm dark:border-violet-500/40 dark:bg-slate-800/50"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="text-base leading-none" aria-hidden="true">
                          {isCredentialConstraint ? "🎫" : info.icon}
                        </span>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="text-xs font-semibold text-violet-900 dark:text-violet-100">
                            {isCredentialConstraint
                              ? "Framework Compliance Credential"
                              : info.label}
                          </div>
                          <div className="text-xs font-mono text-violet-700/90 dark:text-violet-200/80 break-words">
                            {formatRightOperand(constraint.rightOperand)}
                          </div>
                          
                          {/* Show credential details if constraint is met */}
                          {met && credential && (
                            <div className="mt-2 pt-2 border-t border-violet-200/50 dark:border-violet-500/20">
                              <p className="text-xs text-violet-700 dark:text-violet-300">
                                You have this credential:
                              </p>
                              <ul className="mt-1 space-y-0.5 text-xs text-violet-600 dark:text-violet-400">
                                <li>• Issuer: {credential.issuer.id}</li>
                                <li>
                                  • Valid until:{" "}
                                  {credential.expirationDate
                                    ? formatCredentialDate(credential.expirationDate)
                                    : "No expiration"}
                                </li>
                              </ul>
                            </div>
                          )}
                          
                          {/* Show request button if credential constraint not met */}
                          {!met && isCredentialConstraint && (
                            <div className="mt-2 pt-2 border-t border-violet-200/50 dark:border-violet-500/20">
                              <p className="text-xs text-amber-600 dark:text-amber-400 mb-2">
                                ⚠️ You don&apos;t have this credential yet.
                              </p>
                              <button
                                type="button"
                                onClick={() => setIsRequestModalOpen(true)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700"
                              >
                                🎫 Request Compliance Credential
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This policy does not define any explicit constraints.
          </p>
        )}
      </article>

      {/* Request Credential Modal */}
      <RequestCredentialModal
        participantId={participantId}
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
      />
    </>
  );
}
