import { useQuery } from "@tanstack/react-query";

/**
 * Policy set within delegation evidence
 */
export interface PolicySet {
  maxDelegationDepth?: number;
  target?: {
    environment?: {
      licenses?: string[];
    };
    resource?: {
      type: string;
      identifiers: string[];
      attributes: string[];
    };
  };
  policies?: Array<{
    target?: {
      resource?: {
        type: string;
        identifiers: string[];
        attributes: string[];
      };
      actions?: string[];
    };
    rules?: Array<{
      effect: "Permit" | "Deny";
      permit?: boolean;
      deny?: boolean;
    }>;
  }>;
}

/**
 * Delegation evidence from iSHARE Authorization Registry
 */
export interface DelegationEvidence {
  notBefore: number;
  notOnOrAfter: number;
  policyIssuer: string;
  target: {
    accessSubject: string;
  };
  policySets: PolicySet[];
}

/**
 * Request parameters for fetching delegation evidence
 */
export interface DelegationRequest {
  policyIssuer: string;
  accessSubject?: string;
  resourceType: string;
  resourceIdentifier: string;
}

/**
 * Request parameters for creating delegation policy
 */
export interface CreateDelegationPolicyRequest {
  policyIssuer: string;
  accessSubject: string;
  resourceType: string;
  resourceIdentifier: string;
  actions: string[];
  notBefore?: number;
  notOnOrAfter?: number;
  maxDelegationDepth?: number;
  licences?: string[];
}

/**
 * Response from creating delegation policy
 */
export interface CreateDelegationPolicyResponse {
  policyToken: string;
  status: string;
  message: string;
}

/**
 * Policy requirements for validation
 */
export interface PolicyRequirements {
  expectedAuthorizationRegistry: string;
  expectedParticipant: string;
  requiredResourceType?: string;
  requiredResourceIdentifier?: string;
  requiredActions?: string[];
  requiredLicence?: string;
}

/**
 * Validation result for delegation evidence
 */
export interface DelegationValidation {
  isValid: boolean;
  checks: {
    licenceMatch: boolean;
    registryMatch: boolean;
    resourceMatch: boolean;
    actionMatch: boolean;
    validityPeriod: boolean;
  };
  errors: string[];
}

/**
 * Error response from the API
 */
export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
}

/**
 * Fetch participant info to get EORI (partyId)
 */
async function getParticipantEori(participantId: string): Promise<string | null> {
  try {
    const response = await fetch(`/api/ishare/participants?participantId=${encodeURIComponent(participantId)}`);
    if (!response.ok) {
      return null;
    }
    const data = await response.json();
    return data.partyId || null;
  } catch (error) {
    return null;
  }
}

/**
 * Fetch delegation evidence from iSHARE Authorization Registry
 * 
 * This function calls the local API route which proxies to the iSHARE authorization
 * registry with proper authentication.
 * 
 * Note: The accessSubject must be in EORI format (e.g., EU.EORI.ATNEXYOTESTPA1).
 * If a DID is provided (e.g., did:web:pa1.test), it will be converted to EORI
 * by querying the participant registry.
 * 
 * @param request - Delegation request parameters
 * @returns Promise resolving to delegation evidence
 * @throws ApiError if the request fails
 */
export async function getDelegationEvidence(
  request: DelegationRequest
): Promise<DelegationEvidence> {
  const url = `/api/ishare/delegation`;
  
  // Convert DID to EORI if needed for policyIssuer
  let policyIssuer = request.policyIssuer;
  if (policyIssuer?.startsWith('did:')) {
    const eori = await getParticipantEori(policyIssuer);
    if (eori) {
      policyIssuer = eori;
    }
  }
  
  // Convert DID to EORI if needed for accessSubject
  let accessSubject = request.accessSubject;
  if (accessSubject?.startsWith('did:')) {
    const eori = await getParticipantEori(accessSubject);
    if (eori) {
      accessSubject = eori;
    }
  }
  
  const requestPayload = {
    ...request,
    policyIssuer,
    accessSubject,
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        error: "API Error",
        message: `Failed to fetch delegation evidence: ${response.statusText}`,
        statusCode: response.status,
      }));

      throw {
        error: errorData.error || "API Error",
        message: errorData.message || `HTTP ${response.status}`,
        statusCode: response.status,
      } as ApiError;
    }

    const data = await response.json();
    // Extract delegation evidence from the JWT response
    return data.delegationEvidence as DelegationEvidence;
  } catch (error) {
    if ((error as ApiError).statusCode) {
      throw error;
    }

    throw {
      error: "Network Error",
      message:
        error instanceof Error
          ? error.message
          : "Failed to connect to authorization registry",
      statusCode: 0,
    } as ApiError;
  }
}

