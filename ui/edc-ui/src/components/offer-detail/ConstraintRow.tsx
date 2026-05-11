"use client";

import { PhaseBadge } from "@/components/phase-badge";
import { ConstraintTypeBadge } from "@/components/constraint-type-badge";
import type { PolicyConstraint } from "@/types/catalog";

type ConstraintRowProps = {
  constraint: PolicyConstraint;
  showPhase?: boolean;
};

const formatConstraintIri = (iri: string): string => {
  const iriMap: Record<string, string> = {
    "ishare:participant": "Participant ID",
    "ishare:participantRegistry": "Participant Registry",
    "ishare:authorizationRegistry": "Authorization Registry",
    "ishare:resource": "Resource",
    "ishare:action": "Action",
    "https://w3id.org/ishare/v2/ns/participant": "Participant ID",
    "https://w3id.org/ishare/v2/ns/participantRegistry": "Participant Registry",
    "https://w3id.org/ishare/v2/ns/authorizationRegistry":
      "Authorization Registry",
    "https://w3id.org/ishare/v2/ns/resource": "Resource",
    "https://w3id.org/ishare/v2/ns/action": "Action",
  };

  return iriMap[iri] || iri.replace(/^.*[:#]/, "");
};

const formatOperator = (operator?: string): string => {
  if (!operator) {
    return "=";
  }

  const operatorMap: Record<string, string> = {
    "odrl:eq": "=",
    eq: "=",
    EQ: "=",
    "odrl:neq": "≠",
    neq: "≠",
    NEQ: "≠",
    "odrl:lt": "<",
    lt: "<",
    LT: "<",
    "odrl:lteq": "≤",
    lteq: "≤",
    LTEQ: "≤",
    "odrl:gt": ">",
    gt: ">",
    GT: ">",
    "odrl:gteq": "≥",
    gteq: "≥",
    GTEQ: "≥",
  };

  return operatorMap[operator] || operator.replace("odrl:", "").toUpperCase();
};

const renderConstraintHelp = (constraint: PolicyConstraint): string => {
  const { type, phase } = constraint;

  const helpMap: Record<string, string> = {
    participant_registry:
      "Consumer must be registered in the specified participant registry",
    dataspace_agreement:
      "Consumer must accept the specified dataspace terms and agreements",
    authorization_registry:
      "Consumer must provide delegation evidence from the authorization registry",
    participant_identity: "Participant role identifier must match the specified value",
    resource_access: "Specifies the licence which need to be granted in the delegation evidence",
    action_permission: "Defines the allowed actions on the resource",
    generic: "Custom constraint that must be satisfied",
  };

  const phaseContext =
    phase === "negotiation"
      ? "Evaluated during contract negotiation"
      : "Evaluated during data transfer";

  return `${helpMap[type]} • ${phaseContext}`;
};

export function ConstraintRow({ constraint, showPhase = true }: ConstraintRowProps) {
  const formattedLeftOperand = formatConstraintIri(constraint.leftOperand);
  const formattedOperator = formatOperator(constraint.operator);
  const rightOperandValue =
    constraint.typedOperand?.value ?? String(constraint.rightOperand ?? "");
  const helpText = renderConstraintHelp(constraint);

  return (
    <li
      className="space-y-2.5 rounded-lg border border-violet-200/80 bg-white p-3 shadow-sm dark:border-violet-500/40 dark:bg-slate-800/50"
      title={helpText}
    >
      {showPhase && (
        <div className="flex flex-wrap items-center gap-2">
          <PhaseBadge phase={constraint.phase} compact />
          <ConstraintTypeBadge type={constraint.type} compact />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-violet-900 dark:text-violet-100">
          {formattedLeftOperand}
        </span>
        <span className="text-violet-600 dark:text-violet-400">
          {formattedOperator}
        </span>
        <span className="font-mono text-xs text-violet-700/90 dark:text-violet-200/80">
          {rightOperandValue}
        </span>
      </div>

      {showPhase && (
        <p className="text-xs text-slate-600 dark:text-slate-400">{helpText}</p>
      )}
    </li>
  );
}


