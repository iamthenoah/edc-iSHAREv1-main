"use client";

import { TransferStateBadge } from "@/components/transfer-state-badge";
import { DelegationEvidenceCard } from "@/components/delegation-evidence-card";
import type { Transfer } from "@/hooks/use-transfer";
import type { DelegationRequest, PolicyRequirements } from "@/lib/ishare-delegation-api";
import { shortenIdentifier } from "@/lib/text";

type TransferCardProps = {
  transfer: Transfer;
};

export function TransferCard({ transfer }: TransferCardProps) {
  const createdDate = transfer.createdAt
    ? new Date(transfer.createdAt).toLocaleString()
    : "Unknown";

  // For now, we'll show a placeholder for delegation evidence
  // In a real implementation, we would need to:
  // 1. Fetch the contract agreement using transfer.contractId
  // 2. Extract policy requirements from the contract
  // 3. Determine if delegation is required
  // 4. Build the DelegationRequest and PolicyRequirements

  // Placeholder: Check if this looks like it might need delegation
  // (In reality, we'd parse the contract policy)
  const needsDelegation = false; // TODO: Implement policy extraction

  const delegationRequest: DelegationRequest | null = needsDelegation
    ? {
        policyIssuer: "EU.EORI.NL000000001", // TODO: Extract from policy
        accessSubject: transfer.counterPartyId || "",
        resourceType: "DiagnosticReport", // TODO: Extract from policy
        resourceIdentifier: "report-12345", // TODO: Extract from policy
      }
    : null;

  const policyRequirements: PolicyRequirements | undefined = needsDelegation
    ? {
        expectedAuthorizationRegistry: "EU.EORI.NL000000001",
        expectedParticipant: transfer.counterPartyId || "",
        requiredResourceType: "DiagnosticReport",
        requiredResourceIdentifier: "report-12345",
        requiredActions: ["READ"],
      }
    : undefined;

  return (
    <article className="flex flex-col gap-6 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50 dark:border-white/5 dark:bg-white/5 dark:shadow-black/30">
      <header className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h3 className="font-mono text-lg font-semibold text-slate-900 dark:text-white">
              {shortenIdentifier(transfer.id)}
            </h3>
            <TransferStateBadge state={transfer.state} />
          </div>
          {transfer.type && (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Type: {transfer.type}
            </p>
          )}
          {transfer.createdAt && (
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              Started: {createdDate}
            </p>
          )}
        </div>
      </header>

      {transfer.errorDetail && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 dark:border-red-500/40 dark:bg-red-500/10">
          <p className="text-sm font-semibold text-red-800 dark:text-red-200">
            Error
          </p>
          <p className="mt-1 overflow-hidden break-words text-xs text-red-700 dark:text-red-300">
            {transfer.errorDetail}
          </p>
        </div>
      )}

      {transfer.contractId && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5">
          <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Contract Agreement ID
          </h4>
          <p className="mt-1 font-mono text-sm text-slate-900 dark:text-white">
            {shortenIdentifier(transfer.contractId)}
          </p>
        </div>
      )}

      {needsDelegation && delegationRequest && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-slate-900 dark:text-white">
            Delegation Evidence
          </h4>
          <DelegationEvidenceCard
            request={delegationRequest}
            requirements={policyRequirements}
          />
        </div>
      )}
    </article>
  );
}