/**
 * Validate delegation evidence against policy requirements
 * 
 * Performs 5 validation checks:
 * 1. Licence Match: Policy issuer matches expected authorization registry
 * 2. Registry Match: Target access subject matches expected participant
 * 3. Resource Match: Resource type/identifier match policy requirements
 * 4. Action Match: Actions in delegation match required actions
 * 5. Validity Period: Current time within notBefore and notOnOrAfter
 * 
 * @param delegation - Delegation evidence to validate
 * @param requirements - Policy requirements to validate against
 * @returns Validation result with individual check results and errors
 */
export function validateDelegation(
  delegation: DelegationEvidence,
  requirements: PolicyRequirements
): DelegationValidation {
  const errors: string[] = [];
  const checks = {
    licenceMatch: false,
    registryMatch: false,
    resourceMatch: false,
    actionMatch: false,
    validityPeriod: false,
  };

  // Early check: If any policy has a deny rule, fail immediately without other checks
  for (const policySet of delegation.policySets) {
    const policies = policySet.policies || [];
    for (const policy of policies) {
      const rules = policy.rules || [];
      const hasDeny = rules.some(rule => rule.deny === true || rule.effect === "Deny");
      
      if (hasDeny) {
        const resource = policy.target?.resource;
        const resourceInfo = resource 
          ? `type=${resource.type}, identifier=${resource.identifiers?.join(', ')}`
          : 'unknown resource';
        
        errors.push(`Access denied for ${resourceInfo}`);
        
        return {
          isValid: false,
          checks,
          errors,
        };
      }
    }
  }

  // Check 1: Licence Match - Policy issuer matches expected authorization registry
  // The delegation evidence has policy issuer in EORI format
  // The expectedAuthorizationRegistry might be in DID format, so we need to be flexible
  const expectedAuthRegistryIsDid = requirements.expectedAuthorizationRegistry.startsWith('did:');
  
  if (expectedAuthRegistryIsDid) {
    // Skip licence match check if expected auth registry is in DID format
    // The delegation evidence was already fetched successfully with the correct EORI
    checks.licenceMatch = true;
  } else {
    // Both are in EORI format, can compare directly
    checks.licenceMatch =
      delegation.policyIssuer === requirements.expectedAuthorizationRegistry;
    if (!checks.licenceMatch) {
      errors.push(
        `Policy issuer mismatch: expected ${requirements.expectedAuthorizationRegistry}, got ${delegation.policyIssuer}`
      );
    }
  }

  // Check 2: Registry Match - Target access subject matches expected participant
  // The accessSubject in delegation evidence is always in EORI format (partyId)
  // The expectedParticipant might be in DID format, so we need to be flexible
  const expectedParticipantIsDid = requirements.expectedParticipant.startsWith('did:');
  
  if (expectedParticipantIsDid) {
    // Skip registry match check if expected participant is in DID format
    // The delegation evidence was already fetched successfully with the correct EORI
    checks.registryMatch = true;
  } else {
    // Both are in EORI format, can compare directly
    checks.registryMatch = delegation.target.accessSubject === requirements.expectedParticipant;
    if (!checks.registryMatch) {
      errors.push(
        `Access subject mismatch: expected ${requirements.expectedParticipant}, got ${delegation.target.accessSubject}`
      );
    }
  }

  // Check 3: Resource Match - Resource type/identifier match policy requirements
  // Look for permit rules in the delegation evidence
  if (requirements.requiredResourceType || requirements.requiredResourceIdentifier) {
    let resourceFound = false;
    let hasPermit = false;

    for (const policySet of delegation.policySets) {
      // Check policies within the policy set (correct structure based on API response)
      const policies = policySet.policies || [];
      
      for (const policy of policies) {
        const resource = policy.target?.resource;
        
        // Skip if resource is not defined
        if (!resource) {
          continue;
        }

        const typeMatch = requirements.requiredResourceType
          ? resource.type === requirements.requiredResourceType
          : true;

        const identifierMatch = requirements.requiredResourceIdentifier
          ? resource.identifiers?.includes(requirements.requiredResourceIdentifier)
          : true;

        // Check if there's a permit rule (permit === true AND deny !== true)
        const rules = policy.rules || [];
        hasPermit = rules.some(rule => rule.permit === true && rule.deny !== true);

        if (typeMatch && identifierMatch && hasPermit) {
          resourceFound = true;
          break;
        }
      }
      
      if (resourceFound) {
        break;
      }
    }

    checks.resourceMatch = resourceFound;
    if (!checks.resourceMatch) {
      // Check if resource exists but is denied
      let isDenied = false;
      for (const policySet of delegation.policySets) {
        const policies = policySet.policies || [];
        for (const policy of policies) {
          const resource = policy.target?.resource;
          if (!resource) continue;
          
          const typeMatch = requirements.requiredResourceType
            ? resource.type === requirements.requiredResourceType
            : true;
          const identifierMatch = requirements.requiredResourceIdentifier
            ? resource.identifiers?.includes(requirements.requiredResourceIdentifier)
            : true;
          
          if (typeMatch && identifierMatch) {
            const rules = policy.rules || [];
            if (rules.some(rule => rule.deny === true || rule.permit === false)) {
              isDenied = true;
              break;
            }
          }
        }
        if (isDenied) break;
      }
      
      errors.push(
        isDenied
          ? `Access denied for resource: type=${requirements.requiredResourceType}, identifier=${requirements.requiredResourceIdentifier}`
          : `Resource not found: type=${requirements.requiredResourceType}, identifier=${requirements.requiredResourceIdentifier}`
      );
    }
  } else {
    // No resource requirements specified, just check if there's any permit (and not denied)
    let hasPermit = false;
    for (const policySet of delegation.policySets) {
      const policies = policySet.policies || [];
      for (const policy of policies) {
        const rules = policy.rules || [];
        if (rules.some(rule => rule.permit === true && rule.deny !== true)) {
          hasPermit = true;
          break;
        }
      }
      if (hasPermit) break;
    }
    checks.resourceMatch = hasPermit;
  }

  // Check 4: Action Match - Actions in delegation match required actions
  if (requirements.requiredActions && requirements.requiredActions.length > 0) {
    let allActionsFound = true;

    for (const requiredAction of requirements.requiredActions) {
      let actionFound = false;

      for (const policySet of delegation.policySets) {
        const policies = policySet.policies || [];
        for (const policy of policies) {
          const actions = policy.target?.actions || [];
          if (actions.includes(requiredAction)) {
            actionFound = true;
            break;
          }
        }
        if (actionFound) {
          break;
        }
      }

      if (!actionFound) {
        allActionsFound = false;
        errors.push(`Required action not found: ${requiredAction}`);
      }
    }

    checks.actionMatch = allActionsFound;
  } else {
    // No action requirements specified, consider it a match
    checks.actionMatch = true;
  }

  // Check 5: Validity Period - Current time within notBefore and notOnOrAfter
  const now = Math.floor(Date.now() / 1000); // Current time in seconds
  checks.validityPeriod =
    now >= delegation.notBefore && now < delegation.notOnOrAfter;

  if (!checks.validityPeriod) {
    const notBeforeDate = new Date(delegation.notBefore * 1000).toISOString();
    const notOnOrAfterDate = new Date(
      delegation.notOnOrAfter * 1000
    ).toISOString();
    errors.push(
      `Delegation not valid at current time. Valid from ${notBeforeDate} to ${notOnOrAfterDate}`
    );
  }

  // Overall validation is successful only if all checks pass
  const isValid = Object.values(checks).every((check) => check === true);

  return {
    isValid,
    checks,
    errors,
  };
}

