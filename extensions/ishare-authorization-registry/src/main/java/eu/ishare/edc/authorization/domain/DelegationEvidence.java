package eu.ishare.edc.authorization.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Represents the delegation evidence section of an iSHARE delegation token.
 * Contains the authorization policies and their constraints.
 */
public record DelegationEvidence(
        @JsonProperty("notBefore") Long notBefore,
        @JsonProperty("notOnOrAfter") Long notOnOrAfter,
        @JsonProperty("policyIssuer") String policyIssuer,
        @JsonProperty("target") Target target,
        @JsonProperty("policySets") List<PolicySet> policySets) {

    @JsonCreator
    public DelegationEvidence(
            @JsonProperty("notBefore") Long notBefore,
            @JsonProperty("notOnOrAfter") Long notOnOrAfter,
            @JsonProperty("policyIssuer") String policyIssuer,
            @JsonProperty("target") Target target,
            @JsonProperty("policySets") List<PolicySet> policySets) {
        this.notBefore = notBefore;
        this.notOnOrAfter = notOnOrAfter;
        this.policyIssuer = policyIssuer;
        this.target = target;
        this.policySets = policySets != null ? List.copyOf(policySets) : List.of();
    }

    /**
     * Checks if the delegation evidence is currently valid based on time constraints.
     *
     * @return true if the evidence is valid, false otherwise
     */
    public boolean isTimeValid() {
        long currentTime = System.currentTimeMillis() / 1000;
        
        if (notBefore != null && currentTime < notBefore) {
            return false;
        }
        
        if (notOnOrAfter != null && currentTime >= notOnOrAfter) {
            return false;
        }
        
        return true;
    }

    @Override
    public String toString() {
        return "DelegationEvidence{" +
                "notBefore=" + notBefore +
                ", notOnOrAfter=" + notOnOrAfter +
                ", policyIssuer='" + policyIssuer + '\'' +
                ", target=" + target +
                ", policySets=" + policySets +
                '}';
    }
}
