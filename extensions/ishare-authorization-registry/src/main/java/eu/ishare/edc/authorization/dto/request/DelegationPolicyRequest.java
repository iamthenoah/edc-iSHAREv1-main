package eu.ishare.edc.authorization.dto.request;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import eu.ishare.edc.authorization.domain.DelegationEvidence;

/**
 * Represents the complete request structure for creating a delegation policy in the iSHARE Authorization Registry.
 * This is the root object that wraps the delegation evidence.
 */
public record DelegationPolicyRequest(
        @JsonProperty("delegationEvidence") DelegationEvidence delegationEvidence) {

    @JsonCreator
    public DelegationPolicyRequest(@JsonProperty("delegationEvidence") DelegationEvidence delegationEvidence) {
        this.delegationEvidence = delegationEvidence;
    }

    @Override
    public String toString() {
        return "DelegationPolicyRequest{" +
                "delegationEvidence=" + delegationEvidence +
                '}';
    }
}
