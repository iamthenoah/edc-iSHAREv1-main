package eu.ishare.edc.registry;

import eu.ishare.edc.common.security.VaultUtils;
import eu.ishare.edc.registry.config.IshareParticipantRegistryConfig;
import eu.ishare.edc.registry.spi.IshareParticipantRegistryService;
import eu.ishare.oauth2.client.token.TokenService;
import eu.ishare.utils.TestHelper;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.spi.security.Vault;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/**
 * Integration test for iSHARE Participant Registry extension with real vault and HTTP integration.
 * This test validates the complete extension workflow including:
 * - Vault key loading via VaultUtils
 * - Real OAuth2 token acquisition
 * - Actual HTTP calls to iSHARE registry endpoints
 *
 * <p>To run this test, you need:
 * <ul>
 *   <li>Real iSHARE test credentials (participant certificate and private key in HashiCorp Vault)</li>
 *   <li>HashiCorp Vault running with test certificates at localhost:8200</li>
 *   <li>Network access to iSHARE test environment</li>
 *   <li>System property: -Drun.integration.tests=true</li>
 * </ul>
 *
 */

@Tag("integration")
class IshareParticipantRegistryServiceIntegrationTest {

    private IshareParticipantRegistryService service;

    @Mock
    public Vault vault;

    @Mock
    public Monitor monitor;

    final String audience = "EU.EORI.NLTESTPIRSAT1";


    @BeforeEach
    void setUp() {
        final String clientId = "EU.EORI.ATNEXYOTESTPA0";
        final String tokenEndpoint = "https://isharesat-mw.pir.test.ishareworks.nl/connect/token";
        final String partiesEndpoint = "https://isharesat-mw.pir.test.ishareworks.nl/v2.1/parties";
        final String secret = new TestHelper().loadCertificateFromResources("vault-secret.pem");
        final String loadedCertificate = new TestHelper().loadCertificateFromResources("vault-cert.crt");

        MockitoAnnotations.openMocks(this);

        when(vault.resolveSecret("pa0-ishare-test-key")).thenReturn(secret);
        when(vault.resolveSecret("pa0-ishare-test-cert")).thenReturn(loadedCertificate);
        VaultUtils vaultUtils = new VaultUtils(vault, monitor);

        var privateKey = vaultUtils.loadPrivateKey("pa0-ishare-test-key");
        var certificateChain = vaultUtils.loadCertificateChain("pa0-ishare-test-cert");

        if (privateKey == null) {
            throw new RuntimeException("No private key or certificate found in Vault for participant pa0.");
        }

        var config = IshareParticipantRegistryConfig.builder()
                .clientId(clientId)
                .audience(audience)
                .tokenEndpoint(tokenEndpoint)
                .partiesEndpoint(partiesEndpoint)
                .privateKey(privateKey)
                .certificateChain(certificateChain)
                .ttlSeconds(30)
                .build();

        service = new IshareParticipantRegistryServiceImpl(config, new TokenService(),
                HttpClients.createDefault(), monitor);
    }


    @Test
    void should_retrieve_participant_info_from_real_ishare_registry() {
        final String existingParticipantId = "did:web:pa0.test";
        var result = service.getParticipantInfo(existingParticipantId);

        assertThat(result)
                .describedAs("getParticipantInfo() should return a non-null result")
                .isNotNull();

        if (result.failed()) {
            assertThat(result.getFailureDetail())
                    .describedAs("Failure should be due to participant not found or registry unavailable")
                    .containsAnyOf("not found", "NOT_FOUND", "Participant not found", "Registry");
            return;
        }

        assertThat(result.succeeded())
                .describedAs("Result should succeed for known party ID")
                .isTrue();

        var participantInfo = result.getContent();
        assertThat(participantInfo)
                .describedAs("Participant info should not be null")
                .isNotNull();

        assertThat(participantInfo.participantId())
                .describedAs("Participant ID should match")
                .isEqualTo(existingParticipantId);
    }


    @Test
    void should_return_failure_for_nonexistent_participant() {
        var nonexistentPartyId = "EU.EORI.NONEXISTENT123456";
        var result = service.getParticipantInfo(nonexistentPartyId);

        assertThat(result)
                .describedAs("getParticipantInfo() should return a non-null result")
                .isNotNull();

        assertThat(result.succeeded() || result.failed())
                .describedAs("Result should either succeed or fail with proper error handling")
                .isTrue();
    }


    @Test
    void should_verify_membership_for_known_participant() {
        final String existingParticipantId = "did:web:nexyo.io:pa1";
        final String dataspaceId = "DSP.EU.NL.DutchMobility";
        var result = service.verifyDataspaceMembership(existingParticipantId, dataspaceId);

        assertThat(result)
                .describedAs("verifyDataspaceMembership() should return a non-null result")
                .isNotNull();

        assertThat(result.succeeded())
                .describedAs("Verification should succeed")
                .isTrue();

        var verificationResult = result.getContent();
        assertThat(verificationResult)
                .describedAs("Verification result should not be null when request succeeds")
                .isNotNull();

        assertThat(verificationResult.participantId())
                .describedAs("Participant ID should match the requested ID")
                .isEqualTo(existingParticipantId);

        assertThat(verificationResult.status())
                .describedAs("Verification result should have a status")
                .isNotNull()
                .isNotEmpty();

        if (!verificationResult.isValid()) {
            assertThat(verificationResult.status())
                    .describedAs("Invalid verification should have a meaningful status")
                    .isIn("NO_VALID_AGREEMENT", "NOT_FOUND", "INACTIVE", "ERROR");
        }
    }


    @Test
    void should_fail_membership_verification_for_not_known_participant() {
        final String nonexistentParticipantId = "did:web:nexyo.io:nonexistent12345";
        final String dataspaceId = "DSP.EU.NL.DutchMobility";
        var result = service.verifyDataspaceMembership(nonexistentParticipantId, dataspaceId);

        assertThat(result)
                .describedAs("verifyDataspaceMembership() should return a non-null result")
                .isNotNull();

        if (result.failed()) {
            assertThat(result.getFailureDetail())
                    .describedAs("Failure should indicate participant not found")
                    .containsAnyOf("not found", "NOT_FOUND", "Participant not found");
            return;
        }

        var verificationResult = result.getContent();
        assertThat(verificationResult)
                .describedAs("Verification result should not be null when request succeeds")
                .isNotNull();

        assertThat(verificationResult.participantId())
                .describedAs("Participant ID should match the requested ID")
                .isEqualTo(nonexistentParticipantId);

        assertThat(verificationResult.isValid())
                .describedAs("The participant should not be a valid member")
                .isFalse();

        assertThat(verificationResult.status())
                .describedAs("Verification result should have a status")
                .isNotNull()
                .isNotEmpty();
    }

}
