package eu.ishare.oauth2.client.token;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;
import java.util.Map;

/**
 * Represents an OAuth 2.0 token response from an authorization server. This class encapsulates the
 * standard OAuth 2.0 token response fields as defined in RFC 6749.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class TokenResponse {

    @JsonProperty("access_token")
    private String accessToken;

    @JsonProperty("token_type")
    private String tokenType;

    @JsonProperty("expires_in")
    private Long expiresIn;

    @JsonProperty("scope")
    private String scope;

    @JsonProperty("refresh_token")
    private String refreshToken;

    private Map<String, Object> additionalFields;

    private Instant issuedAt;
    private Instant expiresAt;

    /** Default constructor for JSON deserialization. */
    public TokenResponse() {
        this.issuedAt = Instant.now();
    }

    /**
     * Constructor with required fields.
     *
     * @param accessToken The access token
     * @param tokenType The token type (typically "Bearer")
     * @param expiresIn The expiration time in seconds
     */
    public TokenResponse(String accessToken, String tokenType, Long expiresIn) {
        this();
        this.accessToken = accessToken;
        this.tokenType = tokenType;
        this.expiresIn = expiresIn;
        this.expiresAt = expiresIn != null ? issuedAt.plusSeconds(expiresIn) : null;
    }

    /**
     * Gets the access token.
     *
     * @return The access token
     */
    public String getAccessToken() {
        return accessToken;
    }

    /**
     * Sets the access token.
     *
     * @param accessToken The access token
     */
    public void setAccessToken(String accessToken) {
        this.accessToken = accessToken;
    }

    /**
     * Gets the token type.
     *
     * @return The token type
     */
    public String getTokenType() {
        return tokenType;
    }

    /**
     * Sets the token type.
     *
     * @param tokenType The token type
     */
    public void setTokenType(String tokenType) {
        this.tokenType = tokenType;
    }

    /**
     * Gets the expiration time in seconds.
     *
     * @return The expiration time in seconds
     */
    public Long getExpiresIn() {
        return expiresIn;
    }

    /**
     * Sets the expiration time in seconds.
     *
     * @param expiresIn The expiration time in seconds
     */
    public void setExpiresIn(Long expiresIn) {
        this.expiresIn = expiresIn;
        if (issuedAt != null && expiresIn != null) {
            this.expiresAt = issuedAt.plusSeconds(expiresIn);
        }
    }

    /**
     * Gets the scope.
     *
     * @return The scope
     */
    public String getScope() {
        return scope;
    }

    /**
     * Sets the scope.
     *
     * @param scope The scope
     */
    public void setScope(String scope) {
        this.scope = scope;
    }

    /**
     * Gets the refresh token.
     *
     * @return The refresh token
     */
    public String getRefreshToken() {
        return refreshToken;
    }

    /**
     * Sets the refresh token.
     *
     * @param refreshToken The refresh token
     */
    public void setRefreshToken(String refreshToken) {
        this.refreshToken = refreshToken;
    }

    /**
     * Gets additional fields from the response.
     *
     * @return Map of additional fields
     */
    public Map<String, Object> getAdditionalFields() {
        return additionalFields;
    }

    /**
     * Sets additional fields from the response.
     *
     * @param additionalFields Map of additional fields
     */
    public void setAdditionalFields(Map<String, Object> additionalFields) {
        this.additionalFields = additionalFields;
    }

    /**
     * Captures any unknown JSON properties into the additionalFields map to preserve provider-specific
     * fields (e.g., error diagnostics) without breaking deserialization.
     *
     * @param name The JSON field name
     * @param value The JSON field value
     */
    @JsonAnySetter
    public void putAdditionalField(String name, Object value) {
        if (this.additionalFields == null) {
            // Lazy init to avoid allocating map when not needed
            this.additionalFields = new java.util.HashMap<>();
        }
        this.additionalFields.put(name, value);
    }

    /**
     * Gets the time when the token was issued.
     *
     * @return The issued time
     */
    public Instant getIssuedAt() {
        return issuedAt;
    }

    /**
     * Sets the time when the token was issued.
     *
     * @param issuedAt The issued time
     */
    public void setIssuedAt(Instant issuedAt) {
        this.issuedAt = issuedAt;
        if (expiresIn != null) {
            this.expiresAt = issuedAt.plusSeconds(expiresIn);
        }
    }

    /**
     * Gets the time when the token expires.
     *
     * @return The expiration time
     */
    public Instant getExpiresAt() {
        return expiresAt;
    }

    /**
     * Sets the time when the token expires.
     *
     * @param expiresAt The expiration time
     */
    public void setExpiresAt(Instant expiresAt) {
        this.expiresAt = expiresAt;
    }

    /**
     * Checks if the token is expired.
     *
     * @return true if the token is expired, false otherwise
     */
    public boolean isExpired() {
        return expiresAt != null && Instant.now().isAfter(expiresAt);
    }

    /**
     * Checks if the token will expire within the given number of seconds.
     *
     * @param secondsBeforeExpiry The number of seconds before expiry to check
     * @return true if the token will expire within the given time, false otherwise
     */
    public boolean willExpireWithin(int secondsBeforeExpiry) {
        if (expiresAt == null) {
            return false;
        }
        return Instant.now().plusSeconds(secondsBeforeExpiry).isAfter(expiresAt);
    }

    /**
     * Gets the authorization header value for this token.
     *
     * @return The authorization header value (e.g., "Bearer access_token")
     */
    public String getAuthorizationHeader() {
        if (accessToken == null) {
            return null;
        }
        String type = tokenType != null ? tokenType : "Bearer";
        return type + " " + accessToken;
    }

    @Override
    public String toString() {
        return "TokenResponse{" +
                "accessToken='" +
                (accessToken != null ? "[REDACTED]" : null) +
                '\'' +
                ", tokenType='" +
                tokenType +
                '\'' +
                ", expiresIn=" +
                expiresIn +
                ", scope='" +
                scope +
                '\'' +
                ", refreshToken='" +
                (refreshToken != null ? "[REDACTED]" : null) +
                '\'' +
                ", issuedAt=" +
                issuedAt +
                ", expiresAt=" +
                expiresAt +
                ", additionalFields=" +
                additionalFields +
                '}';
    }
}
