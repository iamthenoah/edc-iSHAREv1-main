package eu.ishare.edc.authorization.result;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;

/**
 * Represents the result of an authorization verification (licence, registry).
 * Contains information about whether the verification passed and associated metadata.
 */
public record VerificationResult(
        @JsonProperty("isValid") boolean isValid,
        @JsonProperty("message") String message,
        @JsonProperty("tokenIssuer") String tokenIssuer,
        @JsonProperty("accessSubject") String accessSubject,
        @JsonProperty("policyIssuer") String policyIssuer,
        @JsonProperty("verifiedAt") Instant verifiedAt) {

    @JsonCreator
    public VerificationResult(
            @JsonProperty("isValid") boolean isValid,
            @JsonProperty("message") String message,
            @JsonProperty("tokenIssuer") String tokenIssuer,
            @JsonProperty("accessSubject") String accessSubject,
            @JsonProperty("policyIssuer") String policyIssuer,
            @JsonProperty("verifiedAt") Instant verifiedAt) {
        this.isValid = isValid;
        this.message = message;
        this.tokenIssuer = tokenIssuer;
        this.accessSubject = accessSubject;
        this.policyIssuer = policyIssuer;
        this.verifiedAt = verifiedAt;
    }

    /**
     * Creates a verification result with the current timestamp.
     *
     * @param isValid       whether the verification passed
     * @param message       the verification message or error message
     * @param tokenIssuer   the issuer (iss claim) from the JWT token
     * @param accessSubject the access subject identifier (e.g., EU.EORI.NLEXAMPLE)
     * @param policyIssuer  the policy issuer from the delegation evidence
     */
    public VerificationResult(boolean isValid, String message, String tokenIssuer, String accessSubject, String policyIssuer) {
        this(isValid, message, tokenIssuer, accessSubject, policyIssuer, Instant.now());
    }

    /**
     * Creates a successful verification result.
     *
     * @param message       the verification message
     * @param tokenIssuer   the issuer from the JWT token
     * @param accessSubject the access subject identifier
     * @param policyIssuer  the policy issuer from the delegation evidence
     * @return the verification result
     */
    public static VerificationResult success(String message, String tokenIssuer, String accessSubject, String policyIssuer) {
        return new VerificationResult(true, message, tokenIssuer, accessSubject, policyIssuer);
    }

    /**
     * Creates a failed verification result.
     *
     * @param message       the error message
     * @param tokenIssuer   the issuer from the JWT token (may be null)
     * @param accessSubject the access subject identifier
     * @param policyIssuer  the policy issuer from the delegation evidence (may be null)
     * @return the verification result
     */
    public static VerificationResult failure(String message, String tokenIssuer, String accessSubject, String policyIssuer) {
        return new VerificationResult(false, message, tokenIssuer, accessSubject, policyIssuer);
    }

    @Override
    public String toString() {
        return "VerificationResult{" +
                "isValid=" + isValid +
                ", message='" + message + '\'' +
                ", tokenIssuer='" + tokenIssuer + '\'' +
                ", accessSubject='" + accessSubject + '\'' +
                ", policyIssuer='" + policyIssuer + '\'' +
                ", verifiedAt=" + verifiedAt +
                '}';
    }
}
