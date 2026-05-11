package eu.ishare.edc.authorization.config;

import eu.ishare.edc.common.config.IshareBaseRegistryConfig;

/**
 * Configuration holder for the iSHARE Authorization Registry extension.
 */
public class IshareAuthorizationRegistryConfig extends IshareBaseRegistryConfig {

    private String baseUrl;

    public IshareAuthorizationRegistryConfig() {
        super();
    }

    private IshareAuthorizationRegistryConfig(Builder builder) {
        super(builder);
        this.baseUrl = builder.baseUrl;
    }

    public static Builder builder() {
        return new Builder();
    }

    public String getBaseUrl() {
        return baseUrl;
    }

    public void setBaseUrl(String baseUrl) {
        this.baseUrl = baseUrl;
    }

    /**
     * Get the full delegation endpoint URL.
     *
     * @return base URL + /delegation
     */
    public String getDelegationEndpoint() {
        return baseUrl + "/delegation";
    }

    /**
     * Get the full policy endpoint URL.
     *
     * @return base URL + /policy
     */
    public String getPolicyEndpoint() {
        return baseUrl + "/policy";
    }

    @Override
    public void validate() {
        validateOauthConfig();
        if (baseUrl == null || baseUrl.trim().isEmpty()) {
            throw new IllegalArgumentException("ishare.authorization.base.url must be configured");
        }
    }

    public static class Builder extends IshareBaseRegistryConfig.Builder<Builder> {
        private String baseUrl;

        @Override
        protected Builder self() {
            return this;
        }

        public Builder baseUrl(String baseUrl) {
            this.baseUrl = baseUrl;
            return this;
        }

        @Override
        public IshareAuthorizationRegistryConfig build() {
            return new IshareAuthorizationRegistryConfig(this);
        }
    }
}
