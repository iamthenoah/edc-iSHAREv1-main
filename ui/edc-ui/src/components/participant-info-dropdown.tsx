"use client";

import { useState, useRef, useEffect } from "react";
import { useParticipantInfo } from "@/lib/ishare-participant-api";
import {
  useCredentials,
  usePendingRequests,
  removePendingRequest,
} from "@/lib/credentials-api";
import { RoleBadge } from "@/components/participant-card";
import { CredentialDetailModal } from "@/components/credential-detail-modal";
import { RequestCredentialModal } from "@/components/request-credential-modal";
import type {
  VerifiableCredential,
  PendingCredentialRequest,
} from "@/types/credentials";
import {
  getCredentialTypeConfig,
  getRemainingDays,
  formatCredentialDate,
  CREDENTIAL_TYPE_CONFIG,
} from "@/types/credentials";

type Props = {
  participantId: string;
};

type TabType = "credentials" | "roles";

/**
 * ParticipantInfoDropdown component displays own participant information in a dropdown
 *
 * Features:
 * - Compact button showing participant status
 * - Tabbed interface for Credentials and Roles & Agreements
 * - Credential details modal on click
 * - Request credential modal
 * - Click outside to close
 */
export function ParticipantInfoDropdown({ participantId }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("credentials");
  const [selectedCredential, setSelectedCredential] =
    useState<VerifiableCredential | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, isError } = useParticipantInfo(participantId);
  const {
    data: allCredentials,
    isLoading: isCredentialsLoading,
    refetch: refetchCredentials,
  } = useCredentials(participantId);

  const {
    data: pendingRequests,
    refetch: refetchPendingRequests,
  } = usePendingRequests();

  // Filter out membership credentials - only show compliance credentials
  // Also filter out credentials issued by pa0 (dataspace operator internal credentials)
  const credentials = allCredentials?.filter((cred) => {
    // Exclude DataspaceMembershipCredential type
    if (cred.type.includes("DataspaceMembershipCredential")) {
      return false;
    }
    // Exclude all credentials from pa0 (these are dataspace internal/membership credentials)
    if (cred.issuer.id.includes("pa0")) {
      return false;
    }
    return true;
  });

  // Filter pending requests: exclude issued ones (they'll show as credentials)
  // and also exclude membership credentials
  const activePendingRequests = pendingRequests?.filter(
    (req) =>
      req.status !== "ISSUED" &&
      req.credentialType !== "DataspaceMembershipCredential"
  );

  // Refetch credentials when dropdown opens
  useEffect(() => {
    if (isOpen) {
      refetchCredentials();
      refetchPendingRequests();
    }
  }, [isOpen, refetchCredentials, refetchPendingRequests]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const handleViewCredentialDetails = (credential: VerifiableCredential) => {
    setSelectedCredential(credential);
    setIsDetailModalOpen(true);
  };

  const handleRequestCredential = () => {
    setIsRequestModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/10 dark:bg-white/5">
        <div className="h-2 w-2 animate-pulse rounded-full bg-slate-300 dark:bg-slate-600" />
        <span className="text-sm text-slate-600 dark:text-slate-400">
          Loading...
        </span>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/10 dark:bg-white/5">
        <div className="h-2 w-2 rounded-full bg-slate-400" />
        <span className="text-sm text-slate-600 dark:text-slate-400">
          Info unavailable
        </span>
      </div>
    );
  }

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        {/* Trigger Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm transition hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800 dark:hover:bg-slate-700"
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          {data.status === "Active" ? (
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          ) : (
            <span className="h-2 w-2 rounded-full bg-slate-400" />
          )}
          <span className="hidden font-medium text-slate-900 dark:text-white sm:inline">
            PA1 - {data.name}
          </span>
          <span className="font-medium text-slate-900 dark:text-white sm:hidden">
            PA1
          </span>
          <svg
            className={`h-4 w-4 text-slate-500 transition-transform dark:text-slate-400 ${
              isOpen ? "rotate-180" : ""
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {/* Dropdown Panel */}
        {isOpen && (
          <div className="absolute right-0 top-full z-50 mt-2 w-[440px] max-h-[80vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl dark:border-white/10 dark:bg-slate-800">
            <div className="p-4">
              {/* Header */}
              <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/10">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-semibold text-slate-900 dark:text-white">
                      {data.name}
                    </span>
                  </div>
                  <div className="font-mono text-xs text-slate-600 dark:text-slate-400">
                    {participantId}
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="mb-4 flex gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/5">
                <button
                  type="button"
                  onClick={() => setActiveTab("credentials")}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    activeTab === "credentials"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  🎫 Credentials
                  {credentials && credentials.length > 0 && (
                    <span className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                      {credentials.length}
                    </span>
                  )}
                  {activePendingRequests && activePendingRequests.length > 0 && (
                    <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                      {activePendingRequests.length} pending
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("roles")}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    activeTab === "roles"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  👤 Roles & Agreements
                </button>
              </div>

              {/* Tab Content */}
              {activeTab === "credentials" && (
                <div className="space-y-2">
                  {isCredentialsLoading ? (
                    <div className="space-y-2">
                      {[1, 2].map((i) => (
                        <div
                          key={i}
                          className="animate-pulse rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5"
                        >
                          <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
                          <div className="mt-2 h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Pending Requests Section */}
                      {activePendingRequests && activePendingRequests.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                            Pending Requests
                          </div>
                          {activePendingRequests.map((request) => (
                            <PendingRequestCard
                              key={request.holderPid}
                              request={request}
                              onDismiss={() => {
                                removePendingRequest(request.holderPid);
                                refetchPendingRequests();
                              }}
                            />
                          ))}
                        </div>
                      )}

                      {/* Issued Credentials */}
                      {credentials && credentials.length > 0 ? (
                        <>
                          {activePendingRequests && activePendingRequests.length > 0 && (
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              Issued Credentials
                            </div>
                          )}
                          {credentials.map((credential) => (
                            <CredentialCard
                              key={credential.id}
                              credential={credential}
                              onViewDetails={() =>
                                handleViewCredentialDetails(credential)
                              }
                            />
                          ))}
                        </>
                      ) : (
                        (!activePendingRequests || activePendingRequests.length === 0) && (
                          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center dark:border-white/10 dark:bg-white/5">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              No credentials in wallet
                            </p>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {/* Request New Credential Button */}
                  <button
                    type="button"
                    onClick={handleRequestCredential}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-3 text-sm font-medium text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 dark:border-white/20 dark:bg-white/5 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:bg-emerald-900/20 dark:hover:text-emerald-400"
                  >
                    <span className="text-base">🔄</span>
                    Request New Credential
                  </button>
                </div>
              )}

              {activeTab === "roles" && (
                <div className="space-y-4">
                  {/* Roles Section */}
                  {data.roles.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                        Roles
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {data.roles.map((role, idx) => (
                          <RoleBadge key={idx} role={role.role} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Agreements Section */}
                  {data.agreements.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                        Agreements
                      </div>
                      <div className="space-y-2">
                        {data.agreements.map((agreement, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-white/10 dark:bg-white/5"
                          >
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              {agreement.title}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                agreement.status === "Accepted"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                                  : "bg-slate-100 text-slate-800 dark:bg-slate-800/30 dark:text-slate-300"
                              }`}
                            >
                              {agreement.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty State */}
                  {data.roles.length === 0 && data.agreements.length === 0 && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center dark:border-white/10 dark:bg-white/5">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No roles or agreements found
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Credential Detail Modal */}
      <CredentialDetailModal
        credential={selectedCredential}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedCredential(null);
        }}
        participantId={participantId}
        onDeleted={() => {
          // Modal will close itself after deletion
          setSelectedCredential(null);
        }}
      />

      {/* Request Credential Modal */}
      <RequestCredentialModal
        participantId={participantId}
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
      />
    </>
  );
}

/**
 * Credential card component for the dropdown
 */
type CredentialCardProps = {
  credential: VerifiableCredential;
  onViewDetails: () => void;
};

function CredentialCard({ credential, onViewDetails }: CredentialCardProps) {
  const config = getCredentialTypeConfig(credential.type);
  const remainingDays = getRemainingDays(credential.expirationDate);

  const statusBadgeStyles = {
    active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
    revoked: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    expired: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    pending: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  };

  const statusDotColors = {
    active: "bg-emerald-500",
    revoked: "bg-red-500",
    expired: "bg-amber-500",
    pending: "bg-blue-500",
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className="text-lg">{config.icon}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-900 dark:text-white">
                {config.label}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${statusBadgeStyles[credential.status]}`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${statusDotColors[credential.status]}`}
                />
                {credential.status === "active"
                  ? "Issued"
                  : credential.status.charAt(0).toUpperCase() +
                    credential.status.slice(1)}
              </span>
            </div>
            <div className="mt-1 space-y-0.5 text-xs text-slate-600 dark:text-slate-400">
              <p>
                <span className="font-medium">Issuer:</span>{" "}
                {credential.issuer.id}
              </p>
              <p>
                <span className="font-medium">Valid:</span>{" "}
                {formatCredentialDate(credential.issuanceDate)}
                {credential.expirationDate && (
                  <> → {formatCredentialDate(credential.expirationDate)}</>
                )}
              </p>
              {credential.subject.frameworkId && (
                <p>
                  <span className="font-medium">Framework:</span>{" "}
                  {credential.subject.frameworkId}
                </p>
              )}
              {credential.subject.dataspaceId && (
                <p>
                  <span className="font-medium">Dataspace:</span>{" "}
                  {credential.subject.dataspaceId}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Remaining days warning */}
      {remainingDays !== null && remainingDays < 90 && (
        <div
          className={`mt-2 text-xs font-medium ${
            remainingDays < 30
              ? "text-amber-600 dark:text-amber-400"
              : "text-yellow-600 dark:text-yellow-400"
          }`}
        >
          ⚠️ Expires in {remainingDays} days
        </div>
      )}

      <button
        type="button"
        onClick={onViewDetails}
        className="mt-2 flex w-full items-center justify-end gap-1 text-xs font-medium text-sky-600 transition hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
      >
        View Details
        <svg
          className="h-3 w-3"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>
    </div>
  );
}

/**
 * Pending request card component showing status of credential requests
 */
type PendingRequestCardProps = {
  request: PendingCredentialRequest;
  onDismiss: () => void;
};

function PendingRequestCard({ request, onDismiss }: PendingRequestCardProps) {
  const config = CREDENTIAL_TYPE_CONFIG[request.credentialType] || {
    label: request.credentialType,
    icon: "📜",
    color: "purple",
  };

  const statusConfig: Record<
    string,
    { label: string; color: string; icon: string; dotColor: string }
  > = {
    REQUESTED: {
      label: "Requested",
      color: "text-blue-600 dark:text-blue-400",
      icon: "📤",
      dotColor: "bg-blue-500",
    },
    PENDING: {
      label: "Processing",
      color: "text-amber-600 dark:text-amber-400",
      icon: "⏳",
      dotColor: "bg-amber-500 animate-pulse",
    },
    FAILED: {
      label: "Failed",
      color: "text-red-600 dark:text-red-400",
      icon: "❌",
      dotColor: "bg-red-500",
    },
    UNKNOWN: {
      label: "Unknown",
      color: "text-slate-600 dark:text-slate-400",
      icon: "❓",
      dotColor: "bg-slate-500",
    },
    ERROR: {
      label: "Error",
      color: "text-red-600 dark:text-red-400",
      icon: "⚠️",
      dotColor: "bg-red-500",
    },
  };

  const status = statusConfig[request.status] || statusConfig.UNKNOWN;

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800/30 dark:bg-amber-900/10">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className="text-lg">{config.icon}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-900 dark:text-white">
                {config.label}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium ${status.color}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${status.dotColor}`} />
                {status.label}
              </span>
            </div>
            <div className="mt-1 space-y-0.5 text-xs text-slate-600 dark:text-slate-400">
              <p>
                <span className="font-medium">Issuer:</span>{" "}
                {request.issuerDid}
              </p>
              <p>
                <span className="font-medium">Requested:</span>{" "}
                {new Date(request.requestedAt).toLocaleString()}
              </p>
              {request.errorMessage && (
                <p className="text-red-600 dark:text-red-400">
                  <span className="font-medium">Error:</span>{" "}
                  {request.errorMessage}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Dismiss button for failed/error states */}
        {(request.status === "FAILED" || request.status === "ERROR") && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-300"
            title="Dismiss"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Status indicator */}
      {(request.status === "REQUESTED" || request.status === "PENDING") && (
        <div className="mt-2 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
          <svg className="h-3 w-3 animate-spin" fill="none" viewBox="0 0 24 24">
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
          Waiting for issuer verification...
        </div>
      )}
    </div>
  );
}
