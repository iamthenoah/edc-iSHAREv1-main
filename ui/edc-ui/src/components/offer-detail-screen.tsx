"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { useCatalog } from "@/hooks/use-catalog";
import { useCreateNegotiation, useNegotiationStatus } from "@/hooks/use-negotiation";
import { useStartTransfer, useTransferStatus } from "@/hooks/use-transfer";
import { useEdrDataAddress } from "@/hooks/use-edr";
import { normalizeNegotiationError, shortenIdentifier } from "@/lib/text";
import { FieldLabel } from "@/components/offer-detail/FieldLabel";
import { PolicyCard } from "@/components/offer-detail/PolicyCard";
import { ActionCard } from "@/components/offer-detail/ActionCard";
import { StatusPanel } from "@/components/offer-detail/StatusPanel";
import { ParticipantBadge } from "@/components/participant-badge";
import { DelegationCheckBadge } from "@/components/delegation-check-badge";
import { RawDataViewer } from "@/components/raw-data-viewer";
import { useDelegationEvidence, validateDelegation, createDelegationPolicy } from "@/lib/ishare-delegation-api";
import {
  extractDelegationConstraints,
  buildDelegationRequest,
  buildPolicyRequirements,
  extractProviderParticipantId,
  extractIshareProperties,
} from "@/lib/constraint-helpers";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/toast";

type Props = {
  datasetId: string;
};

/**
 * Extract all custom properties from the dataset, excluding standard EDC/DCAT properties
 */
function extractCustomProperties(dataset: any): Record<string, any> {
  const standardKeys = new Set([
    "@id", "@type", "@context",
    "odrl:hasPolicy", "dcat:distribution", "dcat:service",
    "name", "description", "id",
    "https://w3id.org/edc/v0.0.1/ns/name",
    "https://w3id.org/edc/v0.0.1/ns/description",
    "https://w3id.org/edc/v0.0.1/ns/id",
    "dct:title", "dct:description",
    "offerType",
    "delegationRequired",
    "requiredAgreement",
    "requiredRole",
    "ucVisibility",
  ]);

  const properties: Record<string, any> = {};
  
  // Extract from root level
  for (const [key, value] of Object.entries(dataset)) {
    if (!standardKeys.has(key) && typeof value !== 'object') {
      properties[key] = value;
    }
  }
  
  // Extract from properties object if it exists
  if (dataset.properties && typeof dataset.properties === 'object') {
    for (const [key, value] of Object.entries(dataset.properties)) {
      if (!standardKeys.has(key)) {
        properties[key] = value;
      }
    }
  }
  
  return properties;
}

/**
 * Format property key for display (remove namespace prefixes)
 */
