package eu.ishare.oauth2.client.assertion;

import eu.ishare.oauth2.client.utils.TestHelper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.security.PrivateKey;
import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Unit tests for OAuthConfig class. */
class OauthConfigTest {

    private PrivateKey privateKey;

    @BeforeEach
    void setUp() throws Exception {
        var testHelper = new TestHelper();
        this.privateKey = testHelper.generateTestPrivateKey();
    }

    @Test
    void should_create_valid_config_with_builder() {
        OauthConfig config =
                OauthConfig.builder()
                        .clientId("test-client")
                        .tokenEndpoint("https://example.com/token")
                        .audience("https://example.com/token")
                        .issuer("test-client")
                        .privateKey(privateKey)
                        .algorithm("RS256")
                        .ttlSeconds(30)
                        .scope("read write")
                        .grantType("client_credentials")
                        .build();

        assertThat(config)
                .satisfies(
                        cfg -> {
                            assertThat(cfg.getClientId()).isEqualTo("test-client");
                            assertThat(cfg.getTokenEndpoint())
                                    .isEqualTo("https://example.com/token");
                            assertThat(cfg.getAudience()).isEqualTo("https://example.com/token");
                            assertThat(cfg.getIssuer()).isEqualTo("test-client");
                            assertThat(cfg.getPrivateKey()).isEqualTo(privateKey);
                            assertThat(cfg.getAlgorithm()).isEqualTo("RS256");
                            assertThat(cfg.getTtlSeconds()).isEqualTo(30);
                            assertThat(cfg.getScope()).isEqualTo("read write");
                            assertThat(cfg.getGrantType()).isEqualTo("client_credentials");
                        });
    }

    @Test
    void should_use_default_values() {
        OauthConfig config =
                OauthConfig.builder()
                        .clientId("test-client")
                        .tokenEndpoint("https://example.com/token")
                        .audience("https://example.com/token")
                        .issuer("test-client")
                        .privateKey(privateKey)
                        .build();

        assertThat(config)
                .satisfies(
                        cfg -> {
                            assertThat(cfg.getAlgorithm()).isEqualTo("RS256");
                            assertThat(cfg.getTtlSeconds()).isEqualTo(30);
                            assertThat(cfg.getGrantType()).isEqualTo("client_credentials");
                        });
    }

    @Test
    void should_handle_additional_params() {
        Map<String, String> additionalParams = new HashMap<>();
        additionalParams.put("param1", "value1");
        additionalParams.put("param2", "value2");

        OauthConfig config =
                OauthConfig.builder()
                        .clientId("test-client")
                        .tokenEndpoint("https://example.com/token")
                        .audience("https://example.com/token")
                        .issuer("test-client")
                        .privateKey(privateKey)
                        .additionalParams(additionalParams)
                        .build();

        assertThat(config.getAdditionalParams())
                .containsEntry("param1", "value1")
                .containsEntry("param2", "value2");
    }

    @Test
    void should_handle_individual_additional_params() {
        OauthConfig config =
                OauthConfig.builder()
                        .clientId("test-client")
                        .tokenEndpoint("https://example.com/token")
                        .audience("https://example.com/token")
                        .issuer("test-client")
                        .privateKey(privateKey)
                        .additionalParam("param1", "value1")
                        .additionalParam("param2", "value2")
                        .build();

        assertThat(config.getAdditionalParams())
                .containsEntry("param1", "value1")
                .containsEntry("param2", "value2");
    }

    @Test
    void should_validate_required_fields() {
        assertThatThrownBy(() -> OauthConfig.builder().build())
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Client ID is required");

        assertThatThrownBy(() -> OauthConfig.builder().clientId("test-client").build())
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Token endpoint is required");

        assertThatThrownBy(
                        () ->
                                OauthConfig.builder()
                                        .clientId("test-client")
                                        .tokenEndpoint("https://example.com/token")
                                        .build())
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Audience is required");

        assertThatThrownBy(
                        () ->
                                OauthConfig.builder()
                                        .clientId("test-client")
                                        .tokenEndpoint("https://example.com/token")
                                        .audience("https://example.com/token")
                                        .build())
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Issuer is required");

        assertThatThrownBy(
                        () ->
                                OauthConfig.builder()
                                        .clientId("test-client")
                                        .tokenEndpoint("https://example.com/token")
                                        .audience("https://example.com/token")
                                        .issuer("test-client")
                                        .build())
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Private key is required");

        assertThatThrownBy(
                        () ->
                                OauthConfig.builder()
                                        .clientId("test-client")
                                        .tokenEndpoint("https://example.com/token")
                                        .audience("https://example.com/token")
                                        .issuer("test-client")
                                        .privateKey(privateKey)
                                        .algorithm("")
                                        .build())
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Algorithm is required");

        assertThatThrownBy(
                        () ->
                                OauthConfig.builder()
                                        .clientId("test-client")
                                        .tokenEndpoint("https://example.com/token")
                                        .audience("https://example.com/token")
                                        .issuer("test-client")
                                        .privateKey(privateKey)
                                        .ttlSeconds(0)
                                        .build())
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("TTL must be positive");

        assertThatThrownBy(
                        () ->
                                OauthConfig.builder()
                                        .clientId("test-client")
                                        .tokenEndpoint("https://example.com/token")
                                        .audience("https://example.com/token")
                                        .issuer("test-client")
                                        .privateKey(privateKey)
                                        .grantType("")
                                        .build())
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Grant type is required");
    }




}
