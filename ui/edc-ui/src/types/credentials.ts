/**
 * Verifiable Credential types for the console UI
 */

/**
 * Credential status
 */
export type CredentialStatus = "active" | "revoked" | "expired" | "pending";

/**
 * Credential format
 */
export type CredentialFormat = "VC1_0_JWT" | "VC1_1_JWT" | "JSON_LD";

/**
 * Base credential type
 */
export type CredentialType =
  | "IshareFrameworkComplianceCredential"
  | "DataspaceMembershipCredential"
  | "VerifiableCredential";

/**
 * Credential subject information
 */
export interface CredentialSubject {
  id: string;
  partyId?: string;
  partyName?: string;
  status?: string;
  frameworkId?: string;
  registrar?: string;
  dataspaceId?: string;
  dataspaceTitle?: string;
  [key: string]: unknown;
}

/**
 * Verifiable Credential
 */
export interface VerifiableCredential {
  id: string;
  type: CredentialType[];
  format: CredentialFormat;
  status: CredentialStatus;
  issuer: {
    id: string;
    name?: string;
  };
  subject: CredentialSubject;
  issuanceDate: string;
  expirationDate?: string;
  rawCredential?: string;
}

/**
 * Credential type configuration for UI display
 */
export interface CredentialTypeConfig {
  label: string;
  icon: string;
  description: string;
  color: "emerald" | "blue" | "purple" | "amber";
}

/**
 * Available credential types to request
 */
export interface AvailableCredentialType {
  type: CredentialType;
  label: string;
  description: string;
  issuer: {
    id: string;
    name: string;
  };
  validity: string;
  requirements: string[];
  alreadyHeld: boolean;
}

/**
 * Credential request status
 */
export type CredentialRequestStatus =
  | "REQUESTED"
  | "PENDING"
  | "ISSUED"
  | "FAILED"
  | "UNKNOWN"
  | "ERROR";

/**
 * Pending credential request
 */
export interface PendingCredentialRequest {
  holderPid: string;
  credentialType: CredentialType;
  issuerDid: string;
  status: CredentialRequestStatus;
  requestedAt: string;
  errorMessage?: string;
}

/**
 * Credential type configuration map
 */
export const CREDENTIAL_TYPE_CONFIG: Record<CredentialType, CredentialTypeConfig> = {
  IshareFrameworkComplianceCredential: {
    label: "iSHARE Framework Compliance Credential",
    icon: "🎫",
    description: "Proves your organization is compliant with the iSHARE framework",
    color: "emerald",
  },
  DataspaceMembershipCredential: {
    label: "Dataspace Membership Credential",
    icon: "🏛️",
    description: "Proves your membership in the dataspace",
    color: "blue",
  },
  VerifiableCredential: {
    label: "Verifiable Credential",
    icon: "📜",
    description: "Generic verifiable credential",
    color: "purple",
  },
};

/**
 * Get credential type config with fallback
 */
export const getCredentialTypeConfig = (types: CredentialType[]): CredentialTypeConfig => {
  // Find the most specific credential type
  for (const type of types) {
    if (type !== "VerifiableCredential" && CREDENTIAL_TYPE_CONFIG[type]) {
      return CREDENTIAL_TYPE_CONFIG[type];
    }
  }
  return CREDENTIAL_TYPE_CONFIG.VerifiableCredential;
};

/**
 * Calculate remaining days until expiration
 */
export const getRemainingDays = (expirationDate: string | undefined): number | null => {
  if (!expirationDate) return null;
  const now = new Date();
  const expiry = new Date(expirationDate);
  const diff = expiry.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

/**
 * Format date for display
 */
export const formatCredentialDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

