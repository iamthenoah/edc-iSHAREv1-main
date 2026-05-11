package eu.ishare.edc.authorization.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Represents the target of a policy, specifying resources and actions.
 */
public record PolicyTarget(
        @JsonProperty("resource") Resource resource,
        @JsonProperty("actions") List<String> actions) {

    @JsonCreator
    public PolicyTarget(
            @JsonProperty("resource") Resource resource,
            @JsonProperty("actions") List<String> actions) {
        this.resource = resource;
        this.actions = actions != null ? List.copyOf(actions) : List.of();
    }

    @Override
    public String toString() {
        return "PolicyTarget{" +
                "resource=" + resource +
                ", actions=" + actions +
                '}';
    }
}
