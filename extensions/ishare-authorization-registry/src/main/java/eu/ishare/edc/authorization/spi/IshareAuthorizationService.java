package eu.ishare.edc.authorization.spi;

import eu.ishare.edc.authorization.dto.response.DelegationEvidenceInfo;
import eu.ishare.edc.authorization.result.VerificationResult;
import eu.ishare.oauth2.client.util.Result;

import java.util.List;

/**
 * Service interface for interacting with the iSHARE Authorization Registry.
 * Provides methods to verify delegation evidence for authorization decisions.
 */
public interface IshareAuthorizationService {

    /**
     * Verifies that delegation evidence contains the required licence.
     * Checks if the access subject has been granted permission for the specified licence
     * in the delegation evidence from the authorization registry.
     *
     * @param policyIssuer The policy issuer identifier
     * @param accessSubject The access subject identifier
     * @param resourceType The resource type
     * @param resourceIdentifier The resource identifier for the delegation request
     * @param licenceId The licence identifier to verify in the response
     * @return Verification result wrapped in a Result
     */
    Result<VerificationResult> verifyDelegationEvidenceLicence(String policyIssuer, String accessSubject, String resourceType, String resourceIdentifier, String licenceId);

    /**
     * Verifies that delegation evidence is from the expected authorization registry.
     * Checks if the delegation evidence was issued by the specified authorization registry.
     *
     * @param policyIssuer The policy issuer identifier
     * @param accessSubject The access subject identifier
     * @param resourceType The resource type
     * @param resourceIdentifier The resource identifier
     * @param registryId The authorization registry identifier to verify
     * @return Verification result wrapped in a Result
     */
    Result<VerificationResult> verifyDelegationEvidenceRegistry(String policyIssuer, String accessSubject, String resourceType, String resourceIdentifier, String registryId);

    /**
     * Retrieves delegation evidence from the authorization registry.
     * Queries the authorization registry for delegation evidence without performing verification.
     *
     * @param policyIssuer The policy issuer identifier
     * @param accessSubject The access subject identifier
     * @param resourceType The resource type
     * @param resourceIdentifier The resource identifier
     * @return DelegationEvidenceInfo wrapped in a Result
     */
    Result<DelegationEvidenceInfo> getDelegationEvidence(String policyIssuer, String accessSubject, String resourceType, String resourceIdentifier);

    /**
     * Creates a delegation policy in the authorization registry.
     * Registers a new delegation policy that grants the access subject permission to access the specified resource.
     *
     * @param policyIssuer The policy issuer identifier (party creating the delegation)
     * @param accessSubject The access subject identifier (party being granted access)
     * @param resourceType The resource type
     * @param resourceIdentifier The resource identifier
     * @param actions List of actions to permit (e.g., ["odrl:use"])
     * @param notBefore Unix timestamp for validity start (optional, null for immediate)
     * @param notOnOrAfter Unix timestamp for validity end (optional, null for default)
     * @param maxDelegationDepth Maximum delegation chain depth (optional, null for default)
     * @param licences List of associated licence identifiers (optional, null for none)
     * @return Policy token wrapped in a Result
     */
    Result<String> createDelegationPolicy(
            String policyIssuer,
            String accessSubject,
            String resourceType,
            String resourceIdentifier,
            List<String> actions,
            Long notBefore,
            Long notOnOrAfter,
            Integer maxDelegationDepth,
            List<String> licences
    );

    /**
     * Checks if the authorization service is available and properly configured.
     *
     * @return True if available, false otherwise
     */
    boolean isAvailable();
}
