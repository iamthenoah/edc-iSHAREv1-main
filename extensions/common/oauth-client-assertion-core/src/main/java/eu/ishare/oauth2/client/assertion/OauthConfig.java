package eu.ishare.oauth2.client.assertion;

import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Configuration class for OAuth 2.0 client assertion authentication. This class encapsulates all
 * the necessary configuration parameters for creating client assertions and obtaining access
 * tokens.
 */
public class OauthConfig {

    private final String clientId;
    private final String tokenEndpoint;
    private final String audience;
    private final String issuer;
    private final PrivateKey privateKey;
    private final String algorithm;
    private final int ttlSeconds;
    private final String scope;
    private final String grantType;
    private final List<X509Certificate> certificateChain;
    private final Map<String, String> additionalParams;

    private OauthConfig(Builder builder) {
        this.clientId = builder.clientId;
        this.tokenEndpoint = builder.tokenEndpoint;
        this.audience = builder.audience;
        this.issuer = builder.issuer;
        this.privateKey = builder.privateKey;
        this.algorithm = builder.algorithm;
        this.ttlSeconds = builder.ttlSeconds;
        this.scope = builder.scope;
        this.grantType = builder.grantType;
        this.certificateChain = builder.certificateChain != null ? List.copyOf(builder.certificateChain) : null;
        this.additionalParams = new HashMap<>(builder.additionalParams);
    }

    /**
     * Gets the OAuth client identifier.
     *
     * @return The client ID
     */
    public String getClientId() {
        return clientId;
    }

    /**
     * Gets the OAuth token endpoint URL.
     *
     * @return The token endpoint URL
     */
    public String getTokenEndpoint() {
        return tokenEndpoint;
    }

    /**
     * Gets the audience for the client assertion.
     *
     * @return The audience
     */
    public String getAudience() {
        return audience;
    }

    /**
     * Gets the issuer for the client assertion.
     *
     * @return The issuer
     */
    public String getIssuer() {
        return issuer;
    }

    /**
     * Gets the private key for signing the client assertion.
     *
     * @return The private key
     */
    public PrivateKey getPrivateKey() {
        return privateKey;
    }

    /**
     * Gets the signing algorithm for the client assertion.
     *
     * @return The algorithm (e.g., "RS256", "RS384", "RS512")
     */
    public String getAlgorithm() {
        return algorithm;
    }

    /**
     * Gets the time-to-live for the client assertion in seconds.
     *
     * @return The TTL in seconds
     */
    public int getTtlSeconds() {
        return ttlSeconds;
    }

    /**
     * Gets the requested scope.
     *
     * @return The scope
     */
    public String getScope() {
        return scope;
    }

    /**
     * Gets the grant type.
     *
     * @return The grant type
     */
    public String getGrantType() {
        return grantType;
    }

    /**
     * Gets the X.509 certificate chain for the JWT header.
     *
     * @return The list of certificates
     */
    public List<X509Certificate> getCertificateChain() {
        return certificateChain;
    }

    /**
     * Gets additional parameters for the token request.
     *
     * @return Map of additional parameters
     */
    public Map<String, String> getAdditionalParams() {
        return new HashMap<>(additionalParams);
    }

    /**
     * Validates the configuration.
     *
     * @throws IllegalArgumentException if the configuration is invalid
     */
    public void validate() {
        if (clientId == null || clientId.trim().isEmpty()) {
            throw new IllegalArgumentException("Client ID is required");
        }
        if (tokenEndpoint == null || tokenEndpoint.trim().isEmpty()) {
            throw new IllegalArgumentException("Token endpoint is required");
        }
        if (audience == null || audience.trim().isEmpty()) {
            throw new IllegalArgumentException("Audience is required");
        }
        if (issuer == null || issuer.trim().isEmpty()) {
            throw new IllegalArgumentException("Issuer is required");
        }
        if (privateKey == null) {
            throw new IllegalArgumentException("Private key is required");
        }
        if (algorithm == null || algorithm.trim().isEmpty()) {
            throw new IllegalArgumentException("Algorithm is required");
        }
        if (ttlSeconds <= 0) {
            throw new IllegalArgumentException("TTL must be positive");
        }
        if (grantType == null || grantType.trim().isEmpty()) {
            throw new IllegalArgumentException("Grant type is required");
        }
    }

