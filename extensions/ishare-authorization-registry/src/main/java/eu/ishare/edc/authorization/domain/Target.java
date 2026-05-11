package eu.ishare.edc.authorization.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Represents a target in delegation evidence, specifying the access subject.
 */
public record Target(
        @JsonProperty("accessSubject") String accessSubject) {

    @JsonCreator
    public Target(@JsonProperty("accessSubject") String accessSubject) {
        this.accessSubject = accessSubject;
    }

    @Override
    public String toString() {
        return "Target{" +
                "accessSubject='" + accessSubject + '\'' +
                '}';
    }
}
