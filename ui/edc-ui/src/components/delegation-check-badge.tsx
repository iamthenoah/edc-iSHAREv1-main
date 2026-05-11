"use client";

import { useDelegationEvidence, validateDelegation, createDelegationPolicy, type DelegationRequest, type PolicyRequirements } from "@/lib/ishare-delegation-api";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/toast";

type Props = {
  request: DelegationRequest;
  requirements: PolicyRequirements;
  variant?: "badge" | "detailed";
  authorizationRegistry?: string;
  entitledParty?: string;
};

/**
 * DelegationCheckBadge component validates delegation evidence from iSHARE authorization registry
 * 
 * Features:
 * - Fetches delegation evidence
 * - Validates against policy requirements
 * - Shows 5 validation checks
 * - Badge or detailed view
 */
export function DelegationCheckBadge({ request, requirements, variant = "badge", authorizationRegistry, entitledParty }: Props) {
  // Debug logging
  console.log("[DelegationCheckBadge] Props:", {
    request,
    requirements,
    variant,
    authorizationRegistry,
    entitledParty,
  });
  console.log("[DelegationCheckBadge] Entitled Party values:", {
    entitledParty,
    requestPolicyIssuer: request?.policyIssuer,
    requirementsExpectedAuthRegistry: requirements?.expectedAuthorizationRegistry,
  });
  
  const [showDetails, setShowDetails] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  
  const { data, isLoading, isError, error } = useDelegationEvidence(request);

  const validation = data ? validateDelegation(data, requirements) : null;

  const handleRequestDelegation = async () => {
    if (!request) return;
    
    if (!requirements.requiredLicence) {
      setCreateError("Licence is required to create delegation policy but is not available from the offer constraints.");
      showToast("Licence is required to create delegation policy", "error");
      return;
    }
    
    setIsCreating(true);
    setCreateError(null);
    
    try {
      await createDelegationPolicy({
        policyIssuer: request.policyIssuer,
        accessSubject: request.accessSubject || requirements.expectedParticipant,
        resourceType: request.resourceType,
        resourceIdentifier: request.resourceIdentifier,
        actions: requirements.requiredActions || ["odrl:use"],
        licences: [requirements.requiredLicence],
      });
      
      // Invalidate and refetch delegation evidence
      await queryClient.invalidateQueries({ queryKey: ["delegation", request] });
      
      // Show success notification
      showToast("Delegation policy created successfully! The delegation evidence has been refreshed.", "success");
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to create delegation policy";
      setCreateError(errorMessage);
      showToast(`Failed to create delegation policy: ${errorMessage}`, "error");
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-white/10 dark:bg-white/5">
        <div className="size-2 animate-pulse rounded-full bg-slate-400" />
        <span className="text-xs text-slate-600 dark:text-slate-400">
          Checking delegation...
        </span>
      </div>
    );
  }

  if (isError || !data) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const is404 = errorMessage.includes('404') || errorMessage.includes('not found');
    
    if (variant === "detailed") {
      return (
        <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
          <div className="flex items-center gap-2">
            <span className="size-3 rounded-full bg-red-500" />
            <span className="text-sm font-semibold text-red-900 dark:text-red-100">
              {is404 ? 'No Delegation Evidence Found' : 'Delegation Check Failed'}
            </span>
          </div>
          <p className="text-xs text-red-800 dark:text-red-200">
            {is404 
              ? 'The Authorization Registry does not have delegation evidence for this resource. The entitled party may need to create a delegation in the AR before transfer can proceed.'
              : 'Failed to retrieve or validate delegation evidence from the Authorization Registry.'}
          </p>
          
          {is404 && (
            <div className="space-y-2">
              {createError && (
                <div className="rounded-lg border border-red-400 bg-red-50 p-2 text-xs text-red-800 dark:border-red-600 dark:bg-red-900/50 dark:text-red-200">
                  {createError}
                </div>
              )}
              <button
                type="button"
                onClick={handleRequestDelegation}
                disabled={isCreating}
                className="w-full rounded-lg border border-red-300 bg-red-100 px-4 py-2.5 text-sm font-medium text-red-900 transition hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-600/50 dark:bg-red-900/30 dark:text-red-100 dark:hover:bg-red-900/50"
              >
                {isCreating ? "Creating..." : "Request Delegation Evidence"}
              </button>
            </div>
          )}
        </div>
      );
    }
    
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 dark:border-red-500/30 dark:bg-red-500/10">
        <span className="size-2 rounded-full bg-red-500" />
        <span className="text-xs text-red-800 dark:text-red-300">
          {is404 ? 'No delegation evidence' : 'Delegation check failed'}
        </span>
      </div>
    );
  }

  if (!validation) {
    return null;
  }

  if (variant === "badge") {
    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setShowDetails(!showDetails)}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 transition hover:opacity-80 ${
            validation.isValid
              ? "border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10"
              : "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10"
          }`}
        >
          <span
            className={`size-2 rounded-full ${
              validation.isValid ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          <span
            className={`text-xs font-medium ${
              validation.isValid
                ? "text-emerald-800 dark:text-emerald-300"
                : "text-amber-800 dark:text-amber-300"
            }`}
          >
            {validation.isValid ? "Delegation valid" : "Delegation issues"}
          </span>
          <span
            className={`text-xs ${
              validation.isValid
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-amber-600 dark:text-amber-400"
            }`}
          >
            {showDetails ? "▼" : "▶"}
          </span>
        </button>
        
        {showDetails && (
          <div
            className={`space-y-3 rounded-xl border p-4 ${
              validation.isValid
                ? "border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10"
                : "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10"
            }`}
          >
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Validation Checks
              </div>
              <div className="space-y-1.5">
                <CheckItem
                  label="Policy Issuer"
                  passed={validation.checks.licenceMatch}
                  description="Delegation created by expected party"
                />
                <CheckItem
                  label="Access Subject"
                  passed={validation.checks.registryMatch}
                  description="Delegation granted to correct participant"
                />
                <CheckItem
                  label="Resource Access"
                  passed={validation.checks.resourceMatch}
                  description="Resource is permitted (not denied)"
                />
                <CheckItem
                  label="Actions"
                  passed={validation.checks.actionMatch}
                  description="Required actions are allowed"
                />
                <CheckItem
                  label="Validity Period"
                  passed={validation.checks.validityPeriod}
                  description="Delegation is currently valid"
                />
              </div>
            </div>

            {validation.errors.length > 0 && (
              <div className="space-y-3 border-t border-amber-300 pt-3 dark:border-amber-600/30">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-amber-900 dark:text-amber-100">
                    Issues Found
                  </div>
                  <ul className="space-y-1 text-xs text-amber-800 dark:text-amber-200">
                    {validation.errors.map((error, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-0.5">•</span>
                        <span className="flex-1">{error}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                
                {createError && (
                  <div className="rounded-lg border border-amber-400 bg-amber-50 p-2 text-xs text-amber-800 dark:border-amber-600 dark:bg-amber-900/50 dark:text-amber-200">
                    {createError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleRequestDelegation}
                  disabled={isCreating}
                  className="w-full rounded-lg border border-amber-300 bg-amber-100 px-4 py-2.5 text-sm font-medium text-amber-900 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-600/50 dark:bg-amber-900/30 dark:text-amber-100 dark:hover:bg-amber-900/50"
                >
                  {isCreating ? "Creating..." : "Request Delegation Evidence"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Check if access was denied (no checks were performed)
  const isAccessDenied = !validation.isValid && 
    validation.errors.some(error => error.includes('Access denied')) &&
    Object.values(validation.checks).every(check => check === false);

  // If access is denied, show simplified error message
  if (isAccessDenied) {
    return (
      <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
        <div className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-red-500" />
          <span className="text-sm font-semibold text-red-900 dark:text-red-100">
            No Valid Delegation Evidence Found
          </span>
        </div>
        <p className="text-xs text-red-800 dark:text-red-200">
          The Authorization Registry has denied access to this resource. The entitled party has not granted you permission to access this data.
        </p>
        
        <div className="text-xs text-red-800 dark:text-red-200">
          <span className="font-medium">Entitled Party:</span>{" "}
          <span className="font-mono">{entitledParty}</span>
        </div>
        
        {createError && (
          <div className="rounded-lg border border-red-400 bg-red-50 p-2 text-xs text-red-800 dark:border-red-600 dark:bg-red-900/50 dark:text-red-200">
            {createError}
          </div>
        )}
        <button
          type="button"
          onClick={handleRequestDelegation}
          disabled={isCreating}
          className="w-full rounded-lg border border-red-300 bg-red-100 px-4 py-2.5 text-sm font-medium text-red-900 transition hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-600/50 dark:bg-red-900/30 dark:text-red-100 dark:hover:bg-red-900/50"
        >
          {isCreating ? "Creating..." : "Request Delegation Evidence"}
        </button>
      </div>
    );
  }

  // Detailed variant (for other validation failures)
  return (
    <div
      className={`space-y-3 rounded-xl border p-4 ${
        validation.isValid
          ? "border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10"
          : "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10"
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`size-3 rounded-full ${
            validation.isValid ? "bg-emerald-500" : "bg-amber-500"
          }`}
        />
        <span
          className={`text-sm font-semibold ${
            validation.isValid
              ? "text-emerald-900 dark:text-emerald-100"
              : "text-amber-900 dark:text-amber-100"
          }`}
        >
          {validation.isValid ? "Delegation Evidence Valid" : "Delegation Evidence Issues"}
        </span>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
          Validation Checks
        </div>
        <div className="space-y-1.5">
          <CheckItem
            label="Policy Issuer"
            passed={validation.checks.licenceMatch}
            description="Delegation created by expected party"
          />
          <CheckItem
            label="Access Subject"
            passed={validation.checks.registryMatch}
            description="Delegation granted to correct participant"
          />
          <CheckItem
            label="Resource Access"
            passed={validation.checks.resourceMatch}
            description="Resource is permitted (not denied)"
          />
          <CheckItem
            label="Actions"
            passed={validation.checks.actionMatch}
            description="Required actions are allowed"
          />
          <CheckItem
            label="Validity Period"
            passed={validation.checks.validityPeriod}
            description="Delegation is currently valid"
          />
        </div>
      </div>

      {validation.errors.length > 0 && (
        <div className="space-y-3 border-t border-amber-300 pt-3 dark:border-amber-600/30">
          <div className="space-y-2">
            <div className="text-xs font-medium text-amber-900 dark:text-amber-100">
              Issues Found
            </div>
            <ul className="space-y-1 text-xs text-amber-800 dark:text-amber-200">
              {validation.errors.map((error, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-0.5">•</span>
                  <span className="flex-1">{error}</span>
                </li>
              ))}
            </ul>
          </div>
          
          {createError && (
            <div className="rounded-lg border border-amber-400 bg-amber-50 p-2 text-xs text-amber-800 dark:border-amber-600 dark:bg-amber-900/50 dark:text-amber-200">
              {createError}
            </div>
          )}
          <button
            type="button"
            onClick={handleRequestDelegation}
            disabled={isCreating}
            className="w-full rounded-lg border border-amber-300 bg-amber-100 px-4 py-2.5 text-sm font-medium text-amber-900 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-600/50 dark:bg-amber-900/30 dark:text-amber-100 dark:hover:bg-amber-900/50"
          >
            {isCreating ? "Creating..." : "Request Delegation Evidence"}
          </button>
        </div>
      )}

      {validation.isValid && (
        <div className="border-t border-emerald-300 pt-3 dark:border-emerald-600/30">
          <div className="flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200">
            <span>✓</span>
            <span>All validation checks passed. Transfer can proceed.</span>
          </div>
        </div>
      )}

      {authorizationRegistry && (
        <div className={`border-t pt-3 text-xs ${
          validation.isValid 
            ? "border-emerald-300 text-emerald-800 dark:border-emerald-600/30 dark:text-emerald-200"
            : "border-amber-300 text-amber-800 dark:border-amber-600/30 dark:text-amber-200"
        }`}>
          <span className="font-medium">Authorization Registry:</span>{" "}
          <span className="font-mono">{authorizationRegistry}</span>
        </div>
      )}
    </div>
  );
}

function CheckItem({ label, passed, description }: { label: string; passed: boolean; description: string }) {
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${
        passed
          ? "border-emerald-200 bg-emerald-100 dark:border-emerald-600/30 dark:bg-emerald-900/30"
          : "border-red-200 bg-red-100 dark:border-red-600/30 dark:bg-red-900/30"
      }`}
    >
      <span
        className={`mt-0.5 text-sm ${
          passed
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-red-600 dark:text-red-400"
        }`}
      >
        {passed ? "✓" : "✗"}
      </span>
      <div className="flex-1 space-y-0.5">
        <div
          className={`text-xs font-medium ${
            passed
              ? "text-emerald-900 dark:text-emerald-100"
              : "text-red-900 dark:text-red-100"
          }`}
        >
          {label}
        </div>
        <div
          className={`text-xs ${
            passed
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-red-700 dark:text-red-300"
          }`}
        >
          {description}
        </div>
      </div>
    </div>
  );
}

