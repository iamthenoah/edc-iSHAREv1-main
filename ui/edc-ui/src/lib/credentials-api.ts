import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  VerifiableCredential,
  CredentialType,
  AvailableCredentialType,
  CredentialStatus,
  CredentialFormat,
  PendingCredentialRequest,
  CredentialRequestStatus,
} from "@/types/credentials";

// Local storage key for tracking pending requests
const PENDING_REQUESTS_KEY = "edc-pending-credential-requests";

/**
 * API response structure from Identity API
 */
interface IdentityApiCredential {
  id: string;
  verifiableCredential?: {
    credential?: {
      type?: string[];
      issuer?: string | { id: string };
      issuanceDate?: string;
      expirationDate?: string;
      credentialSubject?: Record<string, unknown>;
    };
    format?: string;
    rawVc?: string;
  };
  state?: string;
  issuerId?: string;
  holderId?: string;
  vcFormat?: string;
}

/**
 * Transform API response to our VerifiableCredential type
 */
function transformCredential(
  apiCredential: IdentityApiCredential
): VerifiableCredential {
  const vc = apiCredential.verifiableCredential?.credential;
  const rawVc = apiCredential.verifiableCredential?.rawVc;

  // Extract types, ensuring we always have at least "VerifiableCredential"
  const types = (vc?.type || ["VerifiableCredential"]) as CredentialType[];

  // Extract issuer info
  const issuerId =
    typeof vc?.issuer === "string" ? vc.issuer : vc?.issuer?.id || "";
  const issuerName = getIssuerName(issuerId);

  // Map state to status
  const status = mapStateToStatus(apiCredential.state);

  // Extract credential subject - may be nested or at top level
  const subject = vc?.credentialSubject || {};
  
  // Subject ID can be in multiple places:
  // 1. credentialSubject.id
  // 2. apiCredential.holderId
  // 3. Decoded from JWT 'sub' claim
  let subjectId = (subject.id as string) || apiCredential.holderId || "";
  
  // Try to extract from JWT if still empty
  if (!subjectId && rawVc) {
    try {
      const parts = rawVc.split(".");
      if (parts.length === 3) {
        const payload = JSON.parse(
          atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))
        );
        subjectId = payload.sub || "";
      }
    } catch {
      // Ignore JWT parsing errors
    }
  }

  return {
    id: apiCredential.id,
    type: types,
    format: (apiCredential.verifiableCredential?.format ||
      apiCredential.vcFormat ||
      "VC1_0_JWT") as CredentialFormat,
    status,
    issuer: {
      id: issuerId,
      name: issuerName,
    },
    subject: {
      id: subjectId,
      partyId: subject.partyId as string,
      partyName: subject.partyName as string,
      status: subject.status as string,
      frameworkId: subject.frameworkId as string,
      registrar: subject.registrar as string,
      dataspaceId: subject.dataspaceId as string,
      dataspaceTitle: subject.dataspaceTitle as string,
    },
    issuanceDate: vc?.issuanceDate || new Date().toISOString(),
    expirationDate: vc?.expirationDate,
    rawCredential: rawVc || JSON.stringify(vc, null, 2),
  };
}

/**
 * Map API state to credential status
 */
function mapStateToStatus(
  state: unknown
): CredentialStatus {
  // Handle case where state might not be a string
  const stateStr = typeof state === "string" ? state : String(state ?? "");
  
  switch (stateStr.toUpperCase()) {
    case "ISSUED":
    case "ACTIVE":
      return "active";
    case "REVOKED":
      return "revoked";
    case "EXPIRED":
      return "expired";
    case "PENDING":
    case "REQUESTED":
      return "pending";
    default:
      return "active";
  }
}

/**
 * Get friendly issuer name from DID
 */
function getIssuerName(issuerId: string): string {
  if (issuerId.includes("issuer.test")) {
    return "iSHARE Compliance Issuer";
  }
  // Extract last part of DID as fallback
  const parts = issuerId.split(":");
  return parts[parts.length - 1] || issuerId;
}

/**
 * Available credential types for request
 * Note: DataspaceMembershipCredential is not included as it's handled separately during onboarding
 */
const AVAILABLE_CREDENTIAL_TYPES: AvailableCredentialType[] = [
  {
    type: "IshareFrameworkComplianceCredential",
    label: "iSHARE Framework Compliance Credential",
    description:
      "Proves your organization is compliant with the iSHARE framework",
    issuer: {
      id: "did:web:issuer.test",
      name: "iSHARE Compliance Issuer",
    },
    validity: "1 year",
    requirements: [
      "Technical Test Kit passed successfully",
      "Valid agreements signed",
    ],
    alreadyHeld: false,
  },
];

/**
 * Credential request configuration
 */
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

/**
 * Fetch credentials from Identity API
 *
 * @param _participantId - The participant's DID (unused, using server config)
 * @returns Promise resolving to array of credentials
 */
