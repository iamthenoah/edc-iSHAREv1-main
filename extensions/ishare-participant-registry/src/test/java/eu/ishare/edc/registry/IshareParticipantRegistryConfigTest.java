package eu.ishare.edc.registry;

import eu.ishare.edc.registry.config.IshareParticipantRegistryConfig;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

class IshareParticipantRegistryConfigTest {

    @Mock
    private PrivateKey mockPrivateKey;

    @Mock
    private X509Certificate mockCertificate;

    IshareParticipantRegistryConfigTest() {
        MockitoAnnotations.openMocks(this);
    }

    @Test
    void validate_shouldPass_whenAllRequiredFieldsSet() {
        var config = IshareParticipantRegistryConfig.builder()
                .partiesEndpoint("https://test.parties.endpoint")
                .timeoutSeconds(30)
                .tokenEndpoint("https://test.token.endpoint")
                .clientId("TEST_CLIENT")
                .audience("TEST_AUDIENCE")
                .privateKeyAlias("alias-key")
                .certificateAlias("alias-cert")
                .participantId("did:web:test-participant")
                .privateKey(mockPrivateKey)
                .certificateChain(List.of(mockCertificate))
                .ttlSeconds(30)
                .build();

        config.validate();
    }

    @Test
    void validate_shouldFail_whenTokenEndpointNull() {
        var config = IshareParticipantRegistryConfig.builder()
                .partiesEndpoint("https://test.parties.endpoint")
                .tokenEndpoint(null)
                .clientId("TEST_CLIENT")
                .audience("TEST_AUDIENCE")
                .privateKeyAlias("alias-key")
                .certificateAlias("alias-cert")
                .privateKey(mockPrivateKey)
                .certificateChain(List.of(mockCertificate))
                .ttlSeconds(30)
                .build();

        assertThatThrownBy(config::validate)
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("OAuth token endpoint must be configured");
    }

    @Test
    void validate_shouldFail_whenClientIdNull() {
        var config = IshareParticipantRegistryConfig.builder()
                .partiesEndpoint("https://test.parties.endpoint")
                .tokenEndpoint("https://test.token.endpoint")
                .clientId(null)
                .audience("TEST_AUDIENCE")
                .privateKeyAlias("alias-key")
                .certificateAlias("alias-cert")
                .privateKey(mockPrivateKey)
                .certificateChain(List.of(mockCertificate))
                .ttlSeconds(30)
                .build();

        assertThatThrownBy(config::validate)
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("OAuth client ID must be configured");
    }

    @Test
    void validate_shouldFail_whenTokenTtlNegative() {
        var config = IshareParticipantRegistryConfig.builder()
                .partiesEndpoint("https://test.parties.endpoint")
                .timeoutSeconds(30)
                .tokenEndpoint("https://test.token.endpoint")
                .clientId("TEST_CLIENT")
                .audience("TEST_AUDIENCE")
                .privateKeyAlias("alias-key")
                .certificateAlias("alias-cert")
                .privateKey(mockPrivateKey)
                .certificateChain(java.util.List.of(mockCertificate))
                .ttlSeconds(-1)
                .build();

        assertThatThrownBy(config::validate)
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Token TTL seconds must be positive");
    }
}
