"use client";

import {
  useDelegationEvidence,
  validateDelegation,
} from "@/lib/ishare-delegation-api";
import type {
  DelegationRequest,
  PolicyRequirements,
  PolicySet,
} from "@/lib/ishare-delegation-api";
import { RawDataViewer } from "@/components/raw-data-viewer";

type DelegationEvidenceCardProps = {
  request: DelegationRequest;
  requirements?: PolicyRequirements;
};

type ValidationStatusBadgeProps = {
  isValid: boolean;
};

type CheckResultProps = {
  label: string;
  passed: boolean;
  description: string;
};

type PolicySetCardProps = {
  policySet: PolicySet;
  index: number;
};

function ValidationStatusBadge({ isValid }: ValidationStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${
        isValid
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
          : "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-200"
      }`}
      aria-label={`Validation status: ${isValid ? "Valid" : "Invalid"}`}
    >
      <span className="text-lg" aria-hidden="true">
        {isValid ? "✓" : "✗"}
      </span>
      {isValid ? "Valid" : "Invalid"}
    </span>
  );
}

function CheckResult({ label, passed, description }: CheckResultProps) {
  return (
    <div
      className={`flex items-start gap-3 rounded-lg border p-3 ${
        passed
          ? "border-emerald-500/30 bg-emerald-500/5 dark:border-emerald-500/30 dark:bg-emerald-500/5"
          : "border-red-500/30 bg-red-500/5 dark:border-red-500/30 dark:bg-red-500/5"
      }`}
    >
      <span
        className={`text-xl ${passed ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}
        aria-hidden="true"
      >
        {passed ? "✓" : "✗"}
      </span>
      <div className="flex-1">
        <h5
          className={`text-sm font-medium ${passed ? "text-emerald-900 dark:text-emerald-100" : "text-red-900 dark:text-red-100"}`}
        >
          {label}
        </h5>
        <p
          className={`mt-0.5 text-xs ${passed ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}`}
        >
          {description}
        </p>
      </div>
    </div>
  );
}