    /** Builder class for creating OAuthConfig instances. */
    public static class Builder {
        private String clientId;
        private String tokenEndpoint;
        private String audience;
        private String issuer;
        private PrivateKey privateKey;
        private String algorithm = "RS256";
        private int ttlSeconds = 30;
        private String scope;
        private String grantType = "client_credentials";
        private List<X509Certificate> certificateChain;
        private Map<String, String> additionalParams = new HashMap<>();

        /**
         * Sets the OAuth client identifier.
         *
         * @param clientId The client ID
         * @return This builder instance
         */
        public Builder clientId(String clientId) {
            this.clientId = clientId;
            return this;
        }

        /**
         * Sets the OAuth token endpoint URL.
         *
         * @param tokenEndpoint The token endpoint URL
         * @return This builder instance
         */
        public Builder tokenEndpoint(String tokenEndpoint) {
            this.tokenEndpoint = tokenEndpoint;
            return this;
        }

        /**
         * Sets the audience for the client assertion.
         *
         * @param audience The audience
         * @return This builder instance
         */
        public Builder audience(String audience) {
            this.audience = audience;
            return this;
        }

        /**
         * Sets the issuer for the client assertion.
         *
         * @param issuer The issuer
         * @return This builder instance
         */
        public Builder issuer(String issuer) {
            this.issuer = issuer;
            return this;
        }

        /**
         * Sets the private key for signing the client assertion.
         *
         * @param privateKey The private key
         * @return This builder instance
         */
        public Builder privateKey(PrivateKey privateKey) {
            this.privateKey = privateKey;
            return this;
        }

        /**
         * Sets the signing algorithm for the client assertion.
         *
         * @param algorithm The algorithm (e.g., "RS256", "RS384", "RS512")
         * @return This builder instance
         */
        public Builder algorithm(String algorithm) {
            this.algorithm = algorithm;
            return this;
        }

        /**
         * Sets the time-to-live for the client assertion in seconds.
         *
         * @param ttlSeconds The TTL in seconds
         * @return This builder instance
         */
        public Builder ttlSeconds(int ttlSeconds) {
            this.ttlSeconds = ttlSeconds;
            return this;
        }

        /**
         * Sets the requested scope.
         *
         * @param scope The scope
         * @return This builder instance
         */
        public Builder scope(String scope) {
            this.scope = scope;
            return this;
        }

        /**
         * Sets the grant type.
         *
         * @param grantType The grant type
         * @return This builder instance
         */
        public Builder grantType(String grantType) {
            this.grantType = grantType;
            return this;
        }

        /**
         * Sets the X.509 certificate chain used for x5c header. The encoding to base64 DER will
         * be handled by the business logic.
         *
         * @param certificateChain The certificate chain
         * @return This builder instance
         */
        public Builder certificateChain(List<X509Certificate> certificateChain) {
            this.certificateChain = certificateChain;
            return this;
        }

        /**
         * Adds an additional parameter for the token request.
         *
         * @param key The parameter key
         * @param value The parameter value
         * @return This builder instance
         */
        public Builder additionalParam(String key, String value) {
            this.additionalParams.put(key, value);
            return this;
        }

        /**
         * Sets additional parameters for the token request.
         *
         * @param additionalParams Map of additional parameters
         * @return This builder instance
         */
        public Builder additionalParams(Map<String, String> additionalParams) {
            this.additionalParams = new HashMap<>(additionalParams);
            return this;
        }

        /**
         * Builds the OAuthConfig instance.
         *
         * @return The configured OAuthConfig instance
         * @throws IllegalArgumentException if required fields are missing
         */
        public OauthConfig build() {
            OauthConfig config = new OauthConfig(this);
            config.validate();
            return config;
        }
    }

    /**
     * Creates a new builder instance.
     *
     * @return A new builder instance
     */
    public static Builder builder() {
        return new Builder();
    }

    @Override
    public String toString() {
        return "OAuthConfig{" +
                "clientId='" +
                clientId +
                '\'' +
                ", tokenEndpoint='" +
                tokenEndpoint +
                '\'' +
                ", audience='" +
                audience +
                '\'' +
                ", issuer='" +
                issuer +
                '\'' +
                ", algorithm='" +
                algorithm +
                '\'' +
                ", ttlSeconds=" +
                ttlSeconds +
                ", scope='" +
                scope +
                '\'' +
                ", grantType='" +
                grantType +
                '\'' +
                ", additionalParams=" +
                additionalParams +
                '}';
    }
}
