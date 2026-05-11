package eu.ishare.oauth2.client.assertion;

import eu.ishare.oauth2.client.spi.ClientAssertionException;
import eu.ishare.oauth2.client.utils.TestHelper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.security.PrivateKey;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Unit tests for ClientAssertionBuilder class. */
class ClientAssertionBuilderTest {

    private PrivateKey privateKey;
    private String clientId;
    private String audience;
    private String issuer;
    private String algorithm;

    @BeforeEach
    void setUp() {
        var testHelper = new TestHelper();
        this.privateKey = testHelper.generateTestPrivateKey();
        this.clientId = "test-client";
        this.audience = "https://example.com/token";
        this.issuer = "test-client";
        this.algorithm = "RS256";
    }

    @Test
    void should_create_client_assertion_with_basic_params() throws ClientAssertionException {
        String assertion =
                ClientAssertionBuilder.create()
                        .createClientAssertion(
                                clientId, audience, issuer, privateKey, algorithm, 30);

        assertThat(assertion)
                .isNotNull()
                .contains(".")
                .satisfies(jwt -> assertThat(jwt.split("\\.")).hasSize(3));
    }

    @Test
    void should_create_client_assertion_with_custom_timing() throws ClientAssertionException {
        Instant now = Instant.now();
        Instant expiresAt = now.plusSeconds(60);

        String assertion =
                ClientAssertionBuilder.create()
                        .createClientAssertion(
                                clientId, audience, issuer, privateKey, algorithm, now, expiresAt);

        assertThat(assertion)
                .isNotNull()
                .contains(".")
                .satisfies(jwt -> assertThat(jwt.split("\\.")).hasSize(3));
    }

    @Test
    void should_create_client_assertion_with_oauth_config() throws ClientAssertionException {
        OauthConfig config =
                OauthConfig.builder()
                        .clientId(clientId)
                        .tokenEndpoint("https://example.com/token")
                        .audience(audience)
                        .issuer(issuer)
                        .privateKey(privateKey)
                        .algorithm(algorithm)
                        .ttlSeconds(30)
                        .build();

        String assertion = ClientAssertionBuilder.create().createClientAssertion(config);

        assertThat(assertion)
                .isNotNull()
                .contains(".")
                .satisfies(jwt -> assertThat(jwt.split("\\.")).hasSize(3));
    }

    @Test
    void should_create_client_assertion_with_custom_claims() throws ClientAssertionException {
        Map<String, Object> customClaims = new HashMap<>();
        customClaims.put("custom_claim1", "value1");
        customClaims.put("custom_claim2", 123);

        String assertion =
                ClientAssertionBuilder.create()
                        .createClientAssertion(
                                clientId,
                                audience,
                                issuer,
                                privateKey,
                                algorithm,
                                30,
                                customClaims);

        assertThat(assertion)
                .isNotNull()
                .contains(".")
                .satisfies(jwt -> assertThat(jwt.split("\\.")).hasSize(3));
    }

    @Test
    void should_handle_null_custom_claims() throws ClientAssertionException {
        String assertion =
                ClientAssertionBuilder.create()
                        .createClientAssertion(
                                clientId, audience, issuer, privateKey, algorithm, 30, null);

        assertThat(assertion)
                .isNotNull()
                .contains(".")
                .satisfies(jwt -> assertThat(jwt.split("\\.")).hasSize(3));
    }

    @Test
    void should_handle_empty_custom_claims() throws ClientAssertionException {
        Map<String, Object> emptyClaims = new HashMap<>();

        String assertion =
                ClientAssertionBuilder.create()
                        .createClientAssertion(
                                clientId, audience, issuer, privateKey, algorithm, 30, emptyClaims);

        assertThat(assertion)
                .isNotNull()
                .contains(".")
                .satisfies(jwt -> assertThat(jwt.split("\\.")).hasSize(3));
    }


    @Test
    void should_throw_exception_for_null_client_id() {
        assertThatThrownBy(
                        () ->
                                ClientAssertionBuilder.create()
                                        .createClientAssertion(
                                                null, audience, issuer, privateKey, algorithm, 30))
                .isInstanceOf(ClientAssertionException.class)
                .hasMessageContaining("Client ID is required for client assertions");
    }

    @Test
    void should_throw_exception_for_null_audience() {
        assertThatThrownBy(
                        () ->
                                ClientAssertionBuilder.create()
                                        .createClientAssertion(
                                                clientId, null, issuer, privateKey, algorithm, 30))
                .isInstanceOf(ClientAssertionException.class)
                .hasMessageContaining("Audience is required for client assertions");
    }

    @Test
    void should_throw_exception_for_null_issuer() {
        assertThatThrownBy(
                        () ->
                                ClientAssertionBuilder.create()
                                        .createClientAssertion(
                                                clientId,
                                                audience,
                                                null,
                                                privateKey,
                                                algorithm,
                                                30))
                .isInstanceOf(ClientAssertionException.class)
                .hasMessageContaining("Issuer is required for client assertions");
    }

    @Test
    void should_throw_exception_for_null_private_key() {
        assertThatThrownBy(
                        () ->
                                ClientAssertionBuilder.create()
                                        .createClientAssertion(
                                                clientId, audience, issuer, null, algorithm, 30))
                .isInstanceOf(ClientAssertionException.class)
                .hasMessageContaining("Private key is required for client assertions");
    }

    @Test
    void should_throw_exception_for_null_algorithm() {
        assertThatThrownBy(
                        () ->
                                ClientAssertionBuilder.create()
                                        .createClientAssertion(
                                                clientId, audience, issuer, privateKey, null, 30))
                .isInstanceOf(ClientAssertionException.class)
                .hasMessageContaining("Algorithm is required for client assertions");
    }

    @Test
    void should_throw_exception_for_invalid_algorithm() {
        assertThatThrownBy(
                        () ->
                                ClientAssertionBuilder.create()
                                        .createClientAssertion(
                                                clientId,
                                                audience,
                                                issuer,
                                                privateKey,
                                                "INVALID",
                                                30))
                .isInstanceOf(ClientAssertionException.class)
                .hasMessageContaining("Failed to create client assertion");
    }

    @Test
    void should_throw_exception_for_invalid_ttl() {
        assertThatThrownBy(
                        () ->
                                ClientAssertionBuilder.create()
                                        .createClientAssertion(
                                                clientId,
                                                audience,
                                                issuer,
                                                privateKey,
                                                algorithm,
                                                -1))
                .isInstanceOf(ClientAssertionException.class)
                .hasMessageContaining("TTL seconds must be positive for client assertions");
    }



}
