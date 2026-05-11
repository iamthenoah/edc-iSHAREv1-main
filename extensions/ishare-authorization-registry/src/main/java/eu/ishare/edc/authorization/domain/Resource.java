package eu.ishare.edc.authorization.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Represents a resource with its type, identifiers, and attributes.
 */
public record Resource(
        @JsonProperty("type") String type,
        @JsonProperty("identifiers") List<String> identifiers,
        @JsonProperty("attributes") List<String> attributes) {

    @JsonCreator
    public Resource(
            @JsonProperty("type") String type,
            @JsonProperty("identifiers") List<String> identifiers,
            @JsonProperty("attributes") List<String> attributes) {
        this.type = type;
        this.identifiers = identifiers != null ? List.copyOf(identifiers) : List.of();
        this.attributes = attributes != null ? List.copyOf(attributes) : List.of();
    }

    @Override
    public String toString() {
        return "Resource{" +
                "type='" + type + '\'' +
                ", identifiers=" + identifiers +
                ", attributes=" + attributes +
                '}';
    }
}
