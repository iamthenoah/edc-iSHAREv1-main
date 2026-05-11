package eu.ishare.oauth2.client.assertion;

import eu.ishare.oauth2.client.jwt.JwtBuilder;
import eu.ishare.oauth2.client.spi.ClientAssertionException;
import eu.ishare.oauth2.client.spi.ClientAssertionProvider;

import java.security.PrivateKey;
import java.time.Instant;
import java.util.UUID;

/**
 * Builder class for creating OAuth 2.0 client assertions. This class implements the
 * ClientAssertionProvider interface and provides a fluent API for constructing JWT-based client
 * assertions according to RFC 7523 (JSON Web Token (JWT) Profile for OAuth 2.0 Client
 * Authentication).
 */
public class ClientAssertionBuilder implements ClientAssertionProvider {

    @Override
    public String createClientAssertion(
            String clientId,
            String audience,
            String issuer,
            PrivateKey privateKey,
            String algorithm,
            Instant issuedAt,
            Instant expiresAt)
            throws ClientAssertionException {

        validateClientAssertionParameters(clientId, audience, issuer, privateKey, algorithm, null);

        try {
            return JwtBuilder.create()
                    .issuer(issuer)
                    .subject(clientId)
                    .audience(audience)
                    .issuedAt(issuedAt)
                    .notBefore(issuedAt)
                    .expiresAt(expiresAt)
                    .jwtId(UUID.randomUUID().toString())
                    .claim("client_id", clientId)
                    .algorithm(algorithm)
                    .privateKey(privateKey)
                    .build();
        } catch (Exception e) {
            throw new ClientAssertionException(
                    "Failed to create client assertion: " + e.getMessage(), e);
        }
    }

    @Override
    public String createClientAssertion(
            String clientId,
            String audience,
            String issuer,
            PrivateKey privateKey,
            String algorithm,
            int ttlSeconds)
            throws ClientAssertionException {
        validateClientAssertionParameters(
                clientId, audience, issuer, privateKey, algorithm, ttlSeconds);

        Instant now = Instant.now();
        return createClientAssertion(
                clientId,
                audience,
                issuer,
                privateKey,
                algorithm,
                now,
                now.plusSeconds(ttlSeconds));
    }

    /**
     * Creates a client assertion using the provided OAuth configuration.
     *
     * @param config The OAuth configuration
     * @return The signed JWT client assertion
     * @throws ClientAssertionException if assertion creation fails
     */
    public String createClientAssertion(OauthConfig config) throws ClientAssertionException {
        try {
            return JwtBuilder.create()
                    .issuer(config.getIssuer())
                    .subject(config.getClientId())
                    .audience(config.getAudience())
                    .issuedAtNow()
                    .notBeforeNow()
                    .expiresIn(config.getTtlSeconds())
                    .jwtId(UUID.randomUUID().toString())
                    .claim("client_id", config.getClientId())
                    .algorithm(config.getAlgorithm())
                    .privateKey(config.getPrivateKey())
                    .certificateChain(config.getCertificateChain())
                    .build();
        } catch (Exception e) {
            throw new ClientAssertionException(
                    "Failed to create client assertion: " + e.getMessage(), e);
        }
    }

    /**
     * Creates a client assertion with custom claims.
     *
     * @param clientId The OAuth client identifier
     * @param audience The intended audience (typically the token endpoint URL)
     * @param issuer The issuer identifier (typically the client ID)
     * @param privateKey The private key used for signing the assertion
     * @param algorithm The signing algorithm (e.g., "RS256", "RS384", "RS512")
     * @param ttlSeconds Time-to-live in seconds from now
     * @param customClaims Additional custom claims to include
     * @return The signed JWT client assertion
     * @throws ClientAssertionException if assertion creation fails
     */
    public String createClientAssertion(
            String clientId,
            String audience,
            String issuer,
            PrivateKey privateKey,
            String algorithm,
            int ttlSeconds,
            java.util.Map<String, Object> customClaims)
            throws ClientAssertionException {
        return createClientAssertion(
                clientId, audience, issuer, privateKey, algorithm, ttlSeconds, customClaims, null);
    }

