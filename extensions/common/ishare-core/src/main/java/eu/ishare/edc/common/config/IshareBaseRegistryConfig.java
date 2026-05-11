package eu.ishare.edc.common.config;

import eu.ishare.oauth2.client.assertion.OauthConfig;
import eu.ishare.oauth2.client.config.IshareOauthConfig;

import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

/**
 * Shared configuration for iSHARE registry style extensions. Provides common OAuth
 * and vault-related settings that can be reused by specific registry integrations.
 */
public abstract class IshareBaseRegistryConfig extends IshareOauthConfig {

    private int timeoutSeconds;
    private String privateKeyAlias;
    private String certificateAlias;
    private PrivateKey privateKey;
    private List<X509Certificate> certificateChain;

    protected IshareBaseRegistryConfig() {
        this.timeoutSeconds = 30;
    }

    protected IshareBaseRegistryConfig(Builder<?> builder) {
        super(builder);
        this.timeoutSeconds = builder.timeoutSeconds != 0 ? builder.timeoutSeconds : 30;
        this.privateKeyAlias = builder.privateKeyAlias;
        this.certificateAlias = builder.certificateAlias;
        this.privateKey = builder.privateKey;
        this.certificateChain = builder.certificateChain != null ? List.copyOf(builder.certificateChain) : null;
    }

    public int getTimeoutSeconds() {
        return timeoutSeconds;
    }

    public String getPrivateKeyAlias() {
        return privateKeyAlias;
    }

    public String getCertificateAlias() {
        return certificateAlias;
    }

    public PrivateKey getPrivateKey() {
        return privateKey;
    }

    public void setPrivateKey(PrivateKey privateKey) {
        this.privateKey = privateKey;
    }

    public List<X509Certificate> getCertificateChain() {
        return certificateChain;
    }

    public void setCertificateChain(List<X509Certificate> certificateChain) {
        this.certificateChain = certificateChain != null ? List.copyOf(certificateChain) : null;
    }

    public void setTimeoutSeconds(int timeoutSeconds) {
        this.timeoutSeconds = timeoutSeconds;
    }

    public void setPrivateKeyAlias(String privateKeyAlias) {
        this.privateKeyAlias = privateKeyAlias;
    }

    public void setCertificateAlias(String certificateAlias) {
        this.certificateAlias = certificateAlias;
    }

    @Override
    public OauthConfig.Builder createOauthConfigBuilder() {
        return super.createOauthConfigBuilder()
                .privateKey(privateKey)
                .certificateChain(certificateChain);
    }

    @Override
    public void validateOauthConfig() {
        super.validateOauthConfig();
        if (privateKeyAlias == null || privateKeyAlias.trim().isEmpty()) {
            throw new IllegalArgumentException("Private key alias must be configured");
        }
        if (certificateAlias == null || certificateAlias.trim().isEmpty()) {
            throw new IllegalArgumentException("Certificate alias must be configured");
        }
        if (privateKey == null) {
            throw new IllegalArgumentException("Private key must be loaded from alias");
        }
        if (certificateChain == null || certificateChain.isEmpty()) {
            throw new IllegalArgumentException("Certificate chain must be loaded from alias");
        }
        if (timeoutSeconds <= 0) {
            throw new IllegalArgumentException("Timeout seconds must be positive");
        }
    }

    public abstract void validate();

    public abstract static class Builder<T extends Builder<T>> extends IshareOauthConfig.Builder {
        private int timeoutSeconds;
        private String privateKeyAlias;
        private String certificateAlias;
        private PrivateKey privateKey;
        private List<X509Certificate> certificateChain;

        protected abstract T self();

        @Override
        public T clientId(String clientId) {
            super.clientId(clientId);
            return self();
        }

        @Override
        public T audience(String audience) {
            super.audience(audience);
            return self();
        }

        @Override
        public T tokenEndpoint(String tokenEndpoint) {
            super.tokenEndpoint(tokenEndpoint);
            return self();
        }

        @Override
        public T algorithm(String algorithm) {
            super.algorithm(algorithm);
            return self();
        }

        @Override
        public T ttlSeconds(int ttlSeconds) {
            super.ttlSeconds(ttlSeconds);
            return self();
        }

        @Override
        public T scope(String scope) {
            super.scope(scope);
            return self();
        }

        @Override
        public T grantType(String grantType) {
            super.grantType(grantType);
            return self();
        }

        public T timeoutSeconds(int timeoutSeconds) {
            this.timeoutSeconds = timeoutSeconds;
            return self();
        }

        public T privateKeyAlias(String privateKeyAlias) {
            this.privateKeyAlias = privateKeyAlias;
            return self();
        }

        public T certificateAlias(String certificateAlias) {
            this.certificateAlias = certificateAlias;
            return self();
        }

        public T privateKey(PrivateKey privateKey) {
            this.privateKey = privateKey;
            return self();
        }

        public T certificateChain(List<X509Certificate> certificateChain) {
            this.certificateChain = certificateChain;
            return self();
        }
    }
}
