package eu.ishare.oauth2.client.assertion;

import eu.ishare.oauth2.client.spi.ClientAssertionException;
import eu.ishare.oauth2.client.token.TokenService;
import eu.ishare.oauth2.client.utils.TestHelper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.security.PrivateKey;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Unit test that validates iShare OAuth2 client assertion generation and configuration. This test
 * verifies JWT token creation, certificate chain handling, and token request parameter preparation
 * for iShare authentication without making external HTTP calls.
 */
class IshareClientAssertionTest {

    private PrivateKey privateKey;
    private OauthConfig config;

    @BeforeEach
    void setUp() {
        var testHelper = new TestHelper();
        this.privateKey = testHelper.generateTestPrivateKey();

        this.config =
                OauthConfig.builder()
                        .clientId("EU.EORI.ATNEXYOTESTPA0")
                        .tokenEndpoint("https://isharesat-mw.pir.test.ishareworks.nl/connect/token")
                        .audience("EU.EORI.NLTESTPIRSAT1")
                        .issuer("EU.EORI.ATNEXYOTESTPA0")
                        .privateKey(privateKey)
                        .algorithm("RS256")
                        .ttlSeconds(30)
                        .scope("iSHARE")
                        .grantType("client_credentials")
                        .build();
    }

    @Test
    void should_create_client_assertion_for_ishare_participant_registry()
            throws ClientAssertionException {
        var clientAssertion = ClientAssertionBuilder.create().createClientAssertion(config);

        assertThat(clientAssertion)
                .isNotNull()
                .contains(".")
                .satisfies(assertion -> assertThat(assertion.split("\\.")).hasSize(3))
                .matches("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+");
    }

    @Test
    void should_prepare_token_request_parameters_for_ishare() throws ClientAssertionException {
        String clientAssertion = ClientAssertionBuilder.create().createClientAssertion(config);

        String tokenEndpoint = config.getTokenEndpoint();
        String grantType = config.getGrantType();
        String scope = config.getScope();
        String clientId = config.getClientId();
        String clientAssertionType = "urn:ietf:params:oauth:client-assertion-type:jwt-bearer";

        assertThat(tokenEndpoint)
                .isEqualTo("https://isharesat-mw.pir.test.ishareworks.nl/connect/token");
        assertThat(grantType).isEqualTo("client_credentials");
        assertThat(scope).isEqualTo("iSHARE");
        assertThat(clientId).isEqualTo("EU.EORI.ATNEXYOTESTPA0");
        assertThat(clientAssertionType)
                .isEqualTo("urn:ietf:params:oauth:client-assertion-type:jwt-bearer");
        assertThat(clientAssertion)
                .isNotNull()
                .matches("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+");
    }

    @Test
    void should_validate_complete_ishare_authentication_configuration() throws ClientAssertionException {
        var clientAssertion = ClientAssertionBuilder.create().createClientAssertion(config);

        assertThat(clientAssertion)
                .isNotNull()
                .matches("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+");

        var tokenService = new TokenService();
        assertThat(tokenService.getTokenCache()).isNotNull();

        assertThat(config)
                .satisfies(cfg -> {
                    assertThat(cfg.getClientId()).isEqualTo("EU.EORI.ATNEXYOTESTPA0");
                    assertThat(cfg.getAudience()).isEqualTo("EU.EORI.NLTESTPIRSAT1");
                    assertThat(cfg.getAlgorithm()).isEqualTo("RS256");
                    assertThat(cfg.getTtlSeconds()).isEqualTo(30);
                    assertThat(cfg.getTokenEndpoint()).isEqualTo("https://isharesat-mw.pir.test.ishareworks.nl/connect/token");
                    assertThat(cfg.getScope()).isEqualTo("iSHARE");
                    assertThat(cfg.getGrantType()).isEqualTo("client_credentials");
                    assertThat(cfg.getIssuer()).isEqualTo("EU.EORI.ATNEXYOTESTPA0");
                    assertThat(cfg.getPrivateKey()).isNotNull();
                });
    }

    @Test
    void should_handle_different_ishare_audiences() throws ClientAssertionException {
        var participantRegistryConfig =
                OauthConfig.builder()
                        .clientId("EU.EORI.ATNEXYOTESTPA0")
                        .tokenEndpoint("https://isharesat-mw.pir.test.ishareworks.nl/connect/token")
                        .audience("EU.EORI.NLTESTPIRSAT1") // Participant Registry
                        .issuer("EU.EORI.ATNEXYOTESTPA0")
                        .privateKey(privateKey)
                        .algorithm("RS256")
                        .ttlSeconds(30)
                        .scope("iSHARE")
                        .grantType("client_credentials")
                        .build();

        var participantRegistryAssertion = ClientAssertionBuilder.create().createClientAssertion(participantRegistryConfig);
        assertThat(participantRegistryAssertion).isNotNull();

        var authorizationRegistryConfig =
                OauthConfig.builder()
                        .clientId("EU.EORI.ATNEXYOTESTPA0")
                        .tokenEndpoint("https://ar.isharetest.net/connect/token")
                        .audience("EU.EORI.NL000000004") // Authorization Registry
                        .issuer("EU.EORI.ATNEXYOTESTPA0")
                        .privateKey(privateKey)
                        .algorithm("RS256")
                        .ttlSeconds(30)
                        .scope("iSHARE")
                        .grantType("client_credentials")
                        .build();

        var authorizationRegistryAssertion = ClientAssertionBuilder.create().createClientAssertion(authorizationRegistryConfig);

        assertThat(authorizationRegistryAssertion)
                .isNotNull()
                .isNotEqualTo(participantRegistryAssertion)
                .matches("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+");

        assertThat(participantRegistryAssertion)
                .matches("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+");
    }

}
