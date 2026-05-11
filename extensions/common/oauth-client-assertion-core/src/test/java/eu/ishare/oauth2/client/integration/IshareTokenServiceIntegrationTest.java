package eu.ishare.oauth2.client.integration;

import eu.ishare.oauth2.client.assertion.OauthConfig;
import eu.ishare.oauth2.client.token.TokenService;
import eu.ishare.oauth2.client.utils.VaultIntegrationTestHelper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

import java.security.PrivateKey;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Integration test for iSHARE OAuth2 client assertion authentication against real endpoints.
 * This test validates the complete authentication flow with actual iSHARE services.
 *
 * <p>To run this test, you need:
 * <ul>
 *   <li>Real iSHARE test credentials (participant certificate and private key)</li>
 *   <li>Network access to iSHARE test environment</li>
 *   <li>System property: -Drun.integration.tests=true</li>
 * </ul>
 *
 * <p>Test execution:
 * <pre>
 * ./gradlew :extensions:common:oauth-client-assertion-core:integrationTest
 * # or
 * ./gradlew :extensions:common:oauth-client-assertion-core:test -Drun.integration.tests=true
 * </pre>
 */
@Tag("integration")
class IshareTokenServiceIntegrationTest {
    private TokenService tokenService;
    private VaultIntegrationTestHelper vaultHelper;
    private PrivateKey privateKey;
    private java.security.cert.X509Certificate certificate;
    private String participantId;
    private String participantRegistryAudience;
    private String participantRegistryTokenEndpoint;


    @BeforeEach
    void setUp() {
        tokenService = new TokenService();
        vaultHelper = new VaultIntegrationTestHelper();

        participantId = vaultHelper.getConfigProperty("ishare.test.participant.pa0.id");
        participantRegistryAudience = vaultHelper.getConfigProperty("ishare.test.participant.registry.participant.id");
        participantRegistryTokenEndpoint = vaultHelper.getConfigProperty("ishare.test.participant.registry.token.endpoint");

        assumeTrue(vaultHelper.isVaultHealthy(),
                "HashiCorp Vault must be running and accessible for integration tests. Start with: docker-compose up vault -d");

        var keyAlias = vaultHelper.getPrivateKeyAlias("pa0");
        if (keyAlias != null) {
            privateKey = vaultHelper.resolvePrivateKey(keyAlias);
        }

        var certAlias = vaultHelper.getCertificateAlias("pa0");
        if (certAlias != null) {
            certificate = vaultHelper.resolveCertificate(certAlias);
        }

        if (privateKey == null || certificate == null) {
            throw new RuntimeException("No private key or certificate found in Vault.");
        }
    }

    @AfterEach
    void tearDown() {
        if (vaultHelper != null) {
            vaultHelper.close();
        }
    }

    @Test
    void should_obtain_access_token_from_ishare_participant_registry() {
        var config = OauthConfig.builder()
                .clientId(participantId)
                .audience(participantRegistryAudience)
                .tokenEndpoint(participantRegistryTokenEndpoint)
                .issuer(participantId)
                .privateKey(privateKey)
                .algorithm(vaultHelper.getConfigProperty("ishare.jwt.algorithm", "RS256"))
                .ttlSeconds(Integer.parseInt(vaultHelper.getConfigProperty("ishare.jwt.ttl.seconds", "30")))
                .scope(vaultHelper.getConfigProperty("ishare.oauth.scope", "iSHARE"))
                .grantType(vaultHelper.getConfigProperty("ishare.oauth.grant.type", "client_credentials"))
                .certificateChain(Collections.singletonList(certificate))
                .build();

        var result = tokenService.obtainAccessToken(config);

        assertThat(result)
                .describedAs("TokenService.obtainAccessToken() should return a non-null result")
                .isNotNull();

        assertThat(result.succeeded())
                .isTrue();

        var tokenResponse = result.getContent();

        assertThat(tokenResponse.getAccessToken())
                .isNotNull()
                .isNotEmpty()
                .describedAs("Access token should be a valid JWT")
                .matches("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+");

        assertThat(tokenResponse.getTokenType())
                .isEqualToIgnoringCase("Bearer");

        assertThat(tokenResponse.getExpiresIn())
                .isGreaterThan(0);
    }

    @Test
    void should_demonstrate_token_caching() {
        var config = OauthConfig.builder()
                .clientId(participantId)
                .audience(participantRegistryAudience)
                .tokenEndpoint(participantRegistryTokenEndpoint)
                .issuer(participantId)
                .privateKey(privateKey)
                .algorithm(vaultHelper.getConfigProperty("ishare.jwt.algorithm", "RS256"))
                .ttlSeconds(Integer.parseInt(vaultHelper.getConfigProperty("ishare.jwt.ttl.seconds", "30")))
                .scope(vaultHelper.getConfigProperty("ishare.oauth.scope", "iSHARE"))
                .grantType(vaultHelper.getConfigProperty("ishare.oauth.grant.type", "client_credentials"))
                .certificateChain(certificate != null ? List.of(certificate) : null)
                .build();

        var firstResult = tokenService.obtainAccessToken(config);
        var secondResult = tokenService.obtainAccessToken(config);

        assertThat(firstResult.succeeded())
                .describedAs("Both requests should have same success/failure status")
                .isEqualTo(secondResult.succeeded());

        if (firstResult.succeeded() && secondResult.succeeded()) {
            // If both succeed, they should return the same cached token
            assertThat(secondResult.getContent().getAccessToken())
                    .describedAs("Second request should return cached token")
                    .isEqualTo(firstResult.getContent().getAccessToken());
        }

        String cacheStats = tokenService.getCacheStats();

        assertThat(cacheStats)
                .isNotNull()
                .isNotEmpty();
    }
}
