package eu.ishare.edc.authorization.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Represents the complete JWT payload containing iSHARE delegation evidence.
 * This includes standard JWT claims and the delegation evidence structure.
 */
public record DelegationToken(
        @JsonProperty("iss") String issuer,
        @JsonProperty("sub") String subject,
        @JsonProperty("jti") String jwtId,
        @JsonProperty("iat") Long issuedAt,
        @JsonProperty("exp") Long expiresAt,
        @JsonProperty("aud") String audience,
        @JsonProperty("delegationEvidence") DelegationEvidence delegationEvidence) {

    @JsonCreator
    public DelegationToken(
            @JsonProperty("iss") String issuer,
            @JsonProperty("sub") String subject,
            @JsonProperty("jti") String jwtId,
            @JsonProperty("iat") Long issuedAt,
            @JsonProperty("exp") Long expiresAt,
            @JsonProperty("aud") String audience,
            @JsonProperty("delegationEvidence") DelegationEvidence delegationEvidence) {
        this.issuer = issuer;
        this.subject = subject;
        this.jwtId = jwtId;
        this.issuedAt = issuedAt;
        this.expiresAt = expiresAt;
        this.audience = audience;
        this.delegationEvidence = delegationEvidence;
    }

    /**
     * Checks if the delegation token has expired.
     *
     * @return true if the token has expired, false otherwise
     */
    public boolean isExpired() {
        if (expiresAt == null) {
            return true;
        }
        return System.currentTimeMillis() / 1000 > expiresAt;
    }

    @Override
    public String toString() {
        return "DelegationToken{" +
                "issuer='" + issuer + '\'' +
                ", subject='" + subject + '\'' +
                ", jwtId='" + jwtId + '\'' +
                ", issuedAt=" + issuedAt +
                ", expiresAt=" + expiresAt +
                ", audience='" + audience + '\'' +
                ", delegationEvidence=" + delegationEvidence +
                '}';
    }
}