function PolicySetCard({ policySet, index }: PolicySetCardProps) {
  // Extract licenses from policySet.target.environment if available
  const licenses = policySet.target?.environment?.licenses || [];
  
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
      <h5 className="text-sm font-semibold text-slate-900 dark:text-white">
        Policy Set {index + 1}
      </h5>

      <div className="space-y-2">
        {licenses.length > 0 && (
          <div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Licenses:
            </span>
            <ul className="mt-0.5 space-y-1">
              {licenses.map((license, idx) => (
                <li
                  key={`${license}-${idx}`}
                  className="font-mono text-xs text-slate-700 dark:text-slate-300"
                >
                  • {license}
                </li>
              ))}
            </ul>
          </div>
        )}

        {policySet.policies && policySet.policies.length > 0 && (
          <div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Policies ({policySet.policies.length}):
            </span>
            <div className="mt-1 space-y-2">
              {policySet.policies.map((policy, policyIdx) => (
                <div
                  key={`policy-${policyIdx}`}
                  className="rounded border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-black/20"
                >
                  {/* Resource Info */}
                  {policy.target?.resource && (
                    <div className="mb-2 space-y-1">
                      <div>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                          Resource Type:
                        </span>
                        <p className="mt-0.5 font-mono text-xs text-slate-900 dark:text-white">
                          {policy.target.resource.type}
                        </p>
                      </div>
                      {policy.target.resource.identifiers && policy.target.resource.identifiers.length > 0 && (
                        <div>
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                            Identifiers:
                          </span>
                          <ul className="mt-0.5 space-y-0.5">
                            {policy.target.resource.identifiers.map((id, idx) => (
                              <li
                                key={`${id}-${idx}`}
                                className="font-mono text-xs text-slate-700 dark:text-slate-300"
                              >
                                • {id}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Actions */}
                  {policy.target?.actions && policy.target.actions.length > 0 && (
                    <div className="mb-2">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        Actions:
                      </span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {policy.target.actions.map((action, actionIdx) => (
                          <span
                            key={`${action}-${actionIdx}`}
                            className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                          >
                            {action}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Rules */}
                  {policy.rules && policy.rules.length > 0 && (
                    <div className="flex items-center gap-2">
                      {policy.rules.map((rule, ruleIdx) => (
                        <span
                          key={`rule-${ruleIdx}`}
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            rule.permit === true
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                              : rule.deny === true
                              ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300"
                              : "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300"
                          }`}
                        >
                          {rule.permit === true ? "✓ Permit" : rule.deny === true ? "✗ Deny" : rule.effect}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DelegationCardSkeleton() {
  return (
    <div className="animate-pulse space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-center justify-between">
        <div className="h-6 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-8 w-20 rounded-full bg-slate-200 dark:bg-slate-700" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-4 w-4/6 rounded bg-slate-200 dark:bg-slate-700" />
      </div>
    </div>
  );
}

function DelegationCardError({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 dark:border-red-500/40 dark:bg-red-500/10">
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden="true">
          ⚠️
        </span>
        <div className="flex-1">
          <h3 className="font-semibold text-red-800 dark:text-red-200">
            Failed to load delegation evidence
          </h3>
          <p className="mt-1 text-sm text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center rounded-lg bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-900 transition hover:bg-red-200 dark:bg-red-900/30 dark:text-red-100 dark:hover:bg-red-900/50"
          >
            Retry
          </button>
        </div>
      </div>
    </div>
  );
}

export function DelegationEvidenceCard({
  request,
  requirements,
}: DelegationEvidenceCardProps) {
  const { data, isLoading, isError, error, refetch } =
    useDelegationEvidence(request);

  if (isLoading) {
    return <DelegationCardSkeleton />;
  }

  if (isError) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    return <DelegationCardError error={errorMessage} onRetry={refetch} />;
  }

  if (!data) {
    return null;
  }

  const validation = requirements
    ? validateDelegation(data, requirements)
    : null;

  const notBeforeDate = new Date(data.notBefore * 1000);
  const notOnOrAfterDate = new Date(data.notOnOrAfter * 1000);

  return (
    <article className="w-full space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
      <header className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
              Delegation Evidence
            </h3>
            <p className="mt-1 font-mono text-sm text-slate-600 dark:text-slate-400">
              Issued by: {data.policyIssuer}
            </p>
            <p className="mt-0.5 font-mono text-sm text-slate-600 dark:text-slate-400">
              Target: {data.target.accessSubject}
            </p>
          </div>
          {validation && <ValidationStatusBadge isValid={validation.isValid} />}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5">
          <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Validity Period
          </h4>
          <div className="mt-1 flex flex-wrap items-center gap-4 text-sm text-slate-900 dark:text-white">
            <span>From: {notBeforeDate.toLocaleString()}</span>
            <span>Until: {notOnOrAfterDate.toLocaleString()}</span>
          </div>
        </div>
      </header>

      {validation && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
            Validation Checks
          </h4>
          <div className="space-y-2">
            <CheckResult
              label="1. Licence Match"
              passed={validation.checks.licenceMatch}
              description={
                validation.checks.licenceMatch
                  ? "Policy issuer matches expected authorization registry"
                  : "Policy issuer does not match expected authorization registry"
              }
            />
            <CheckResult
              label="2. Registry Match"
              passed={validation.checks.registryMatch}
              description={
                validation.checks.registryMatch
                  ? "Target access subject matches expected participant"
                  : "Target access subject does not match expected participant"
              }
            />
            <CheckResult
              label="3. Resource Match"
              passed={validation.checks.resourceMatch}
              description={
                validation.checks.resourceMatch
                  ? "Resource type and identifier match requirements"
                  : "Resource type or identifier does not match requirements"
              }
            />
            <CheckResult
              label="4. Action Match"
              passed={validation.checks.actionMatch}
              description={
                validation.checks.actionMatch
                  ? "All required actions are present in delegation"
                  : "Some required actions are missing from delegation"
              }
            />
            <CheckResult
              label="5. Validity Period"
              passed={validation.checks.validityPeriod}
              description={
                validation.checks.validityPeriod
                  ? "Delegation is valid at current time"
                  : "Delegation is not valid at current time"
              }
            />
          </div>

          {validation.errors.length > 0 && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 dark:border-red-500/40 dark:bg-red-500/10">
              <h5 className="text-sm font-semibold text-red-800 dark:text-red-200">
                Validation Errors
              </h5>
              <ul className="mt-2 space-y-1">
                {validation.errors.map((err, index) => (
                  <li
                    key={`error-${index}`}
                    className="text-xs text-red-700 dark:text-red-300"
                  >
                    • {err}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {data.policySets.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
            Policy Sets ({data.policySets.length})
          </h4>
          <div className="space-y-3">
            {data.policySets.map((policySet, index) => (
              <PolicySetCard
                key={`policyset-${index}`}
                policySet={policySet}
                index={index}
              />
            ))}
          </div>
        </div>
      )}

      {/* Raw Delegation Evidence */}
      <div className="pt-4 border-t border-slate-200 dark:border-white/10">
        <RawDataViewer
          data={data}
          title="Raw Delegation Evidence"
          defaultExpanded={false}
        />
      </div>
    </article>
  );
}

