package eu.ishare.edc.authorization;

import com.fasterxml.jackson.databind.ObjectMapper;
import eu.ishare.edc.authorization.config.IshareAuthorizationRegistryConfig;
import eu.ishare.oauth2.client.token.TokenResponse;
import eu.ishare.oauth2.client.token.TokenService;
import eu.ishare.oauth2.client.util.Result;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.core5.http.ContentType;
import org.apache.hc.core5.http.io.HttpClientResponseHandler;
import org.apache.hc.core5.http.io.entity.StringEntity;
import org.apache.hc.core5.http.message.BasicClassicHttpResponse;
import org.eclipse.edc.junit.testfixtures.TestUtils;
import org.eclipse.edc.spi.monitor.Monitor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.nio.charset.StandardCharsets;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.Base64;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class IshareAuthorizationServiceImplTest {

    private static final String PARTICIPANT_ID = "EU.EORI.ATNEXYOTESTPA1";
    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Mock
    private TokenService tokenService;

    @Mock
    private CloseableHttpClient httpClient;

    @Mock
    private Monitor monitor;

    private IshareAuthorizationServiceImpl service;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        var privateKey = mock(PrivateKey.class);
        var certificate = mock(X509Certificate.class);

        var config = IshareAuthorizationRegistryConfig.builder()
                .clientId("EU.EORI.ATNEXYOTESTPA0")
                .audience("EU.EORI.NL000000004")
                .tokenEndpoint("https://ar.isharetest.net/connect/token")
                .scope("iSHARE")
                .baseUrl("https://ar.isharetest.net")
                .privateKeyAlias("pa0-ishare-test-key")
                .certificateAlias("pa0-ishare-test-cert")
                .privateKey(privateKey)
                .certificateChain(List.of(certificate))
                .ttlSeconds(30)
                .build();

        service = new IshareAuthorizationServiceImpl(config, tokenService, httpClient, monitor);
    }

    @Test
    void shouldFailWhenPolicyIssuerBlank() {
        var result = service.verifyDelegationEvidenceLicence("   ", PARTICIPANT_ID, "EDC.OFFER", "offerID:1234", "offerID:1234");

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Policy issuer cannot be null or empty");
    }

    @Test
    void shouldFailWhenAccessSubjectBlank() {
        var result = service.verifyDelegationEvidenceLicence("EU.EORI.ATNEXYOTESTPA2", "   ", "EDC.OFFER", "offerID:1234", "offerID:1234");

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Access subject cannot be null or empty");
    }

    @Test
    void shouldFailWhenResourceTypeBlank() {
        var result = service.verifyDelegationEvidenceLicence("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "   ", "offerID:1234", "offerID:1234");

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Resource type cannot be null or empty");
    }

    @Test
    void shouldFailWhenResourceIdentifierBlank() {
        var result = service.verifyDelegationEvidenceLicence("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "EDC.OFFER", "   ", "offerID:1234");

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Resource identifier cannot be null or empty");
    }

    @Test
    void shouldFailWhenLicenceIdBlank() {
        var result = service.verifyDelegationEvidenceLicence("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "EDC.OFFER", "offerID:1234", "   ");

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Licence ID cannot be null or empty");
    }

    @Test
    void shouldFailWhenTokenServiceReturnsFailure() {
        when(tokenService.obtainAccessToken(any())).thenReturn(Result.failure("token-error"));

        var result = service.verifyDelegationEvidenceLicence("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "EDC.OFFER", "offerID:1234", "offerID:1234");

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("token-error");
    }

    @Test
    void shouldReturnValidVerificationWhenLicenceFound() throws Exception {
        var delegationResponse = createDelegationTokenResponseWithCurrentTimestamps();
        mockTokenSuccess();
        mockHttpResponse(200, delegationResponse);

        var result = service.verifyDelegationEvidenceLicence("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "EDC.OFFER", "offerID:1234", "ISHARE.0001");

        assertThat(result.succeeded()).isTrue();
        var verification = result.getContent();
        assertThat(verification.isValid()).isTrue();
        assertThat(verification.accessSubject()).isEqualTo(PARTICIPANT_ID);
        assertThat(verification.message()).contains("License verification successful");
        assertThat(verification.tokenIssuer()).isEqualTo("EU.EORI.NL000000004");
        assertThat(verification.policyIssuer()).isEqualTo("EU.EORI.ATNEXYOTESTPA2");
    }

    @Test
    void shouldFailWhenRegistryReturnsErrorStatus() throws Exception {
        mockTokenSuccess();
        mockHttpResponse(500, "{\"error\":\"server-error\"}");

        var result = service.verifyDelegationEvidenceLicence("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "EDC.OFFER", "offerID:1234", "offerID:1234");

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("status");
    }

    @Test
    void shouldFailWhenDelegationTokenMissing() throws Exception {
        mockTokenSuccess();
        mockHttpResponse(200, "{\"unexpected\":true}");

        var result = service.verifyDelegationEvidenceLicence("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "EDC.OFFER", "offerID:1234", "ISHARE.0001");

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Failed to parse delegation evidence");
    }

    @Test
    void shouldFailWhenLicenseNotFoundInToken() throws Exception {
        var delegationResponse = createDelegationTokenResponseWithCurrentTimestamps();
        mockTokenSuccess();
        mockHttpResponse(200, delegationResponse);

        var result = service.verifyDelegationEvidenceLicence("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "EDC.OFFER", "offerID:1234", "NONEXISTENT.LICENSE");

        assertThat(result.succeeded()).isTrue();
        var verification = result.getContent();
        assertThat(verification.isValid()).isFalse();
        assertThat(verification.message()).contains("Required license not found");
    }

    @Test
    void shouldReturnValidVerificationWhenRegistryMatches() throws Exception {
        var delegationResponse = createDelegationTokenResponseWithCurrentTimestamps();
        mockTokenSuccess();
        mockHttpResponse(200, delegationResponse);

        var result = service.verifyDelegationEvidenceRegistry("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "EDC.OFFER", "offerID:1234", "EU.EORI.NL000000004");

        assertThat(result.succeeded()).isTrue();
        var verification = result.getContent();
        assertThat(verification.isValid()).isTrue();
        assertThat(verification.accessSubject()).isEqualTo(PARTICIPANT_ID);
        assertThat(verification.message()).contains("Registry verification successful");
        assertThat(verification.tokenIssuer()).isEqualTo("EU.EORI.NL000000004");
        assertThat(verification.policyIssuer()).isEqualTo("EU.EORI.ATNEXYOTESTPA2");
    }

    @Test
    void shouldFailWhenRegistryDoesNotMatch() throws Exception {
        var delegationResponse = createDelegationTokenResponseWithCurrentTimestamps();
        mockTokenSuccess();
        mockHttpResponse(200, delegationResponse);

        var result = service.verifyDelegationEvidenceRegistry("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "EDC.OFFER", "offerID:1234", "EU.EORI.WRONGREGISTRY");

        assertThat(result.succeeded()).isTrue();
        var verification = result.getContent();
        assertThat(verification.isValid()).isFalse();
        assertThat(verification.message()).contains("does not match expected registry");
    }

    @Test
    void shouldFailWhenRegistryIdBlank() {
        var result = service.verifyDelegationEvidenceRegistry("EU.EORI.ATNEXYOTESTPA2", PARTICIPANT_ID, "EDC.OFFER", "offerID:1234", "   ");

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Registry ID cannot be null or empty");
    }

    private void mockTokenSuccess() {
        when(tokenService.obtainAccessToken(any()))
                .thenReturn(Result.success(new TokenResponse("dummy-access-token", "Bearer", 3600L)));
    }

    @SuppressWarnings("unchecked")
    private void mockHttpResponse(int statusCode, String body) throws Exception {
        when(httpClient.execute(any(), any(HttpClientResponseHandler.class))).thenAnswer(invocation -> {
            HttpClientResponseHandler<?> handler = invocation.getArgument(1);
            var response = new BasicClassicHttpResponse(statusCode, "");
            if (body != null) {
                response.setEntity(new StringEntity(body, ContentType.APPLICATION_JSON));
            }
            return handler.handleResponse(response);
        });
    }

    /**
     * Creates a delegation token response with current timestamps to avoid test failures due to expired tokens.
     * This method reads the base JWT token from the test resources and updates all timestamps to be valid
     * relative to the current time.
     *
     * @return JSON string containing the delegation token response with updated timestamps
     * @throws Exception if there's an error reading or processing the token
     */
    private String createDelegationTokenResponseWithCurrentTimestamps() throws Exception {
        var baseResponse = TestUtils.getResourceFileContentAsString("delegation-token-response.json");
        var responseNode = MAPPER.readTree(baseResponse);
        var jwtToken = responseNode.get("delegation_token").asText();

        // Split JWT into parts
        var parts = jwtToken.split("\\.");
        if (parts.length < 2) {
            throw new IllegalArgumentException("Invalid JWT token format");
        }

        // Decode and update payload
        var payloadPart = parts[1];
        // Add padding if needed for Base64 decoding
        var padding = (4 - payloadPart.length() % 4) % 4;
        var paddedPayload = payloadPart + "=".repeat(padding);
        var decoder = Base64.getUrlDecoder();
        var payloadBytes = decoder.decode(paddedPayload);
        var payloadJson = new String(payloadBytes, StandardCharsets.UTF_8);
        var payloadNode = (com.fasterxml.jackson.databind.node.ObjectNode) MAPPER.readTree(payloadJson);

        // Update timestamps to be valid (1 hour from now for expiration, 1 hour ago for issued)
        var now = System.currentTimeMillis() / 1000;
        var oneHourAgo = now - 3600;
        var oneHourFromNow = now + 3600;
        var oneDayAgo = now - 86400;
        var oneDayFromNow = now + 86400;

        // Update JWT timestamps
        payloadNode.put("iat", oneHourAgo);
        payloadNode.put("exp", oneHourFromNow);

        // Update delegation evidence time constraints
        if (payloadNode.has("delegationEvidence")) {
            var delegationEvidence = payloadNode.get("delegationEvidence");
            if (delegationEvidence.isObject()) {
                ((com.fasterxml.jackson.databind.node.ObjectNode) delegationEvidence).put("notBefore", oneDayAgo);
                ((com.fasterxml.jackson.databind.node.ObjectNode) delegationEvidence).put("notOnOrAfter", oneDayFromNow);
            }
        }

        // Re-encode payload
        var updatedPayloadJson = MAPPER.writeValueAsString(payloadNode);
        var updatedPayloadBytes = updatedPayloadJson.getBytes(StandardCharsets.UTF_8);
        var encoder = Base64.getUrlEncoder().withoutPadding();
        var updatedPayloadPart = encoder.encodeToString(updatedPayloadBytes);

        // Reconstruct JWT (keep original header and signature)
        var updatedJwt = parts[0] + "." + updatedPayloadPart + "." + (parts.length > 2 ? parts[2] : "");

        // Create response JSON
        var responseObject = MAPPER.createObjectNode();
        responseObject.put("delegation_token", updatedJwt);

        return MAPPER.writeValueAsString(responseObject);
    }
}