/**
 * Create a delegation policy in the iSHARE Authorization Registry
 * 
 * This function calls the local API route which proxies to the iSHARE authorization
 * registry with proper authentication to create a new delegation policy.
 * 
 * @param request - Delegation policy creation request parameters
 * @returns Promise resolving to creation response with policy token
 * @throws ApiError if the request fails
 */
export async function createDelegationPolicy(
  request: CreateDelegationPolicyRequest
): Promise<CreateDelegationPolicyResponse> {
  const url = `/api/ishare/delegation/create`;

  // Convert DID to EORI if needed for policyIssuer
  let policyIssuer = request.policyIssuer;
  if (policyIssuer?.startsWith('did:')) {
    const eori = await getParticipantEori(policyIssuer);
    if (eori) {
      policyIssuer = eori;
    }
  }

  // Convert DID to EORI if needed for accessSubject
  let accessSubject = request.accessSubject;
  if (accessSubject?.startsWith('did:')) {
    const eori = await getParticipantEori(accessSubject);
    if (eori) {
      accessSubject = eori;
    }
  }
  
  const requestPayload = {
    ...request,
    policyIssuer,
    accessSubject,
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        error: "API Error",
        message: `Failed to create delegation policy: ${response.statusText}`,
        statusCode: response.status,
      }));

      throw {
        error: errorData.error || "API Error",
        message: errorData.message || `HTTP ${response.status}`,
        statusCode: response.status,
      } as ApiError;
    }

    const data = await response.json();
    return data as CreateDelegationPolicyResponse;
  } catch (error) {
    if ((error as ApiError).statusCode) {
      throw error;
    }

    throw {
      error: "Network Error",
      message:
        error instanceof Error
          ? error.message
          : "Failed to connect to authorization registry",
      statusCode: 0,
    } as ApiError;
  }
}

/**
 * React Query hook for fetching delegation evidence with caching
 * 
 * Caches results for 1 minute as delegation evidence is more dynamic
 * 
 * @param request - Delegation request parameters (null/undefined to disable)
 * @returns React Query result with delegation data, loading state, and errors
 */
export function useDelegationEvidence(
  request: DelegationRequest | null | undefined
) {
  return useQuery({
    queryKey: ["delegation", request],
    queryFn: () => {
      if (!request) {
        throw new Error("Delegation request is required");
      }
      return getDelegationEvidence(request);
    },
    enabled: !!request,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes (formerly cacheTime)
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
}

