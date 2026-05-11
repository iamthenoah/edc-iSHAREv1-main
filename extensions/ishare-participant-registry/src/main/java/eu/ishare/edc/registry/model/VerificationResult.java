package eu.ishare.edc.registry.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.jetbrains.annotations.NotNull;

import java.time.Instant;

/**
 * Represents the result of a participant verification (membership, role, agreement).
 * Contains information about whether the verification passed and associated metadata.
 */
public record VerificationResult(
        @JsonProperty("isValid") boolean isValid,
        @JsonProperty("participantId") String participantId,
        @JsonProperty("status") String status,
        @JsonProperty("verifiedAt") Instant verifiedAt,
        @JsonProperty("errorMessage") String errorMessage) {

    @JsonCreator
    public VerificationResult {
    }

    /**
     * Creates a successful verification result.
     *
     * @param isValid       whether the verification passed
     * @param participantId the participant identifier
     * @param status        the verification status
     * @return the verification result
     */
    public static VerificationResult success(boolean isValid, String participantId, String status) {
        return new VerificationResult(isValid, participantId, status, Instant.now(), null);
    }

    /**
     * Creates a failed verification result.
     *
     * @param participantId the participant identifier
     * @param errorMessage  the error message
     * @return the verification result
     */
    public static VerificationResult failure(String participantId, String errorMessage) {
        return new VerificationResult(false, participantId, "ERROR", Instant.now(), errorMessage);
    }

    @Override
    public boolean isValid() {
        return isValid;
    }

    @Override
    public String participantId() {
        return participantId;
    }

    @Override
    public String status() {
        return status;
    }

    @Override
    public Instant verifiedAt() {
        return verifiedAt;
    }

    @Override
    public String errorMessage() {
        return errorMessage;
    }

    @Override
    public @NotNull String toString() {
        return "VerificationResult{" +
                "isValid=" + isValid +
                ", participantId='" + participantId + '\'' +
                ", status='" + status + '\'' +
                ", verifiedAt=" + verifiedAt +
                ", errorMessage='" + errorMessage + '\'' +
                '}';
    }
}
