package eu.ishare.edc.authorization.dto.response;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import eu.ishare.edc.authorization.domain.PolicySet;
import eu.ishare.edc.authorization.domain.Target;

import java.util.List;

/**
 * DTO representing the delegation evidence returned by the iSHARE Authorization Registry.
 * Maps the nested JSON structure of the delegation evidence payload.
 * Reuses domain models from the domain package.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record DelegationEvidenceResponse(
        @JsonProperty("notBefore") Long notBefore,
        @JsonProperty("notOnOrAfter") Long notOnOrAfter,
        @JsonProperty("policyIssuer") String policyIssuer,
        @JsonProperty("target") Target target,
        @JsonProperty("policySets") List<PolicySet> policySets
) {
    @JsonCreator
    public DelegationEvidenceResponse {
        // Default constructor is necessary for Jackson deserialization
    }
}
