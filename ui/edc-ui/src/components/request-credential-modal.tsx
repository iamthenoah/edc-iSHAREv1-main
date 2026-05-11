"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useAvailableCredentialTypes, useRequestCredential } from "@/lib/credentials-api";
import type { CredentialType, AvailableCredentialType } from "@/types/credentials";

// Credential definitions mapping (should match credentials-api.ts)
const CREDENTIAL_DEFINITIONS: Record<
  CredentialType,
  { id: string; format: string }
> = {
  IshareFrameworkComplianceCredential: {
    id: "ishare-framework-compliance-def",
    format: "VC1_0_JWT",
  },
  DataspaceMembershipCredential: {
    id: "dataspace-membership-def",
    format: "VC1_0_JWT",
  },
  VerifiableCredential: {
    id: "generic-credential-def",
    format: "VC1_0_JWT",
  },
};

type Props = {
  participantId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

/**
 * RequestCredentialModal - Modal for requesting new verifiable credentials
 *
 * Features:
 * - Select issuer first (supports multiple issuers)
 * - Lists available credential types from selected issuer
 * - Shows all credential details (issuer, type, format, definition ID, validity, requirements)
 * - Indicates already-held credentials
 * - Submits credential request via OID4VCI flow
 */
export function RequestCredentialModal({
  participantId,
  isOpen,
  onClose,
  onSuccess,
}: Props) {
  const [selectedIssuerId, setSelectedIssuerId] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<CredentialType | null>(null);
  const [requestStatus, setRequestStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message?: string;
  }>({ type: "idle" });

  const { data: allAvailableTypes, isLoading: isLoadingTypes } =
    useAvailableCredentialTypes(participantId);
  const requestCredentialMutation = useRequestCredential();

  // Filter out membership credentials - only show compliance credentials
  const availableTypes = allAvailableTypes?.filter(
    (credType) => credType.type !== "DataspaceMembershipCredential"
  );

  // Group credential types by issuer
  const issuersMap = useMemo(() => {
    if (!availableTypes) return new Map();
    const map = new Map<string, { issuer: { id: string; name: string }; types: AvailableCredentialType[] }>();
    availableTypes.forEach((credType) => {
      const issuerId = credType.issuer.id;
      if (!map.has(issuerId)) {
        map.set(issuerId, {
          issuer: credType.issuer,
          types: [],
        });
      }
      map.get(issuerId)!.types.push(credType);
    });
    return map;
  }, [availableTypes]);

  const issuers = useMemo(() => Array.from(issuersMap.values()), [issuersMap]);

  // Get credential types for selected issuer
  const issuerCredentialTypes = useMemo(() => {
    if (!selectedIssuerId) return [];
    return issuersMap.get(selectedIssuerId)?.types || [];
  }, [selectedIssuerId, issuersMap]);

  // Get selected credential type details
  const selectedCredentialType = useMemo(() => {
    if (!selectedType) return null;
    return issuerCredentialTypes.find((t: AvailableCredentialType) => t.type === selectedType) || null;
  }, [selectedType, issuerCredentialTypes]);

  // Handle escape key
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
      return () => {
        document.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = "unset";
      };
    }
  }, [isOpen, handleKeyDown]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedIssuerId(null);
      setSelectedType(null);
      setRequestStatus({ type: "idle" });
    }
  }, [isOpen]);

  // Auto-select first issuer if only one exists
  useEffect(() => {
    if (issuers.length === 1 && !selectedIssuerId) {
      setSelectedIssuerId(issuers[0].issuer.id);
    }
  }, [issuers, selectedIssuerId]);

  if (!isOpen) {
    return null;
  }

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleRequestCredential = async () => {
    if (!selectedType) return;

    setRequestStatus({ type: "loading" });

    try {
      const result = await requestCredentialMutation.mutateAsync({
        participantId,
        credentialType: selectedType,
      });

      if (result.success) {
        setRequestStatus({ type: "success", message: result.message });
        setTimeout(() => {
          onSuccess?.();
          onClose();
        }, 2000);
      } else {
        setRequestStatus({ type: "error", message: result.message });
      }
    } catch (error) {
      setRequestStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Failed to request credential",
      });
    }
  };

  const getCredentialTypeIcon = (type: CredentialType): string => {
    switch (type) {
      case "IshareFrameworkComplianceCredential":
        return "🎫";
      case "DataspaceMembershipCredential":
        return "🏛️";
      default:
        return "📜";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-900">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-white/10 dark:bg-slate-900">
          <h2
            id="modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-white"
          >
            Request Verifiable Credential
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10"
            aria-label="Close modal"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="space-y-6 p-6">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {selectedIssuerId
              ? selectedType
                ? "Review the credential details below and submit your request."
                : "Select the type of credential you want to request from the selected issuer."
              : "First, select an issuer to see available credential types."}
          </p>

          {/* Success State */}
          {requestStatus.type === "success" && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-900/20">
              <div className="flex items-start gap-3">
                <span className="text-2xl">✅</span>
                <div>
                  <h3 className="font-medium text-emerald-800 dark:text-emerald-200">
                    Request Submitted
                  </h3>
                  <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-300">
                    {requestStatus.message}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Error State */}
          {requestStatus.type === "error" && (
            <div className="rounded-xl border border-red-500/30 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-900/20">
              <div className="flex items-start gap-3">
                <span className="text-2xl">❌</span>
                <div>
                  <h3 className="font-medium text-red-800 dark:text-red-200">
                    Request Failed
                  </h3>
                  <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                    {requestStatus.message}
                  </p>
                </div>
              </div>
            </div>
          )}

          {requestStatus.type !== "success" && (
            <>
              {/* Step 1: Issuer Selection */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                  Step 1: Select Issuer
                </h4>

                {isLoadingTypes ? (
                  <div className="animate-pulse rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
                    <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
                  </div>
                ) : issuers.length > 0 ? (
                  <select
                    value={selectedIssuerId || ""}
                    onChange={(e) => {
                      setSelectedIssuerId(e.target.value || null);
                      setSelectedType(null); // Reset credential type when issuer changes
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 transition hover:border-slate-300 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-slate-800 dark:text-white dark:hover:border-white/20 dark:focus:border-emerald-500"
                  >
                    <option value="">-- Select an issuer --</option>
                    {issuers.map((issuerData) => (
                      <option key={issuerData.issuer.id} value={issuerData.issuer.id}>
                        {issuerData.issuer.name} ({issuerData.issuer.id})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-white/10 dark:bg-white/5">
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      No issuers available.
                    </p>
                  </div>
                )}
              </div>

              {/* Step 2: Credential Type Selection (only if issuer selected) */}
              {selectedIssuerId && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                    Step 2: Select Credential Type
                  </h4>

                  {issuerCredentialTypes.length > 0 ? (
                    <div className="space-y-3">
                      {issuerCredentialTypes.map((credType: AvailableCredentialType) => (
                        <CredentialTypeCard
                          key={credType.type}
                          credentialType={credType}
                          icon={getCredentialTypeIcon(credType.type)}
                          isSelected={selectedType === credType.type}
                          onSelect={() =>
                            !credType.alreadyHeld && setSelectedType(credType.type)
                          }
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-white/10 dark:bg-white/5">
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        No credential types available from this issuer.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Credential Details Summary (only if credential type selected) */}
              {selectedCredentialType && selectedType && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                    Credential Details
                  </h4>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
                    <div className="space-y-3">
                      <div>
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          Credential Type:
                        </span>
                        <p className="mt-0.5 font-medium text-slate-900 dark:text-white">
                          {selectedCredentialType.label}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                          {selectedType}
                        </p>
                      </div>

                      <div>
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          Description:
                        </span>
                        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                          {selectedCredentialType.description}
                        </p>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            Issuer DID:
                          </span>
                          <p className="mt-0.5 font-mono text-xs text-slate-900 dark:text-slate-100 break-all">
                            {selectedCredentialType.issuer.id}
                          </p>
                        </div>

                        <div>
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            Format:
                          </span>
                          <p className="mt-0.5 font-mono text-xs text-slate-900 dark:text-slate-100">
                            {CREDENTIAL_DEFINITIONS[selectedType]?.format || "N/A"}
                          </p>
                        </div>

                        <div>
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            Credential Definition ID:
                          </span>
                          <p className="mt-0.5 font-mono text-xs text-slate-900 dark:text-slate-100 break-all">
                            {CREDENTIAL_DEFINITIONS[selectedType]?.id || "N/A"}
                          </p>
                        </div>

                        <div>
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            Validity:
                          </span>
                          <p className="mt-0.5 text-sm text-slate-900 dark:text-slate-100">
                            {selectedCredentialType.validity}
                          </p>
                        </div>
                      </div>

                      {selectedCredentialType.requirements.length > 0 && (
                        <div>
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            Requirements:
                          </span>
                          <ul className="mt-1 space-y-1">
                            {selectedCredentialType.requirements.map((req: string, idx: number) => (
                              <li
                                key={idx}
                                className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400"
                              >
                                <span className="text-emerald-500">✅</span>
                                {req}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {requestStatus.type !== "success" && (
          <div className="sticky bottom-0 border-t border-slate-200 bg-white px-6 py-4 dark:border-white/10 dark:bg-slate-900">
            <button
              type="button"
              onClick={handleRequestCredential}
              disabled={
                !selectedIssuerId ||
                !selectedType ||
                requestStatus.type === "loading" ||
                selectedCredentialType?.alreadyHeld
              }
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              {requestStatus.type === "loading" ? (
                <>
                  <svg
                    className="h-4 w-4 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Requesting...
                </>
              ) : (
                <>
                  <span>🎫</span>
                  Request Credential
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Individual credential type selection card
 */
type CredentialTypeCardProps = {
  credentialType: AvailableCredentialType;
  icon: string;
  isSelected: boolean;
  onSelect: () => void;
};

function CredentialTypeCard({
  credentialType,
  icon,
  isSelected,
  onSelect,
}: CredentialTypeCardProps) {
  const isDisabled = credentialType.alreadyHeld;

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={isDisabled}
      className={`w-full rounded-xl border p-4 text-left transition ${
        isSelected
          ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-900/20"
          : isDisabled
            ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60 dark:border-white/5 dark:bg-white/5"
            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:hover:border-white/20 dark:hover:bg-white/10"
      }`}
      aria-pressed={isSelected}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5">
          {isSelected ? (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
              <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </span>
          ) : (
            <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-300 dark:border-slate-600" />
          )}
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-lg">{icon}</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {credentialType.label}
              </span>
            </div>
            {isDisabled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                ⚠️ Already held
              </span>
            )}
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-400">
            {credentialType.description}
          </p>

          <div className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span>
                <span className="font-medium">Issuer:</span>{" "}
                <span className="font-mono">{credentialType.issuer.id}</span>
              </span>
              <span>
                <span className="font-medium">Validity:</span>{" "}
                {credentialType.validity}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span>
                <span className="font-medium">Format:</span>{" "}
                <span className="font-mono">
                  {CREDENTIAL_DEFINITIONS[credentialType.type]?.format || "N/A"}
                </span>
              </span>
              <span>
                <span className="font-medium">Type:</span>{" "}
                <span className="font-mono">{credentialType.type}</span>
              </span>
            </div>
            <div>
              <span className="font-medium">Credential Definition ID:</span>{" "}
              <span className="font-mono break-all">
                {CREDENTIAL_DEFINITIONS[credentialType.type]?.id || "N/A"}
              </span>
            </div>
          </div>

          {credentialType.requirements.length > 0 && (
            <div className="mt-2 space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Requirements:
              </span>
              <ul className="space-y-1">
                {credentialType.requirements.map((req, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400"
                  >
                    <span className="text-emerald-500">✅</span>
                    {req}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

