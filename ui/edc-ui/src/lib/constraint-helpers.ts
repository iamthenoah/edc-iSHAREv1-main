import type { CatalogOffer } from "@/types/catalog";
import type { DelegationRequest, PolicyRequirements } from "./ishare-delegation-api";

/**
 * Extract delegation constraints from an offer
 */
export function extractDelegationConstraints(offer: CatalogOffer): {
  hasDelegationConstraints: boolean;
  authorizationRegistry?: string;
  resourceLicense?: string;
} {
  const allConstraints = offer.policies.flatMap((policy) => policy.constraints);
  
  const authRegistryConstraint = allConstraints.find(
    (c) => c.type === "authorization_registry"
  );
  
  const resourceAccessConstraint = allConstraints.find(
    (c) => c.type === "resource_access"
  );

  return {
    hasDelegationConstraints: Boolean(authRegistryConstraint || resourceAccessConstraint),
    authorizationRegistry: authRegistryConstraint?.rightOperand as string | undefined,
    resourceLicense: resourceAccessConstraint?.rightOperand as string | undefined,
  };
}

/**
 * Extract iSHARE properties from offer
 * 
 * Extracts resourceType, resourceIdentifier, entitledParty, and licence from the catalog offer.
 * These properties are extracted from the dataset by the catalog normalizer.
 * The licence is extracted from the resource_access constraint (hasDelegationWithLicence).
 * 
 * Note: policyIssuer (entitledParty) must be the party creating the delegation,
 * not the provider. The entitled party creates a delegation saying "I delegate access
 * to this resource" which is then stored in their authorization registry.
 */
function extractIsharePropertiesFromOffer(offer: CatalogOffer): {
  entitledParty: string | null;
  resourceType: string | null;
  resourceIdentifier: string | null;
  licence: string | null;
} {
  const delegationInfo = extractDelegationConstraints(offer);
  
  // Only return properties if this offer has delegation constraints
  if (!delegationInfo.hasDelegationConstraints) {
    return { entitledParty: null, resourceType: null, resourceIdentifier: null, licence: null };
  }
  
  // Extract properties directly from catalog offer
  // Licence comes from the resource_access constraint (hasDelegationWithLicence)
  return {
    entitledParty: offer.entitledParty || null,
    resourceType: offer.resourceType || null,
    resourceIdentifier: offer.resourceIdentifier || null,
    licence: delegationInfo.resourceLicense || null,
  };
}

/**
 * Build delegation request from offer and consumer participant
 * 
 * Extracts iSHARE properties from the catalog offer to build the delegation request.
 */
export function buildDelegationRequest(
  offer: CatalogOffer,
  consumerParticipantId: string
): DelegationRequest | null {
  const delegationInfo = extractDelegationConstraints(offer);
  
  if (!delegationInfo.hasDelegationConstraints) {
    return null;
  }

  // Extract properties from catalog offer
  const { resourceType, resourceIdentifier } = extractIsharePropertiesFromOffer(offer);
  
  if (!resourceType || !resourceIdentifier) {
    return null;
  }

  return {
    policyIssuer: consumerParticipantId,
    accessSubject: consumerParticipantId,
    resourceType,
    resourceIdentifier,
  };
}

/**
 * Build policy requirements for delegation validation
 * 
 * Extracts iSHARE properties from the catalog offer to build policy requirements.
 */
export function buildPolicyRequirements(
  offer: CatalogOffer,
  consumerParticipantId: string,
  providerParticipantId: string
): PolicyRequirements | null {
  const delegationInfo = extractDelegationConstraints(offer);
  
  if (!delegationInfo.hasDelegationConstraints) {
    return null;
  }

  // Extract properties from catalog offer
  const { resourceType, resourceIdentifier, licence } = extractIsharePropertiesFromOffer(offer);

  return {
    expectedAuthorizationRegistry: consumerParticipantId,
    expectedParticipant: consumerParticipantId,
    requiredResourceType: resourceType || undefined,
    requiredResourceIdentifier: resourceIdentifier || undefined,
    requiredActions: ["odrl:use"],
    requiredLicence: licence || undefined,
  };
}

/**
 * Extract iSHARE properties for UI display
 * Exported for use in UI components to show property status
 */
export function extractIshareProperties(offer: CatalogOffer): {
  entitledParty: string | null;
  resourceType: string | null;
  resourceIdentifier: string | null;
  licence: string | null;
} {
  return extractIsharePropertiesFromOffer(offer);
}

/**
 * Extract provider participant ID from offer
 */
export function extractProviderParticipantId(offer: CatalogOffer): string | undefined {
  const primaryPolicy = offer.policies[0];
  return primaryPolicy?.assigner;
}

/**
 * Check if offer has participant registry constraints (membership checks)
 */
export function hasParticipantRegistryConstraints(offer: CatalogOffer): boolean {
  const allConstraints = offer.policies.flatMap((policy) => policy.constraints);
  return allConstraints.some(
    (c) => c.type === "participant_registry" || c.type === "dataspace_agreement"
  );
}

/**
 * Extract participant IDs from offer (provider and any mentioned participants)
 */
export function extractParticipantIds(offer: CatalogOffer): string[] {
  const ids = new Set<string>();
  
  // Add provider (assigner)
  const providerId = extractProviderParticipantId(offer);
  if (providerId) {
    ids.add(providerId);
  }
  
  // Add entitled party if present
  if (offer.entitledParty) {
    ids.add(offer.entitledParty);
  }
  
  return Array.from(ids);
}

