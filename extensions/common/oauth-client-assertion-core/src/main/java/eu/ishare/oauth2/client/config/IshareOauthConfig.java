package eu.ishare.oauth2.client.config;

import eu.ishare.oauth2.client.assertion.OauthConfig;

/**
 * Reusable configuration class for iSHARE OAuth 2.0 client assertion settings.
 * Contains all the configuration properties needed to create OAuth client assertions
 * and obtain access tokens for iSHARE services.
 *
 * This class can be extended or composed by other extensions that need OAuth authentication.
 */
public class IshareOauthConfig {

    protected String clientId;
    protected String audience;
    protected String tokenEndpoint;
    protected String algorithm;
    protected int ttlSeconds;
    protected String scope;
    protected String grantType;

    protected IshareOauthConfig(Builder builder) {
        this.clientId = builder.clientId;
        this.audience = builder.audience;
        this.tokenEndpoint = builder.tokenEndpoint;
        this.algorithm = builder.algorithm != null ? builder.algorithm : "RS256";
        this.ttlSeconds = builder.ttlSeconds != 0 ? builder.ttlSeconds : 30;
        this.scope = builder.scope != null ? builder.scope : "iSHARE";
        this.grantType = builder.grantType != null ? builder.grantType : "client_credentials";
    }

    protected IshareOauthConfig(IshareOauthConfig config) {
        this.clientId = config.clientId;
        this.audience = config.audience;
        this.tokenEndpoint = config.tokenEndpoint;
        this.algorithm = config.algorithm;
        this.ttlSeconds = config.ttlSeconds;
        this.scope = config.scope;
        this.grantType = config.grantType;
    }

    public IshareOauthConfig() {
        // Default constructor for configuration injection
    }

    public static Builder builder() {
        return new Builder();
    }

    public String getClientId() {
        return clientId;
    }

    public String getAudience() {
        return audience;
    }

    public String getTokenEndpoint() {
        return tokenEndpoint;
    }

    public String getAlgorithm() {
        return algorithm;
    }

    public int getTtlSeconds() {
        return ttlSeconds;
    }

    public String getScope() {
        return scope;
    }

    public String getGrantType() {
        return grantType;
    }

    // Setters for EDC injection
    public void setClientId(String clientId) {
        this.clientId = clientId;
    }

    public void setAudience(String audience) {
        this.audience = audience;
    }

    public void setTokenEndpoint(String tokenEndpoint) {
        this.tokenEndpoint = tokenEndpoint;
    }

    public void setAlgorithm(String algorithm) {
        this.algorithm = algorithm;
    }

    public void setTtlSeconds(int ttlSeconds) {
        this.ttlSeconds = ttlSeconds;
    }

    public void setScope(String scope) {
        this.scope = scope;
    }

    public void setGrantType(String grantType) {
        this.grantType = grantType;
    }

    public static class Builder {
        private String clientId;
        private String audience;
        private String tokenEndpoint;
        private String algorithm;
        private int ttlSeconds;
        private String scope;
        private String grantType;

        public Builder clientId(String clientId) {
            this.clientId = clientId;
            return this;
        }

        public Builder audience(String audience) {
            this.audience = audience;
            return this;
        }

        public Builder tokenEndpoint(String tokenEndpoint) {
            this.tokenEndpoint = tokenEndpoint;
            return this;
        }

        public Builder algorithm(String algorithm) {
            this.algorithm = algorithm;
            return this;
        }

        public Builder ttlSeconds(int ttlSeconds) {
            this.ttlSeconds = ttlSeconds;
            return this;
        }

        public Builder scope(String scope) {
            this.scope = scope;
            return this;
        }

        public Builder grantType(String grantType) {
            this.grantType = grantType;
            return this;
        }

        public IshareOauthConfig build() {
            return new IshareOauthConfig(this);
        }
    }

    /**
     * Creates an OauthConfig builder with the current configuration.
     * Subclasses should override this method to provide actual key/certificate loading.
     *
     * @return OauthConfig.Builder configured with this config's properties
     */
    protected OauthConfig.Builder createOauthConfigBuilder() {
        return OauthConfig.builder()
                .clientId(clientId)
                .audience(audience)
                .tokenEndpoint(tokenEndpoint)
                .issuer(clientId)
                .algorithm(algorithm)
                .scope(scope)
                .grantType(grantType)
                .ttlSeconds(ttlSeconds)
                // Note: privateKey and certificateChain need to be set by subclasses
                // as they require actual file loading
                ;
    }

    /**
     * Validates the OAuth configuration settings.
     * Subclasses can override this to add additional validation.
     *
     * @throws IllegalArgumentException if required settings are missing or invalid
     */
    public void validateOauthConfig() {
        if (clientId == null || clientId.trim().isEmpty()) {
            throw new IllegalArgumentException("OAuth client ID must be configured");
        }
        if (audience == null || audience.trim().isEmpty()) {
            throw new IllegalArgumentException("OAuth audience must be configured");
        }
        if (tokenEndpoint == null || tokenEndpoint.trim().isEmpty()) {
            throw new IllegalArgumentException("OAuth token endpoint must be configured");
        }
        if (ttlSeconds <= 0) {
            throw new IllegalArgumentException("Token TTL seconds must be positive");
        }
    }
}
