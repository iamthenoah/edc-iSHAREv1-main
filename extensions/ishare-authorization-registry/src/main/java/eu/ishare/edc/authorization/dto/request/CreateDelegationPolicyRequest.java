package eu.ishare.edc.authorization.dto.request;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

/**
 * Request model for creating delegation policy in the iSHARE authorization registry.
 * 
 * <p>This request creates a new delegation policy that grants the specified access subject
 * permission to access a resource. The policy issuer must have the authority to create
 * delegations in the authorization registry.
 * 
 * <p>The delegation policy defines:
 * <ul>
 *   <li>Who is granting access (policyIssuer)</li>
 *   <li>Who is receiving access (accessSubject)</li>
 *   <li>What resource is being accessed (resourceType and resourceIdentifier)</li>
 *   <li>What actions are permitted (actions)</li>
 *   <li>When the delegation is valid (notBefore and notOnOrAfter)</li>
 *   <li>How deep the delegation chain can go (maxDelegationDepth)</li>
 *   <li>What licenses apply (licences)</li>
 * </ul>
 * 
 * <p>Example usage:
 * <pre>{@code
 * var request = new CreateDelegationPolicyRequest(
 *     "EU.EORI.ATNEXYOTESTPA0",           // Policy issuer
 *     "EU.EORI.ATNEXYOTESTPA1",           // Access subject
 *     "fhir:Observation",                  // Resource type
 *     "GEN-2025-0001",                     // Resource identifier
 *     List.of("odrl:use"),                 // Actions
 *     null,                                 // notBefore (defaults to now)
 *     null,                                 // notOnOrAfter (defaults to 1 year)
 *     null,                                 // maxDelegationDepth (defaults to 1)
 *     List.of("ISHARE.0001")                 // licences (required)
 * );
 * }</pre>
 *
 * @param policyIssuer The iSHARE party ID (EORI identifier) of the party creating the delegation
 * @param accessSubject The iSHARE party ID (EORI identifier) of the party being granted access
 * @param resourceType The type of resource being accessed (e.g., "fhir:Observation")
 * @param resourceIdentifier The unique identifier of the specific resource
 * @param actions List of permitted actions (e.g., ["odrl:use", "odrl:read"])
 * @param notBefore Unix timestamp (seconds) for when the delegation becomes valid (optional, defaults to current time)
 * @param notOnOrAfter Unix timestamp (seconds) for when the delegation expires (optional, defaults to 1 year from now)
 * @param maxDelegationDepth Maximum depth of the delegation chain (optional, defaults to 1)
 * @param licences List of license identifiers that apply to this delegation (required, cannot be null or empty)
 */
@Schema(description = "Request for creating delegation policy in the authorization registry")
public record CreateDelegationPolicyRequest(
        @JsonProperty("policyIssuer")
        @Schema(description = "The policy issuer's iSHARE party ID (EORI identifier) - the party creating the delegation", required = true)
        String policyIssuer,

        @JsonProperty("accessSubject")
        @Schema(description = "The access subject's iSHARE party ID (EORI identifier) - the party being granted access", required = true)
        String accessSubject,

        @JsonProperty("resourceType")
        @Schema(description = "The type of resource being accessed", required = true)
        String resourceType,

        @JsonProperty("resourceIdentifier")
        @Schema(description = "The identifier of the resource being accessed", required = true)
        String resourceIdentifier,

        @JsonProperty("actions")
        @Schema(description = "List of actions to permit (e.g., ['odrl:use'])", required = true)
        List<String> actions,

        @JsonProperty("notBefore")
        @Schema(description = "Unix timestamp for validity start (optional, defaults to current time)")
        Long notBefore,

        @JsonProperty("notOnOrAfter")
        @Schema(description = "Unix timestamp for validity end (optional, defaults to 1 year from now)")
        Long notOnOrAfter,

        @JsonProperty("maxDelegationDepth")
        @Schema(description = "Maximum delegation chain depth (optional, defaults to 1)")
        Integer maxDelegationDepth,

        @JsonProperty("licences")
        @Schema(description = "List of associated licence identifiers (required, cannot be null or empty)", required = true)
        List<String> licences
) {
    @JsonCreator
    public CreateDelegationPolicyRequest {
        // Compact constructor for record
    }
}
