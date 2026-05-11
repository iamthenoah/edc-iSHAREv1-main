package eu.ishare.edc.authorization.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Represents a rule within a policy, defining the effect (Permit/Deny).
 */
public record Rule(
        @JsonProperty("effect") String effect) {

    @JsonCreator
    public Rule(@JsonProperty("effect") String effect) {
        this.effect = effect;
    }

    /**
     * Checks if the rule has a Permit effect.
     *
     * @return true if the effect is "Permit", false otherwise
     */
    public boolean isPermit() {
        return "Permit".equalsIgnoreCase(effect);
    }

    /**
     * Checks if the rule has a Deny effect.
     *
     * @return true if the effect is "Deny", false otherwise
     */
    public boolean isDeny() {
        return "Deny".equalsIgnoreCase(effect);
    }

    @Override
    public String toString() {
        return "Rule{" +
                "effect='" + effect + '\'' +
                '}';
    }
}
