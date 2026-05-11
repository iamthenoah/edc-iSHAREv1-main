package eu.ishare.edc.authorization;

import eu.ishare.edc.authorization.config.IshareAuthorizationRegistryConfig;
import eu.ishare.edc.authorization.spi.IshareAuthorizationService;
import eu.ishare.edc.common.security.VaultUtils;
import eu.ishare.oauth2.client.token.TokenService;
import eu.ishare.utils.TestHelper;
import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.spi.security.Vault;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@Tag("integration")
class IshareAuthorizationServiceIntegrationTest {

    private IshareAuthorizationService service;

    @Mock
    public Vault vault;

    @Mock
    public Monitor monitor;

    final String audience = "EU.EORI.NL000000004";

    @BeforeEach
    void setUp() {
        final String clientId = "EU.EORI.ATNEXYOTESTPA0";
        final String tokenEndpoint = "https://ar.isharetest.net/connect/token";
        final String baseUrl = "https://ar.isharetest.net";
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

        var config = IshareAuthorizationRegistryConfig.builder()
                .clientId(clientId)
                .audience(audience)
                .tokenEndpoint(tokenEndpoint)
                .scope("iSHARE")
                .baseUrl(baseUrl)
                .privateKeyAlias("pa0-ishare-test-key")
                .certificateAlias("pa0-ishare-test-cert")
                .privateKey(privateKey)
                .certificateChain(certificateChain)
                .ttlSeconds(30)
                .build();

        service = new IshareAuthorizationServiceImpl(config, new TokenService(), monitor);
    }

    @Test
    void should_verify_delegation_licence_when_registry_returns_success() {
        final String policyIssuer = "EU.EORI.ATNEXYOTESTPA2";
        final String accessSubject = "EU.EORI.ATNEXYOTESTPA1";
        final String resourceType = "fhir:DiagnosticReport";
        final String resourceIdentifier = "RAD-2025-0042";
        final String licenceId = "https://licenses.ishare.eu/general/internal-use/1.0";

        var result = service.verifyDelegationEvidenceLicence(policyIssuer, accessSubject, resourceType, resourceIdentifier, licenceId);

        assertThat(result)
                .describedAs("verifyDelegationEvidenceLicence() should return a non-null result")
                .isNotNull();

        assertThat(result.succeeded())
                .describedAs("Result should succeed for known delegation request")
                .isTrue();

        var verification = result.getContent();
        assertThat(verification.isValid())
                .describedAs("Verification should be valid for access subject with licence")
                .isTrue();
        assertThat(verification.accessSubject())
                .describedAs("Access subject should be set")
                .isNotBlank();
        assertThat(verification.tokenIssuer())
                .describedAs("Token issuer should match audience")
                .isEqualTo(audience);
        assertThat(verification.policyIssuer())
                .describedAs("Policy issuer should match expected value")
                .isEqualTo(policyIssuer);
    }

    @Test
    void should_return_failure_when_registry_returns_error_status() {
        final String policyIssuer = "EU.EORI.ATNEXYOTESTPA2";
        final String accessSubject = "EU.EORI.UNKNOWN";
        final String resourceType = "fhir:DiagnosticReport";
        final String resourceIdentifier = "RAD-2025-0042";
        final String licenceId = "https://licenses.ishare.eu/general/internal-use/1.0";

        var result = service.verifyDelegationEvidenceLicence(policyIssuer, accessSubject, resourceType, resourceIdentifier, licenceId);

        assertThat(result)
                .describedAs("verifyDelegationEvidenceLicence() should return a non-null result even on failure")
                .isNotNull();

        assertThat(result.failed())
                .describedAs("Result should fail for unknown participant")
                .isTrue();

        assertThat(result.getFailureDetail())
                .describedAs("Failure detail should provide context")
                .isNotBlank();
    }

    @Test
    void should_create_delegation_policy_successfully() {
        final String policyIssuer = "EU.EORI.ATNEXYOTESTPA0";
        final String accessSubject = "EU.EORI.ATNEXYOTESTPA1";
        final String resourceType = "fhir:Observation";
        final String resourceIdentifier = "GEN-2025-0001";
        final java.util.List<String> actions = java.util.List.of("odrl:use");

        final java.util.List<String> licences = java.util.List.of("ISHARE.0001");

        var result = service.createDelegationPolicy(
                policyIssuer,
                accessSubject,
                resourceType,
                resourceIdentifier,
                actions,
                null,
                null,
                null,
                licences
        );

        assertThat(result)
                .describedAs("createDelegationPolicy() should return a non-null result")
                .isNotNull();

        assertThat(result.succeeded())
                .describedAs("Result should succeed when creating delegation policy. Error: " + 
                        (result.failed() ? result.getFailureDetail() : "none"))
                .isTrue();

        var policyToken = result.getContent();
        assertThat(policyToken)
                .describedAs("Policy token should not be null, not empty, and in JWT format")
                .isNotNull()
                .isNotEmpty()
                .contains(".");
    }

    @Test
    void should_create_delegation_policy_with_all_parameters() {
        final String policyIssuer = "EU.EORI.ATNEXYOTESTPA0";
        final String accessSubject = "EU.EORI.ATNEXYOTESTPA1";
        final String resourceType = "fhir:DiagnosticReport";
        final String resourceIdentifier = "RAD-2025-0042";
        final java.util.List<String> actions = java.util.List.of("odrl:use", "odrl:read");
        final Long notBefore = System.currentTimeMillis() / 1000;
        final Long notOnOrAfter = notBefore + 86400;
        final Integer maxDelegationDepth = 2;
        final java.util.List<String> licences = java.util.List.of("ISHARE.0001");

        var result = service.createDelegationPolicy(
                policyIssuer,
                accessSubject,
                resourceType,
                resourceIdentifier,
                actions,
                notBefore,
                notOnOrAfter,
                maxDelegationDepth,
                licences
        );

        assertThat(result)
                .describedAs("createDelegationPolicy() should return a non-null result")
                .isNotNull();

        assertThat(result.succeeded())
                .describedAs("Result should succeed with all optional parameters. Error: " + 
                        (result.failed() ? result.getFailureDetail() : "none"))
                .isTrue();

        var policyToken = result.getContent();
        assertThat(policyToken)
                .describedAs("Policy token should not be null or empty")
                .isNotNull()
                .isNotEmpty();
    }

    @Test
    void should_fail_when_creating_policy_with_invalid_parameters() {
        final String policyIssuer = "";
        final String accessSubject = "EU.EORI.ATNEXYOTESTPA1";
        final String resourceType = "fhir:Observation";
        final String resourceIdentifier = "GEN-2025-0001";
        final java.util.List<String> actions = java.util.List.of("odrl:use");

        final java.util.List<String> licences = java.util.List.of("ISHARE.0001");

        var result = service.createDelegationPolicy(
                policyIssuer,
                accessSubject,
                resourceType,
                resourceIdentifier,
                actions,
                null,
                null,
                null,
                licences
        );

        assertThat(result)
                .describedAs("createDelegationPolicy() should return a non-null result")
                .isNotNull();

        assertThat(result.failed())
                .describedAs("Result should fail when policy issuer is empty")
                .isTrue();

        assertThat(result.getFailureDetail())
                .describedAs("Failure detail should indicate validation error")
                .contains("Policy issuer cannot be null or empty");
    }
}
