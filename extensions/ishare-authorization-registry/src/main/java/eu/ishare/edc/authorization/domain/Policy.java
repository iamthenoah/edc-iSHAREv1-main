package eu.ishare.edc.authorization.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Represents a policy within a policy set, containing rules and target resources.
 */
public record Policy(
        @JsonProperty("target") PolicyTarget target,
        @JsonProperty("rules") List<Rule> rules) {

    @JsonCreator
    public Policy(
            @JsonProperty("target") PolicyTarget target,
            @JsonProperty("rules") List<Rule> rules) {
        this.target = target;
        this.rules = rules != null ? List.copyOf(rules) : List.of();
    }

    @Override
    public String toString() {
        return "Policy{" +
                "target=" + target +
                ", rules=" + rules +
                '}';
    }
}