export async function getCredentials(
  _participantId: string
): Promise<VerifiableCredential[]> {
  try {
    const response = await fetch("/api/credentials", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(
        `[Credentials] Failed to fetch: ${response.status}`
      );
      return [];
    }

    const data: IdentityApiCredential[] = await response.json();
    return data.map(transformCredential);
  } catch (error) {
    console.error("[Credentials] Error fetching credentials:", error);
    return [];
  }
}

/**
 * Fetch a single credential by ID
 *
 * @param credentialId - The credential ID
 * @returns Promise resolving to the credential or null
 */
export async function getCredentialById(
  credentialId: string
): Promise<VerifiableCredential | null> {
  try {
    const response = await fetch(
      `/api/credentials/${encodeURIComponent(credentialId)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error(
        `[Credentials] Failed to fetch credential ${credentialId}: ${response.status}`
      );
      return null;
    }

    const data: IdentityApiCredential = await response.json();
    return transformCredential(data);
  } catch (error) {
    console.error(
      `[Credentials] Error fetching credential ${credentialId}:`,
      error
    );
    return null;
  }
}

/**
 * Delete a credential by ID
 *
 * @param credentialId - The credential ID to delete
 * @returns Promise resolving to success status
 */
export async function deleteCredential(
  credentialId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(
      `/api/credentials/${encodeURIComponent(credentialId)}`,
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok && response.status !== 204) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        message:
          errorData.error || `Failed to delete credential: ${response.status}`,
      };
    }

    return {
      success: true,
      message: "Credential deleted successfully",
    };
  } catch (error) {
    console.error(
      `[Credentials] Error deleting credential ${credentialId}:`,
      error
    );
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to delete credential",
    };
  }
}

/**
 * Fetch available credential types that can be requested
 *
 * @param participantId - The participant's DID
 * @returns Promise resolving to array of available credential types
 */
export async function getAvailableCredentialTypes(
  participantId: string
): Promise<AvailableCredentialType[]> {
  // Get current credentials to mark already held ones
  const currentCredentials = await getCredentials(participantId);
  const heldTypes = new Set(currentCredentials.flatMap((c) => c.type));

  return AVAILABLE_CREDENTIAL_TYPES.map((credType) => ({
    ...credType,
    alreadyHeld: heldTypes.has(credType.type),
  }));
}

/**
 * Request a new credential from the issuer
 *
 * @param participantId - The participant's DID
 * @param credentialType - The type of credential to request
 * @returns Promise resolving when request is submitted
 */
export async function requestCredential(
  participantId: string,
  credentialType: CredentialType
): Promise<{ success: boolean; message: string; holderPid?: string }> {
  try {
    const credentialDef = CREDENTIAL_DEFINITIONS[credentialType];
    if (!credentialDef) {
      return {
        success: false,
        message: `Unknown credential type: ${credentialType}`,
      };
    }

    // Generate a unique holder PID for this request
    const holderPid = `credential-request-${Date.now()}`;

    const requestBody = {
      issuerDid: "did:web:issuer.test",
      holderPid,
      credentials: [
        {
          format: credentialDef.format,
          id: credentialDef.id,
          type: credentialType,
        },
      ],
    };

    const response = await fetch("/api/credentials", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      // Save failed request for visibility
      savePendingRequest({
        holderPid,
        credentialType,
        issuerDid: "did:web:issuer.test",
        status: "FAILED",
        requestedAt: new Date().toISOString(),
        errorMessage: errorData.error || `HTTP ${response.status}`,
      });
      return {
        success: false,
        message:
          errorData.error ||
          `Failed to request credential: ${response.status}`,
      };
    }

    // Save pending request for tracking
    savePendingRequest({
      holderPid,
      credentialType,
      issuerDid: "did:web:issuer.test",
      status: "REQUESTED",
      requestedAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Credential request submitted. The ${credentialType} will be issued shortly.`,
      holderPid,
    };
  } catch (error) {
    console.error("[Credentials] Error requesting credential:", error);
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to request credential",
    };
  }
}

/**
 * Check credential request status
 *
 * @param holderPid - The holder PID from the request
 * @returns Promise resolving to the request status
 */