    /**
     * Creates a client assertion with custom claims and certificate chain.
     *
     * @param clientId The OAuth client identifier
     * @param audience The intended audience (typically the token endpoint URL)
     * @param issuer The issuer identifier (typically the client ID)
     * @param privateKey The private key used for signing the assertion
     * @param algorithm The signing algorithm (e.g., "RS256", "RS384", "RS512")
     * @param ttlSeconds Time-to-live in seconds from now
     * @param customClaims Additional custom claims to include
     * @param certificateChain The list of certificates for x5c header
     * @return The signed JWT client assertion
     * @throws ClientAssertionException if assertion creation fails
     */
    public String createClientAssertion(
            String clientId,
            String audience,
            String issuer,
            PrivateKey privateKey,
            String algorithm,
            int ttlSeconds,
            java.util.Map<String, Object> customClaims,
            java.util.List<java.security.cert.X509Certificate> certificateChain)
            throws ClientAssertionException {
        validateClientAssertionParameters(
                clientId, audience, issuer, privateKey, algorithm, ttlSeconds, certificateChain);

        try {
            JwtBuilder builder =
                    JwtBuilder.create()
                            .issuer(issuer)
                            .subject(clientId)
                            .audience(audience)
                            .issuedAtNow()
                            .notBeforeNow()
                            .expiresIn(ttlSeconds)
                            .jwtId(UUID.randomUUID().toString())
                            .claim("client_id", clientId)
                            .algorithm(algorithm)
                            .privateKey(privateKey)
                            .certificateChain(certificateChain);

            if (customClaims != null && !customClaims.isEmpty()) {
                builder.claims(customClaims);
            }

            return builder.build();
        } catch (Exception e) {
            throw new ClientAssertionException(
                    "Failed to create client assertion: " + e.getMessage(), e);
        }
    }

    /**
     * Validates the parameters for client assertion creation.
     *
     * @param clientId The client identifier
     * @param audience The audience
     * @param issuer The issuer
     * @param privateKey The private key
     * @param algorithm The signing algorithm
     * @param ttlSeconds The time-to-live in seconds (if applicable, pass null to skip TTL
     *     validation)
     * @throws ClientAssertionException if any validation fails
     */
    private void validateClientAssertionParameters(
            String clientId,
            String audience,
            String issuer,
            PrivateKey privateKey,
            String algorithm,
            Integer ttlSeconds)
            throws ClientAssertionException {
        validateClientAssertionParameters(clientId, audience, issuer, privateKey, algorithm, ttlSeconds, null);
    }

    /**
     * Validates the parameters for client assertion creation.
     *
     * @param clientId The client identifier
     * @param audience The audience
     * @param issuer The issuer
     * @param privateKey The private key
     * @param algorithm The signing algorithm
     * @param ttlSeconds The time-to-live in seconds (if applicable, pass null to skip TTL
     *     validation)
     * @param certificateChain The certificate chain (optional)
     * @throws ClientAssertionException if any validation fails
     */
    private void validateClientAssertionParameters(
            String clientId,
            String audience,
            String issuer,
            PrivateKey privateKey,
            String algorithm,
            Integer ttlSeconds,
            java.util.List<java.security.cert.X509Certificate> certificateChain)
            throws ClientAssertionException {
        if (clientId == null || clientId.trim().isEmpty()) {
            throw new ClientAssertionException("Client ID is required for client assertions");
        }
        if (audience == null || audience.trim().isEmpty()) {
            throw new ClientAssertionException("Audience is required for client assertions");
        }
        if (issuer == null || issuer.trim().isEmpty()) {
            throw new ClientAssertionException("Issuer is required for client assertions");
        }
        if (privateKey == null) {
            throw new ClientAssertionException("Private key is required for client assertions");
        }
        if (algorithm == null || algorithm.trim().isEmpty()) {
            throw new ClientAssertionException("Algorithm is required for client assertions");
        }
        if (ttlSeconds != null && ttlSeconds <= 0) {
            throw new ClientAssertionException(
                    "TTL seconds must be positive for client assertions, got: " + ttlSeconds);
        }
        if (certificateChain != null && certificateChain.isEmpty()) {
            throw new ClientAssertionException("Certificate chain cannot be empty if provided");
        }
    }

    /**
     * Creates a new ClientAssertionBuilder instance.
     *
     * @return A new ClientAssertionBuilder instance
     */
    public static ClientAssertionBuilder create() {
        return new ClientAssertionBuilder();
    }
}
