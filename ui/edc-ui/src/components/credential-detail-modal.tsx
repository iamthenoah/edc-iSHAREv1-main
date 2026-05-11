"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import type { VerifiableCredential } from "@/types/credentials";
import {
  getCredentialTypeConfig,
  getRemainingDays,
  formatCredentialDate,
} from "@/types/credentials";
import { useDeleteCredential } from "@/lib/credentials-api";

/**
 * Decode a JWT token and return its parts
 */
function decodeJwt(token: string): {
  header: Record<string, unknown> | null;
  payload: Record<string, unknown> | null;
  isJwt: boolean;
} {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return { header: null, payload: null, isJwt: false };
    }

    // Decode base64url to base64
    const base64UrlDecode = (str: string) => {
      // Replace URL-safe characters
      let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
      // Add padding if needed
      const padding = base64.length % 4;
      if (padding) {
        base64 += "=".repeat(4 - padding);
      }
      return atob(base64);
    };

    const header = JSON.parse(base64UrlDecode(parts[0]));
    const payload = JSON.parse(base64UrlDecode(parts[1]));

    return { header, payload, isJwt: true };
  } catch {
    return { header: null, payload: null, isJwt: false };
  }
}

type Props = {
  credential: VerifiableCredential | null;
  isOpen: boolean;
  onClose: () => void;
  participantId?: string;
  onDeleted?: () => void;
};

/**
 * CredentialDetailModal - Modal displaying detailed credential information
 *
 * Features:
 * - Full credential details (issuer, subject, validity)
 * - Status indicator with color coding
 * - Expandable raw credential view
 * - Keyboard navigation (Escape to close)
 */
