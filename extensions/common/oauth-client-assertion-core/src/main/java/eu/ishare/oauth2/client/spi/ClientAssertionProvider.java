package eu.ishare.oauth2.client.spi;

import eu.ishare.oauth2.client.assertion.OauthConfig;

import java.security.PrivateKey;
import java.time.Instant;

/**
 * Provider interface for creating OAuth 2.0 client assertions. This interface abstracts the
 * creation of JWT-based client assertions used in OAuth 2.0 client credentials flow.
 */
public interface ClientAssertionProvider {

    /**
     * Creates a client assertion JWT for the given configuration.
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
    String createClientAssertion(
            String clientId,
            String audience,
            String issuer,
            PrivateKey privateKey,
            String algorithm,
            Instant issuedAt,
            Instant expiresAt)
            throws ClientAssertionException;

    /**
     * Creates a client assertion JWT with default timing (issued now, expires in specified
     * seconds).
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
    String createClientAssertion(
            String clientId,
            String audience,
            String issuer,
            PrivateKey privateKey,
            String algorithm,
            int ttlSeconds)
            throws ClientAssertionException;

    /**
     * Creates a client assertion using the provided configuration object.
     * Default implementation delegates to the parameterized method; implementations
     * can override to support additional fields (e.g., certificate chain).
     *
     * @param config The OAuth configuration
     * @return The signed JWT client assertion
     * @throws ClientAssertionException if assertion creation fails
     */
    default String createClientAssertion(OauthConfig config) throws ClientAssertionException {
        return createClientAssertion(
                config.getClientId(),
                config.getAudience(),
                config.getIssuer(),
                config.getPrivateKey(),
                config.getAlgorithm(),
                config.getTtlSeconds());
    }
}
