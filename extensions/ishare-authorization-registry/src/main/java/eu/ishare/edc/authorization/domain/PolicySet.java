package eu.ishare.edc.authorization.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Represents a policy set in delegation evidence, containing policies and their constraints.
 */
public record PolicySet(
        @JsonProperty("maxDelegationDepth") Integer maxDelegationDepth,
        @JsonProperty("target") PolicySetTarget target,
        @JsonProperty("policies") List<Policy> policies) {

    @JsonCreator
    public PolicySet(
            @JsonProperty("maxDelegationDepth") Integer maxDelegationDepth,
            @JsonProperty("target") PolicySetTarget target,
            @JsonProperty("policies") List<Policy> policies) {
        this.maxDelegationDepth = maxDelegationDepth;
        this.target = target;
        this.policies = policies != null ? List.copyOf(policies) : List.of();
    }

    @Override
    public String toString() {
        return "PolicySet{" +
                "maxDelegationDepth=" + maxDelegationDepth +
                ", target=" + target +
                ", policies=" + policies +
                '}';
    }
}