export function CredentialDetailModal({
  credential,
  isOpen,
  onClose,
  participantId,
  onDeleted,
}: Props) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const deleteCredential = useDeleteCredential();

  // Handle escape key
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (showDeleteConfirm) {
          setShowDeleteConfirm(false);
        } else {
          onClose();
        }
      }
    },
    [onClose, showDeleteConfirm]
  );

  const handleDelete = async () => {
    if (!credential || !participantId) return;

    try {
      const result = await deleteCredential.mutateAsync({
        credentialId: credential.id,
        participantId,
      });

      if (result.success) {
        setShowDeleteConfirm(false);
        onClose();
        onDeleted?.();
      }
    } catch (error) {
      console.error("Failed to delete credential:", error);
    }
  };

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
      return () => {
        document.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = "unset";
      };
    } else {
      // Reset states when modal closes
      setShowDeleteConfirm(false);
    }
  }, [isOpen, handleKeyDown]);

  if (!isOpen || !credential) {
    return null;
  }

  const config = getCredentialTypeConfig(credential.type);
  const remainingDays = getRemainingDays(credential.expirationDate);

  const statusColors = {
    active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
    revoked: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    expired: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    pending: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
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
            Credential Details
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
          {/* Credential Type Header */}
          <div className="flex items-start gap-4">
            <span className="text-3xl">{config.icon}</span>
            <div className="flex-1">
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                {config.label}
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {config.description}
              </p>
            </div>
          </div>

          {/* Status & Format */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Status
              </span>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${statusColors[credential.status]}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      credential.status === "active"
                        ? "bg-emerald-500"
                        : credential.status === "revoked"
                          ? "bg-red-500"
                          : credential.status === "expired"
                            ? "bg-amber-500"
                            : "bg-blue-500"
                    }`}
                  />
                  {credential.status === "active"
                    ? "Issued"
                    : credential.status.charAt(0).toUpperCase() +
                      credential.status.slice(1)}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Type
              </span>
              <p className="break-all font-mono text-xs text-slate-900 dark:text-slate-100">
                {credential.type.filter((t) => t !== "VerifiableCredential")[0] ||
                  "VerifiableCredential"}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Format
              </span>
              <p className="text-sm text-slate-900 dark:text-slate-100">
                {credential.format}
              </p>
            </div>
          </div>

          {/* Divider */}
          <hr className="border-slate-200 dark:border-white/10" />

          {/* Issuer Section */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              Issuer
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Issuer DID
                </span>
                <p className="break-all font-mono text-sm text-slate-900 dark:text-slate-100">
                  {credential.issuer.id}
                </p>
              </div>
              {credential.issuer.name && (
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Issuer Name
                  </span>
                  <p className="text-sm text-slate-900 dark:text-slate-100">
                    {credential.issuer.name}
                  </p>
                </div>
              )}
              <div className="space-y-1">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Issued At
                </span>
                <p className="text-sm text-slate-900 dark:text-slate-100">
                  {formatCredentialDate(credential.issuanceDate)}
                </p>
              </div>
            </div>
          </div>

          {/* Divider */}
          <hr className="border-slate-200 dark:border-white/10" />

          {/* Subject Section */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              Subject (Your Organization)
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Subject DID
                </span>
                <p className="break-all font-mono text-sm text-slate-900 dark:text-slate-100">
                  {credential.subject.id}
                </p>
              </div>
              {credential.subject.partyId && (
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Party ID
                  </span>
                  <p className="font-mono text-sm text-slate-900 dark:text-slate-100">
                    {credential.subject.partyId}
                  </p>
                </div>
              )}
              {credential.subject.partyName && (
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Party Name
                  </span>
                  <p className="text-sm text-slate-900 dark:text-slate-100">
                    {credential.subject.partyName}
                  </p>
                </div>
              )}
              {credential.subject.frameworkId && (
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Framework
                  </span>
                  <p className="text-sm text-slate-900 dark:text-slate-100">
                    {credential.subject.frameworkId}
                  </p>
                </div>
              )}
              {credential.subject.dataspaceId && (
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Dataspace
                  </span>
                  <p className="text-sm text-slate-900 dark:text-slate-100">
                    {credential.subject.dataspaceId}
                  </p>
                </div>
              )}
              {credential.subject.registrar && (
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Registrar
                  </span>
                  <p className="break-all font-mono text-sm text-slate-900 dark:text-slate-100">
                    {credential.subject.registrar}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Divider */}
          <hr className="border-slate-200 dark:border-white/10" />

          {/* Validity Section */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              Validity
            </h4>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Valid From
                </span>
                <p className="text-sm text-slate-900 dark:text-slate-100">
                  {formatCredentialDate(credential.issuanceDate)}
                </p>
              </div>
              {credential.expirationDate && (
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Valid Until
                  </span>
                  <p className="text-sm text-slate-900 dark:text-slate-100">
                    {formatCredentialDate(credential.expirationDate)}
                  </p>
                </div>
              )}
              {remainingDays !== null && (
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Remaining
                  </span>
                  <p
                    className={`text-sm font-medium ${
                      remainingDays < 30
                        ? "text-amber-600 dark:text-amber-400"
                        : remainingDays < 90
                          ? "text-yellow-600 dark:text-yellow-400"
                          : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {remainingDays} days
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Divider */}
          <hr className="border-slate-200 dark:border-white/10" />

          {/* Raw Credential Section */}
          <RawCredentialSection rawCredential={credential.rawCredential} />
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 border-t border-slate-200 bg-white px-6 py-4 dark:border-white/10 dark:bg-slate-900">
          {showDeleteConfirm ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800/50 dark:bg-red-900/20">
                <p className="text-sm font-medium text-red-800 dark:text-red-200">
                  ⚠️ Are you sure you want to delete this credential?
                </p>
                <p className="mt-1 text-xs text-red-700 dark:text-red-300">
                  This action cannot be undone. You will need to request a new
                  credential from the issuer.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleteCredential.isPending}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/20 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleteCredential.isPending}
                  className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
                >
                  {deleteCredential.isPending ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg
                        className="h-4 w-4 animate-spin"
                        viewBox="0 0 24 24"
                        fill="none"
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
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                      Deleting...
                    </span>
                  ) : (
                    "Yes, Delete Credential"
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-3">
              {participantId && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:border-red-800/50 dark:bg-red-900/10 dark:text-red-400 dark:hover:bg-red-900/20"
                >
                  🗑️ Delete
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Component to display raw credential with JWT decoding support
 */
function RawCredentialSection({
  rawCredential,
}: {
  rawCredential: string | undefined;
}) {
  const [showRaw, setShowRaw] = useState(false);
  const [viewMode, setViewMode] = useState<"decoded" | "raw">("decoded");

  const decoded = useMemo(() => {
    if (!rawCredential) return null;
    return decodeJwt(rawCredential);
  }, [rawCredential]);

  if (!rawCredential) return null;

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setShowRaw(!showRaw)}
        className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
        aria-expanded={showRaw}
      >
        <span className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
          Raw Credential {decoded?.isJwt && "(JWT)"}
        </span>
        <svg
          className={`h-5 w-5 text-slate-500 transition-transform ${showRaw ? "rotate-180" : ""}`}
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

      {showRaw && (
        <div className="space-y-3">
          {/* View mode toggle for JWT */}
          {decoded?.isJwt && (
            <div className="flex gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/5">
              <button
                type="button"
                onClick={() => setViewMode("decoded")}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === "decoded"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                🔓 Decoded
              </button>
              <button
                type="button"
                onClick={() => setViewMode("raw")}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === "raw"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                📝 Raw JWT
              </button>
            </div>
          )}

          {/* Decoded view */}
          {decoded?.isJwt && viewMode === "decoded" ? (
            <div className="space-y-3">
              {/* JWT Header */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-purple-100 px-2 py-0.5 text-xs font-semibold text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                    HEADER
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Algorithm & Token Type
                  </span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-purple-200 bg-purple-50 p-3 dark:border-purple-800/30 dark:bg-purple-900/10">
                  <pre className="text-xs text-purple-900 dark:text-purple-100">
                    <code>{JSON.stringify(decoded.header, null, 2)}</code>
                  </pre>
                </div>
              </div>

              {/* JWT Payload */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                    PAYLOAD
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Credential Claims
                  </span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-800/30 dark:bg-emerald-900/10">
                  <pre className="text-xs text-emerald-900 dark:text-emerald-100">
                    <code>{JSON.stringify(decoded.payload, null, 2)}</code>
                  </pre>
                </div>
              </div>

              {/* Signature note */}
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/10 dark:bg-white/5">
                <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                  SIGNATURE
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Cryptographically signed by issuer (not displayed)
                </span>
              </div>
            </div>
          ) : (
            /* Raw view */
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 dark:border-white/10">
              <pre className="whitespace-pre-wrap break-all text-xs text-slate-100">
                <code>{rawCredential}</code>
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

