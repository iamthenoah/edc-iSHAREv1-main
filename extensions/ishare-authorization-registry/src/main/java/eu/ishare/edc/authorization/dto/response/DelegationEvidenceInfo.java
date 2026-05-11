package eu.ishare.edc.authorization.dto.response;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import eu.ishare.edc.authorization.domain.DelegationEvidence;
import eu.ishare.edc.authorization.domain.DelegationToken;

/**
 * Represents delegation evidence information for API responses.
 * Contains the delegation token details in a structured format.
 */
public record DelegationEvidenceInfo(
        @JsonProperty("issuer") String issuer,
        @JsonProperty("subject") String subject,
        @JsonProperty("jwtId") String jwtId,
        @JsonProperty("issuedAt") Long issuedAt,
        @JsonProperty("expiresAt") Long expiresAt,
        @JsonProperty("audience") String audience,
        @JsonProperty("delegationEvidence") DelegationEvidence delegationEvidence) {

    @JsonCreator
    public DelegationEvidenceInfo(
            @JsonProperty("issuer") String issuer,
            @JsonProperty("subject") String subject,
            @JsonProperty("jwtId") String jwtId,
            @JsonProperty("issuedAt") Long issuedAt,
            @JsonProperty("expiresAt") Long expiresAt,
            @JsonProperty("audience") String audience,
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
     * Creates a DelegationEvidenceInfo from a DelegationToken.
     *
     * @param token the delegation token to convert
     * @return the delegation evidence info
     */
    public static DelegationEvidenceInfo from(DelegationToken token) {
        return new DelegationEvidenceInfo(
                token.issuer(),
                token.subject(),
                token.jwtId(),
                token.issuedAt(),
                token.expiresAt(),
                token.audience(),
                token.delegationEvidence()
        );
    }

    @Override
    public String toString() {
        return "DelegationEvidenceInfo{" +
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
