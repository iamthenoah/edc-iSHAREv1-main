package eu.ishare.oauth2.client.assertion;

import eu.ishare.oauth2.client.spi.ClientAssertionException;
import eu.ishare.oauth2.client.spi.ClientAssertionProvider;
import eu.ishare.oauth2.client.token.TokenCache;

import java.security.PrivateKey;
import java.time.Instant;

/**
 * Service class for managing OAuth 2.0 client assertions. This service provides high-level
 * operations for creating and managing client assertions, including caching and validation.
 */
public class ClientAssertionService {

    private final ClientAssertionProvider assertionProvider;
    private final TokenCache tokenCache;

    /** Creates a new ClientAssertionService with the default assertion provider. */
    public ClientAssertionService() {
        this(new ClientAssertionBuilder(), new TokenCache());
    }

    /**
     * Creates a new ClientAssertionService with the specified assertion provider.
     *
     * @param assertionProvider The assertion provider to use
     */
    public ClientAssertionService(ClientAssertionProvider assertionProvider) {
        this(assertionProvider, new TokenCache());
    }

    /**
     * Creates a new ClientAssertionService with the specified assertion provider and token cache.
     *
     * @param assertionProvider The assertion provider to use
     * @param tokenCache The token cache to use
     */
    public ClientAssertionService(
            ClientAssertionProvider assertionProvider, TokenCache tokenCache) {
        this.assertionProvider = assertionProvider;
        this.tokenCache = tokenCache;
    }

    /**
     * Creates a client assertion using the provided configuration.
     *
     * @param config The OAuth configuration
     * @return The signed JWT client assertion
     * @throws ClientAssertionException if assertion creation fails
     */
    public String createClientAssertion(OauthConfig config) throws ClientAssertionException {
        return assertionProvider.createClientAssertion(config);
    }

    /**
     * Creates a client assertion with the specified parameters.
     *
     * @param clientId The OAuth client identifier
     * @param audience The intended audience (typically the token endpoint URL)
     * @param issuer The issuer identifier (typically the client ID)
     * @param privateKey The private key used for signing the assertion
     * @param algorithm The signing algorithm (e.g., "RS256", "RS384", "RS512")
     * @param ttlSeconds Time-to-live in seconds from now
     * @return The signed JWT client assertion
     * @throws ClientAssertionException if assertion creation fails
     */
    public String createClientAssertion(
            String clientId,
            String audience,
            String issuer,
            PrivateKey privateKey,
            String algorithm,
            int ttlSeconds)
            throws ClientAssertionException {
        return assertionProvider.createClientAssertion(
                clientId, audience, issuer, privateKey, algorithm, ttlSeconds);
    }

    /**
     * Creates a client assertion with custom timing.
     *
     * @param clientId The OAuth client identifier
     * @param audience The intended audience (typically the token endpoint URL)
     * @param issuer The issuer identifier (typically the client ID)
     * @param privateKey The private key used for signing the assertion
     * @param algorithm The signing algorithm (e.g., "RS256", "RS384", "RS512")
     * @param issuedAt The time when the assertion was issued
     * @param expiresAt The time when the assertion expires
     * @return The signed JWT client assertion
     * @throws ClientAssertionException if assertion creation fails
     */
    public String createClientAssertion(
            String clientId,
            String audience,
            String issuer,
            PrivateKey privateKey,
            String algorithm,
            Instant issuedAt,
            Instant expiresAt)
            throws ClientAssertionException {
        return assertionProvider.createClientAssertion(
                clientId, audience, issuer, privateKey, algorithm, issuedAt, expiresAt);
    }

    /**
     * Validates a client assertion configuration.
     *
     * @param config The OAuth configuration to validate
     * @throws ClientAssertionException if the configuration is invalid
     */
    public void validateConfiguration(OauthConfig config) throws ClientAssertionException {
        try {
            config.validate();
        } catch (IllegalArgumentException e) {
            throw new ClientAssertionException("Invalid configuration: " + e.getMessage(), e);
        }
    }

    /**
     * Gets the token cache used by this service.
     *
     * @return The token cache
     */
    public TokenCache getTokenCache() {
        return tokenCache;
    }

    /** Clears the token cache. */
    public void clearCache() {
        tokenCache.clear();
    }

    /**
     * Gets cache statistics.
     *
     * @return Cache statistics as a string
     */
    public String getCacheStats() {
        return tokenCache.getStats();
    }
}
