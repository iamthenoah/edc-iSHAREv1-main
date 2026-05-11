package eu.ishare.edc.authorization.dto.request;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Request model for delegation evidence retrieval.
 */
@Schema(description = "Request for retrieving delegation evidence from the authorization registry")
public record DelegationEvidenceRequest(
        @JsonProperty("policyIssuer")
        @Schema(description = "The policy issuer's iSHARE party ID (EORI identifier)", required = true)
        String policyIssuer,

        @JsonProperty("accessSubject")
        @Schema(description = "The access subject's iSHARE party ID (EORI identifier, optional, defaults to requesting participant's party ID)")
        String accessSubject,

        @JsonProperty("resourceType")
        @Schema(description = "The type of resource being accessed", required = true)
        String resourceType,

        @JsonProperty("resourceIdentifier")
        @Schema(description = "The identifier of the resource being accessed", required = true)
        String resourceIdentifier
) {
    @JsonCreator
    public DelegationEvidenceRequest {
        // Compact constructor for record
    }
}
