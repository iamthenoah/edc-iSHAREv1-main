package eu.ishare.edc.authorization.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Represents the target of a policy set, specifying resource and environmental constraints.
 */
public record PolicySetTarget(
        @JsonProperty("resource") Resource resource,
        @JsonProperty("environment") Environment environment) {

    @JsonCreator
    public PolicySetTarget(
            @JsonProperty("resource") Resource resource,
            @JsonProperty("environment") Environment environment) {
        this.resource = resource;
        this.environment = environment;
    }

    /**
     * Represents environmental constraints for a policy set.
     */
    public record Environment(
            @JsonProperty("licenses") List<String> licenses) {

        @JsonCreator
        public Environment(@JsonProperty("licenses") List<String> licenses) {
            this.licenses = licenses != null ? List.copyOf(licenses) : List.of();
        }

        @Override
        public String toString() {
            return "Environment{" +
                    "licenses=" + licenses +
                    '}';
        }
    }

    @Override
    public String toString() {
        return "PolicySetTarget{" +
                "resource=" + resource +
                ", environment=" + environment +
                '}';
    }
}