function formatPropertyKey(key: string): string {
  // Remove common namespace prefixes
  return key
    .replace(/^https?:\/\/[^/]+\/[^#]*#/, '')
    .replace(/^[^:]+:/, '')
    .replace(/([A-Z])/g, ' $1')
    .trim()
    .split(/[\s_-]+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function OfferDetailScreen({ datasetId }: Props) {
  const { data, isLoading } = useCatalog();
  const offer = useMemo(() => data?.find((entry) => entry.datasetId === datasetId), [data, datasetId]);

  const [negotiationId, setNegotiationId] = useState<string | undefined>();
  const [transferId, setTransferId] = useState<string | undefined>();
  const [isCreatingPolicy, setIsCreatingPolicy] = useState(false);
  const [policyCreateError, setPolicyCreateError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const negotiationMutation = useCreateNegotiation();
  const negotiationStatus = useNegotiationStatus(negotiationId);

  const transferMutation = useStartTransfer();
  const transferStatus = useTransferStatus(transferId);
  const transferState = transferStatus.data?.state;
  const edr = useEdrDataAddress(transferId, transferState);

  const agreementId = negotiationStatus.data?.agreementId;
  const negotiationState = negotiationStatus.data?.state;

  // Extract delegation info for this offer
  const delegationInfo = offer ? extractDelegationConstraints(offer) : null;
  const providerParticipantId = offer ? extractProviderParticipantId(offer) : undefined;
  
  // Extract iSHARE properties from catalog offer
  const ishareProperties = offer ? extractIshareProperties(offer) : null;
  
  // The consumer is the current participant (PA1) requesting access
  // The entitledParty (PA2) is the party that creates the delegation (policy issuer)
  const consumerParticipantId = "did:web:pa1.test";
  
  // Build delegation request and requirements if applicable
  // Only build if we have both delegation constraints and a valid consumer participant ID
  const delegationRequest = offer && delegationInfo?.hasDelegationConstraints && consumerParticipantId
    ? buildDelegationRequest(offer, consumerParticipantId)
    : null;

  const delegationRequirements = offer && delegationInfo?.hasDelegationConstraints && consumerParticipantId
    ? buildPolicyRequirements(offer, consumerParticipantId, providerParticipantId || "did:web:pa0.test")
    : null;

  // Fetch delegation evidence if request exists
  const { data: delegationEvidence } = useDelegationEvidence(delegationRequest);

  // Validate delegation if we have both evidence and requirements
  const delegationValidation = delegationEvidence && delegationRequirements
    ? validateDelegation(delegationEvidence, delegationRequirements)
    : null;

  const handleRequestDelegationForConfig = async () => {
    if (!offer || !delegationInfo?.hasDelegationConstraints || !ishareProperties) return;
    
    // Validate required properties are present
    if (!ishareProperties.entitledParty || !ishareProperties.resourceType || !ishareProperties.resourceIdentifier || !ishareProperties.licence) {
      const missing = [];
      if (!ishareProperties.entitledParty) missing.push("entitledParty");
      if (!ishareProperties.resourceType) missing.push("resourceType");
      if (!ishareProperties.resourceIdentifier) missing.push("resourceIdentifier");
      if (!ishareProperties.licence) missing.push("licence");
      
      const errorMsg = `Cannot create delegation policy: Unable to determine required properties: ${missing.join(", ")}. The offer may not have sufficient information.`;
      setPolicyCreateError(errorMsg);
      showToast(errorMsg, "error");
      return;
    }
    
    setIsCreatingPolicy(true);
    setPolicyCreateError(null);
    
    try {
      await createDelegationPolicy({
        policyIssuer: consumerParticipantId,
        accessSubject: consumerParticipantId,
        resourceType: ishareProperties.resourceType,
        resourceIdentifier: ishareProperties.resourceIdentifier,
        actions: ["odrl:use"],
        licences: [ishareProperties.licence],
      });
      
      // Invalidate queries to refresh
      if (delegationRequest) {
        await queryClient.invalidateQueries({ queryKey: ["delegation", delegationRequest] });
      }
      
      showToast("Delegation policy created successfully!", "success");
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to create delegation policy";
      setPolicyCreateError(errorMessage);
      showToast(`Failed to create delegation policy: ${errorMessage}`, "error");
    } finally {
      setIsCreatingPolicy(false);
    }
  };

  const primaryPolicy = offer?.policies[0];
  const datasetLabel = offer ? shortenIdentifier(offer.datasetId, 14, 8) : undefined;
  const policyLabel = primaryPolicy ? shortenIdentifier(primaryPolicy.id, 14, 8) : undefined;

  const negotiationActive =
    Boolean(negotiationId) && negotiationState !== "FINALIZED" && negotiationState !== "TERMINATED";

  const negotiationDisabled = negotiationMutation.isPending || negotiationActive;

  const transferActive =
    Boolean(transferId) && transferState !== "COMPLETED" && transferState !== "TERMINATED";

  const transferDisabled = !agreementId || transferMutation.isPending || transferActive;

  const negotiationError = negotiationMutation.error || negotiationStatus.error;
  const transferError = transferMutation.error || transferStatus.error;

  async function downloadWithEdr() {
    if (!transferId) {
      return;
    }
    const resp = await fetch(`/api/edrs/${encodeURIComponent(transferId)}/download`);
    if (!resp.ok) {
      throw new Error(`Download failed (${resp.status})`);
    }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "data.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 pb-20 pt-12">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 text-sm text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
        >
          ← Back to catalog
        </Link>
        <span className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-slate-400">Offer Detail</span>
      </div>

      {isLoading && !offer ? (
        <div className="h-48 animate-pulse rounded-3xl border border-slate-200 bg-slate-100 dark:border-white/5 dark:bg-white/5" />
      ) : null}

      {!isLoading && !offer ? (
        <div className="rounded-3xl border border-yellow-500/30 bg-yellow-500/10 p-8 text-yellow-900 dark:text-slate-100">
          <h1 className="text-2xl font-semibold">Offer not found</h1>
          <p className="mt-2 text-sm text-yellow-800 dark:text-slate-200">
            The requested dataset is not present in the catalog. Return to the catalog page and refresh the offers.
          </p>
        </div>
      ) : null}

      {offer ? (
        <>
          <section className="space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-lg shadow-slate-200/50 dark:border-white/10 dark:bg-white/5 dark:shadow-black/30">
            <header className="flex flex-col gap-3">
              <h1 className="text-3xl font-semibold text-slate-900 dark:text-white">{offer.title}</h1>
              {offer.description ? (
                <p className="text-sm text-slate-600 dark:text-slate-300">{offer.description}</p>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">No description available.</p>
              )}
            </header>

            <dl className="grid gap-4 rounded-2xl bg-slate-50 p-6 text-sm text-slate-600 dark:bg-black/20 dark:text-slate-300 sm:grid-cols-2">
              <div title={offer.datasetId}>
                <dt className="text-slate-500 dark:text-slate-400">
                  <FieldLabel
                    label="Asset ID"
                    info="Unique identifier of the asset being offered."
                  />
                </dt>
                <dd className="mt-1 font-mono text-xs text-slate-900 break-all dark:text-slate-100 sm:break-normal">
                  {datasetLabel ?? offer.datasetId}
                </dd>
              </div>
              {primaryPolicy ? (
                <div title={primaryPolicy.id}>
                  <dt className="text-slate-500 dark:text-slate-400">
                    <FieldLabel
                      label="Policy ID"
                      info="Unique identifier of the policy used during negotiation."
                    />
                  </dt>
                  <dd className="mt-1 font-mono text-xs text-slate-900 break-all dark:text-slate-100 sm:break-normal">
                    {policyLabel ?? primaryPolicy.id}
                  </dd>
                </div>
              ) : null}
              <div className="sm:col-span-2">
                <dt className="text-slate-500 dark:text-slate-400">
                  <FieldLabel
                    label="Provider"
                    info="Participant that provides the asset and enforces this policy."
                  />
                </dt>
                <dd className="mt-2">
                  <ParticipantBadge
                    participantId="did:web:pa0.test"
                    variant="detailed"
                    showRoles={true}
                  />
                </dd>
              </div>
            </dl>
          </section>

          {/* Asset Properties Section */}
          {(() => {
            const customProps = extractCustomProperties(offer.rawDataset);
            const hasProperties = Object.keys(customProps).length > 0;
            
            return hasProperties ? (
              <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-white/5">
                <header>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Asset Properties</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Custom properties and metadata associated with this dataset.
                  </p>
                </header>
                <dl className="grid gap-4 rounded-2xl bg-slate-50 p-6 text-sm dark:bg-black/20 sm:grid-cols-2">
                  {Object.entries(customProps).map(([key, value]) => (
                    <div key={key}>
                      <dt className="text-slate-500 dark:text-slate-400">
                        <FieldLabel
                          label={formatPropertyKey(key)}
                          info={`Custom property: ${key}`}
                        />
                      </dt>
                      <dd className="mt-1 font-mono text-xs text-slate-900 break-all dark:text-slate-100">
                        {String(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null;
          })()}

          {/* Policy Details Section */}
          {primaryPolicy && (
            <section className="space-y-4">
              <header>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Policy Details</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Review the policy constraints that must be satisfied to access this data.
                </p>
              </header>
              <PolicyCard policy={primaryPolicy} assetId={offer.datasetId} />
            </section>
          )}

          <section className="space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-white/5">
            <header className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500 dark:text-slate-400">Workflow</p>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Negotiate &amp; transfer</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Start by negotiating a contract agreement. Once finalized, you can initiate a data transfer using the
                same agreement identifier.
              </p>
            </header>

            <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
              <div className="min-w-0 space-y-6">
                <ActionCard
                  title="1. Negotiate contract agreement"
                  description="Request a contract for this offer. The provider evaluates membership or delegation constraints before finalizing the agreement."
                  buttonLabel={ 
                    negotiationState === 'FINALIZED' ? 'Contract Agreement Finalized'  :  negotiationId ? "Negotiation in progress" : "Negotiate Contract Agreement"}
                  onAction={() => {
                    if (!offer || negotiationDisabled) {
                      return;
                    }

                    // EDC requires sending the concrete offer policy to initiate negotiation.
                    // For single-policy offers we default to the first policy from the catalog entry.
                    const policyToNegotiate = offer.policies[0];

                    if (!policyToNegotiate) {
                      return;
                    }

                    negotiationMutation.mutate(
                      {
                        datasetId: offer.datasetId,
                        policy: {
                          id: policyToNegotiate.id,
                          assigner: policyToNegotiate.assigner,
                          target: policyToNegotiate.target,
                          raw: policyToNegotiate.raw,
                        },
                      },
                      {
                        onSuccess: (result) => {
                          setNegotiationId(result.id);
                        },
                      },
                    );
                  }}
                  disabled={negotiationDisabled || !offer || negotiationState === 'FINALIZED'}
                  loading={negotiationMutation.isPending}
                  status={negotiationState}
                  successMessage={agreementId ? `Agreement ID: ${agreementId}` : undefined}
                  errorMessage={normalizeNegotiationError(
                    negotiationError instanceof Error
                      ? negotiationError.message
                      : negotiationStatus.data?.errorDetail,
                    negotiationState,
                    agreementId,
                  )}
                />

                {/* Delegation Check Section - Always show if offer has delegation constraints */}
                {delegationInfo?.hasDelegationConstraints && (
                  negotiationState === 'FINALIZED' ? (
                  !delegationRequest || !delegationRequirements ? (
                    <div className="min-w-0 space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-500/30 dark:bg-amber-500/10">
                      <div className="space-y-3">
                        <div>
                          <h3 className="text-base font-semibold text-amber-900 dark:text-amber-100">
                            2. Delegation Evidence Check
                          </h3>
                          <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
                            This offer requires delegation evidence validation, but required asset properties are missing.
                          </p>
                        </div>

                        <div className="space-y-2">
                          <div className="text-xs font-medium text-amber-900 dark:text-amber-100">
                            Required Asset Properties
                          </div>
                          <div className="space-y-1.5">
                            <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${
                              ishareProperties?.entitledParty
                                ? "border-emerald-200 bg-emerald-100 dark:border-emerald-600/30 dark:bg-emerald-900/30"
                                : "border-amber-200 bg-amber-100 dark:border-amber-600/30 dark:bg-amber-900/30"
                            }`}>
                              <span className={`mt-0.5 text-sm ${
                                ishareProperties?.entitledParty
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-amber-600 dark:text-amber-400"
                              }`}>
                                {ishareProperties?.entitledParty ? "✓" : "⚠"}
                              </span>
                              <div className="flex-1 space-y-0.5">
                                <div className={`text-xs font-medium ${
                                  ishareProperties?.entitledParty
                                    ? "text-emerald-900 dark:text-emerald-100"
                                    : "text-amber-900 dark:text-amber-100"
                                }`}>
                                  Entitled Party
                                </div>
                                <div className={`text-xs ${
                                  ishareProperties?.entitledParty
                                    ? "text-emerald-700 dark:text-emerald-300"
                                    : "text-amber-700 dark:text-amber-300"
                                }`}>
                                  {ishareProperties?.entitledParty 
                                    ? `Inferred: ${ishareProperties.entitledParty}`
                                    : "Unable to determine from policy"}
                                </div>
                              </div>
                            </div>

                            <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${
                              ishareProperties?.resourceType
                                ? "border-emerald-200 bg-emerald-100 dark:border-emerald-600/30 dark:bg-emerald-900/30"
                                : "border-amber-200 bg-amber-100 dark:border-amber-600/30 dark:bg-amber-900/30"
                            }`}>
                              <span className={`mt-0.5 text-sm ${
                                ishareProperties?.resourceType
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-amber-600 dark:text-amber-400"
                              }`}>
                                {ishareProperties?.resourceType ? "✓" : "⚠"}
                              </span>
                              <div className="flex-1 space-y-0.5">
                                <div className={`text-xs font-medium ${
                                  ishareProperties?.resourceType
                                    ? "text-emerald-900 dark:text-emerald-100"
                                    : "text-amber-900 dark:text-amber-100"
                                }`}>
                                  Resource Type
                                </div>
                                <div className={`text-xs ${
                                  ishareProperties?.resourceType
                                    ? "text-emerald-700 dark:text-emerald-300"
                                    : "text-amber-700 dark:text-amber-300"
                                }`}>
                                  {ishareProperties?.resourceType 
                                    ? `Inferred: ${ishareProperties.resourceType}`
                                    : "Unable to infer from asset ID"}
                                </div>
                              </div>
                            </div>

                            <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${
                              ishareProperties?.resourceIdentifier
                                ? "border-emerald-200 bg-emerald-100 dark:border-emerald-600/30 dark:bg-emerald-900/30"
                                : "border-amber-200 bg-amber-100 dark:border-amber-600/30 dark:bg-amber-900/30"
                            }`}>
                              <span className={`mt-0.5 text-sm ${
                                ishareProperties?.resourceIdentifier
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-amber-600 dark:text-amber-400"
                              }`}>
                                {ishareProperties?.resourceIdentifier ? "✓" : "⚠"}
                              </span>
                              <div className="flex-1 space-y-0.5">
                                <div className={`text-xs font-medium ${
                                  ishareProperties?.resourceIdentifier
                                    ? "text-emerald-900 dark:text-emerald-100"
                                    : "text-amber-900 dark:text-amber-100"
                                }`}>
                                  Resource Identifier
                                </div>
                                <div className={`text-xs ${
                                  ishareProperties?.resourceIdentifier
                                    ? "text-emerald-700 dark:text-emerald-300"
                                    : "text-amber-700 dark:text-amber-300"
                                }`}>
                                  {ishareProperties?.resourceIdentifier 
                                    ? `Using: ${ishareProperties.resourceIdentifier}`
                                    : "Unable to determine identifier"}
                                </div>
                              </div>
                            </div>

                            <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${
                              ishareProperties?.licence
                                ? "border-emerald-200 bg-emerald-100 dark:border-emerald-600/30 dark:bg-emerald-900/30"
                                : "border-amber-200 bg-amber-100 dark:border-amber-600/30 dark:bg-amber-900/30"
                            }`}>
                              <span className={`mt-0.5 text-sm ${
                                ishareProperties?.licence
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-amber-600 dark:text-amber-400"
                              }`}>
                                {ishareProperties?.licence ? "✓" : "⚠"}
                              </span>
                              <div className="flex-1 space-y-0.5">
                                <div className={`text-xs font-medium ${
                                  ishareProperties?.licence
                                    ? "text-emerald-900 dark:text-emerald-100"
                                    : "text-amber-900 dark:text-amber-100"
                                }`}>
                                  Licence
                                </div>
                                <div className={`text-xs ${
                                  ishareProperties?.licence
                                    ? "text-emerald-700 dark:text-emerald-300"
                                    : "text-amber-700 dark:text-amber-300"
                                }`}>
                                  {ishareProperties?.licence 
                                    ? `From constraint: ${ishareProperties.licence}`
                                    : "Unable to extract from resource_access constraint"}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {policyCreateError && (
                          <div className="rounded-lg border border-red-400 bg-red-50 p-3 text-sm text-red-800 dark:border-red-600 dark:bg-red-900/50 dark:text-red-200">
                            {policyCreateError}
                          </div>
                        )}
                        
                        <button
                          type="button"
                          onClick={handleRequestDelegationForConfig}
                          disabled={isCreatingPolicy}
                          className="w-full rounded-lg border border-amber-300 bg-amber-100 px-4 py-2.5 text-sm font-medium text-amber-900 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-600/50 dark:bg-amber-900/30 dark:text-amber-100 dark:hover:bg-amber-900/50"
                        >
                          {isCreatingPolicy ? "Creating..." : "Request Delegation Evidence"}
                        </button>
                      </div>
                    </div>
                  ) : (
                  <div className="w-full min-w-0 space-y-3 rounded-2xl border border-sky-200 bg-sky-50 p-6 dark:border-sky-500/30 dark:bg-sky-500/10">
                    <div className="space-y-3">
                      <div>
                        <h3 className="text-base font-semibold text-sky-900 dark:text-sky-100">
                          2. Delegation Evidence Check
                        </h3>
                        <p className="mt-1 text-sm text-sky-700 dark:text-sky-300">
                          This offer requires delegation evidence validation before transfer. 
                          The authorization registry will verify your access rights.
                        </p>
                      </div>
                      
                      <DelegationCheckBadge
                        request={delegationRequest}
                        requirements={delegationRequirements}
                        variant="detailed"
                        entitledParty={ishareProperties?.entitledParty || undefined}
                      />

                      {/* Show raw delegation evidence when valid */}
                      {delegationValidation?.isValid && delegationEvidence && (
                        <div className="border-t border-sky-300 pt-4 dark:border-sky-600/30">
                          <RawDataViewer
                            data={delegationEvidence}
                            title="Raw Delegation Evidence"
                            defaultExpanded={false}
                            compact={true}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  )
                  ) : (
                    // Show placeholder before negotiation is finalized
                    <div className="w-full min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-white/10 dark:bg-white/5">
                      <div className="space-y-2">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                          2. Delegation Evidence Check
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          After negotiation is complete, delegation evidence will be validated before transfer can proceed.
                        </p>
                      </div>
                    </div>
                  )
                )}

                <ActionCard
                  title={`${delegationInfo?.hasDelegationConstraints ? '3' : '2'}. Start data transfer`}
                  description={
                    <>
                      Once an agreement exists, you can pull the data from the provider using the HttpProxy dataplane.
                      {delegationInfo?.hasDelegationConstraints && (
                        <span className="mt-2 block text-xs text-sky-700 dark:text-sky-300">
                          ⚠️ Delegation evidence will be validated during transfer
                        </span>
                      )}
                    </>
                  }
                  buttonLabel={transferId ? "Transfer in progress" : "Start Transfer"}
                  onAction={() => {
                    if (!agreementId || transferDisabled) {
                      return;
                    }

                    transferMutation.mutate(
                      { agreementId },
                      {
                        onSuccess: (result) => {
                          setTransferId(result.id);
                        },
                      },
                    );
                  }}
                  disabled={transferDisabled}
                  status={transferState}
                  successMessage={
                    transferStatus.data && !transferStatus.isFetching
                      ? `Transfer status: ${transferStatus.data.state}`
                      : undefined
                  }
                  errorMessage={transferError instanceof Error ? transferError.message : transferStatus.data?.errorDetail}
                />
              </div>

              <div className="min-w-0">
                <StatusPanel
                  negotiationId={negotiationId}
                  negotiationState={negotiationState}
                  negotiationError={normalizeNegotiationError(
                    negotiationError instanceof Error ? negotiationError.message : negotiationStatus.data?.errorDetail,
                    negotiationState,
                    agreementId,
                  )}
                  agreementId={agreementId}
                  transferId={transferId}
                  transferState={transferState}
                  transferError={transferError instanceof Error ? transferError.message : transferStatus.data?.errorDetail}
                  edrEndpoint={edr.data?.endpoint}
                  edrAuthPreview={edr.data?.authorization ? `${edr.data.authorization.slice(0, 20)}…` : undefined}
                  onDownload={edr.data?.endpoint && transferState !== 'TERMINATED' ? downloadWithEdr : undefined}
                />
              </div>
            </div>
          </section>

          {/* Raw Data Section */}
          <section className="space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-white/5">
            <header>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Raw Data</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Complete JSON responses from the EDC Management API for debugging and transparency.
              </p>
            </header>

            {/* Raw Dataset */}
            <RawDataViewer
              data={offer.rawDataset}
              title="Raw Dataset"
              defaultExpanded={false}
            />
          </section>
        </>
      ) : null}
    </div>
  );
}