export async function getCredentialRequestStatus(
  holderPid: string
): Promise<{ status: string; credential?: VerifiableCredential }> {
  try {
    const response = await fetch(
      `/api/credentials/request/${encodeURIComponent(holderPid)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return { status: "UNKNOWN" };
    }

    const data = await response.json();
    return {
      status: data.status || "UNKNOWN",
      credential: data.verifiableCredential
        ? transformCredential(data)
        : undefined,
    };
  } catch (error) {
    console.error("[Credentials] Error checking request status:", error);
    return { status: "ERROR" };
  }
}

/**
 * Check if participant has a specific credential type
 */
export function hasCredentialType(
  credentials: VerifiableCredential[],
  type: CredentialType
): boolean {
  return credentials.some((cred) => cred.type.includes(type));
}

/**
 * Find credential by type
 */
export function findCredentialByType(
  credentials: VerifiableCredential[],
  type: CredentialType
): VerifiableCredential | undefined {
  return credentials.find((cred) => cred.type.includes(type));
}

// ============================================================================
// PENDING REQUEST MANAGEMENT (Client-side tracking)
// ============================================================================

/**
 * Get all pending credential requests from localStorage
 */
export function getPendingRequests(): PendingCredentialRequest[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(PENDING_REQUESTS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

/**
 * Save a new pending request to localStorage
 */
export function savePendingRequest(request: PendingCredentialRequest): void {
  if (typeof window === "undefined") return;
  try {
    const requests = getPendingRequests();
    // Remove any existing request with same holderPid
    const filtered = requests.filter((r) => r.holderPid !== request.holderPid);
    filtered.push(request);
    localStorage.setItem(PENDING_REQUESTS_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error("[Credentials] Error saving pending request:", error);
  }
}

/**
 * Update status of a pending request
 */
export function updatePendingRequestStatus(
  holderPid: string,
  status: CredentialRequestStatus,
  errorMessage?: string
): void {
  if (typeof window === "undefined") return;
  try {
    const requests = getPendingRequests();
    const updated = requests.map((r) =>
      r.holderPid === holderPid ? { ...r, status, errorMessage } : r
    );
    localStorage.setItem(PENDING_REQUESTS_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error("[Credentials] Error updating pending request:", error);
  }
}

/**
 * Remove a pending request (e.g., when issued or cancelled)
 */
export function removePendingRequest(holderPid: string): void {
  if (typeof window === "undefined") return;
  try {
    const requests = getPendingRequests();
    const filtered = requests.filter((r) => r.holderPid !== holderPid);
    localStorage.setItem(PENDING_REQUESTS_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error("[Credentials] Error removing pending request:", error);
  }
}

/**
 * Check and update status for all pending requests
 * Returns updated list with current status from API
 */
export async function refreshPendingRequests(): Promise<PendingCredentialRequest[]> {
  const requests = getPendingRequests();
  const updatedRequests: PendingCredentialRequest[] = [];

  for (const request of requests) {
    // Skip already terminal states
    if (request.status === "ISSUED" || request.status === "FAILED") {
      updatedRequests.push(request);
      continue;
    }

    try {
      const statusResult = await getCredentialRequestStatus(request.holderPid);
      const newStatus = statusResult.status as CredentialRequestStatus;
      
      updatedRequests.push({
        ...request,
        status: newStatus,
      });

      // Update in storage
      updatePendingRequestStatus(request.holderPid, newStatus);

      // If issued, we can remove from pending after a delay
      if (newStatus === "ISSUED") {
        // Keep it visible briefly so user sees the success
        setTimeout(() => removePendingRequest(request.holderPid), 5000);
      }
    } catch {
      updatedRequests.push(request);
    }
  }

  return updatedRequests;
}

/**
 * React Query hook for fetching credentials
 */
export function useCredentials(participantId: string | null | undefined) {
  return useQuery({
    queryKey: ["credentials", participantId],
    queryFn: () => {
      if (!participantId) {
        throw new Error("Participant ID is required");
      }
      return getCredentials(participantId);
    },
    enabled: !!participantId,
    staleTime: 30 * 1000, // 30 seconds (shorter for real API)
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: true,
  });
}

/**
 * React Query hook for fetching available credential types
 */
export function useAvailableCredentialTypes(
  participantId: string | null | undefined
) {
  return useQuery({
    queryKey: ["availableCredentialTypes", participantId],
    queryFn: () => {
      if (!participantId) {
        throw new Error("Participant ID is required");
      }
      return getAvailableCredentialTypes(participantId);
    },
    enabled: !!participantId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * React Query hook for fetching pending credential requests
 */
export function usePendingRequests() {
  return useQuery({
    queryKey: ["pendingCredentialRequests"],
    queryFn: refreshPendingRequests,
    staleTime: 10 * 1000, // 10 seconds
    gcTime: 60 * 1000, // 1 minute
    refetchOnWindowFocus: true,
    refetchInterval: 5000, // Poll every 5 seconds for status updates
  });
}

/**
 * React Query mutation hook for requesting credentials
 */
export function useRequestCredential() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      participantId,
      credentialType,
    }: {
      participantId: string;
      credentialType: CredentialType;
    }) => requestCredential(participantId, credentialType),
    onSuccess: (_, variables) => {
      // Invalidate credentials query to refetch after successful request
      queryClient.invalidateQueries({
        queryKey: ["credentials", variables.participantId],
      });
      queryClient.invalidateQueries({
        queryKey: ["availableCredentialTypes", variables.participantId],
      });
      // Also invalidate pending requests
      queryClient.invalidateQueries({
        queryKey: ["pendingCredentialRequests"],
      });
    },
  });
}

/**
 * React Query mutation hook for deleting credentials
 */
export function useDeleteCredential() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      credentialId,
    }: {
      credentialId: string;
      participantId: string;
    }) => deleteCredential(credentialId),
    onSuccess: (_, variables) => {
      // Invalidate credentials query to refetch after deletion
      queryClient.invalidateQueries({
        queryKey: ["credentials", variables.participantId],
      });
      queryClient.invalidateQueries({
        queryKey: ["availableCredentialTypes", variables.participantId],
      });
    },
  });
}
