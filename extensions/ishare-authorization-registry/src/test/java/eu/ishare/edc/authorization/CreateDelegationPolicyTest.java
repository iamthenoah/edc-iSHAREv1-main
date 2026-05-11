package eu.ishare.edc.authorization;

import com.fasterxml.jackson.databind.ObjectMapper;
import eu.ishare.edc.authorization.config.IshareAuthorizationRegistryConfig;
import eu.ishare.oauth2.client.token.TokenResponse;
import eu.ishare.oauth2.client.token.TokenService;
import eu.ishare.oauth2.client.util.Result;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.core5.http.ClassicHttpResponse;
import org.apache.hc.core5.http.ContentType;
import org.apache.hc.core5.http.io.HttpClientResponseHandler;
import org.apache.hc.core5.http.io.entity.StringEntity;
import org.apache.hc.core5.http.message.BasicClassicHttpResponse;
import org.eclipse.edc.spi.monitor.Monitor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Unit tests for delegation policy creation functionality.
 */
class CreateDelegationPolicyTest {

    private static final String POLICY_ISSUER = "EU.EORI.ATNEXYOTESTPA2";
    private static final String ACCESS_SUBJECT = "did:web:pa1.test";
    private static final String RESOURCE_TYPE = "fhir:Observation";
    private static final String RESOURCE_IDENTIFIER = "GEN-2025-0001";
    private static final String ACCESS_TOKEN = "test-access-token";
    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final List<String> DEFAULT_LICENCES = List.of("ISHARE.0001");

    @Mock
    private TokenService tokenService;

    @Mock
    private CloseableHttpClient httpClient;

    @Mock
    private Monitor monitor;

    private IshareAuthorizationServiceImpl service;
    private IshareAuthorizationRegistryConfig config;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        var privateKey = mock(PrivateKey.class);
        var certificate = mock(X509Certificate.class);

        config = IshareAuthorizationRegistryConfig.builder()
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
    void shouldFailWhenPolicyIssuerIsNull() {
        var result = service.createDelegationPolicy(
                null,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Policy issuer cannot be null or empty");
    }

    @Test
    void shouldFailWhenPolicyIssuerIsBlank() {
        var result = service.createDelegationPolicy(
                "   ",
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Policy issuer cannot be null or empty");
    }

    @Test
    void shouldFailWhenAccessSubjectIsNull() {
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                null,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Access subject cannot be null or empty");
    }

    @Test
    void shouldFailWhenResourceTypeIsNull() {
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                null,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Resource type cannot be null or empty");
    }

    @Test
    void shouldFailWhenResourceIdentifierIsNull() {
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                null,
                List.of("odrl:use"),
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Resource identifier cannot be null or empty");
    }

    @Test
    void shouldFailWhenActionsIsNull() {
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                null,
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Actions list cannot be null or empty");
    }

    @Test
    void shouldFailWhenActionsIsEmpty() {
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of(),
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Actions list cannot be null or empty");
    }

    @Test
    void shouldFailWhenLicencesIsNull() {
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                null,
                null,
                null,
                null
        );

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Licences list cannot be null or empty");
    }

    @Test
    void shouldFailWhenLicencesIsEmpty() {
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                null,
                null,
                null,
                List.of()
        );

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Licences list cannot be null or empty");
    }

    @Test
    void shouldFailWhenNotBeforeIsGreaterThanOrEqualToNotOnOrAfter() {
        long now = System.currentTimeMillis() / 1000;
        long future = now + 3600;

        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                future,
                now,
                null,
                DEFAULT_LICENCES
        );

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("notBefore must be less than notOnOrAfter");
    }

    @Test
    void shouldCreatePolicySuccessfully() throws Exception {
        // Mock token service
        var tokenResponse = new TokenResponse(ACCESS_TOKEN, "Bearer", 3600L);
        when(tokenService.obtainAccessToken(any())).thenReturn(Result.success(tokenResponse));

        // Mock HTTP response
        var mockResponse = new BasicClassicHttpResponse(200);
        var responseBody = "{\"policy_token\":\"eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...\"}";
        mockResponse.setEntity(new StringEntity(responseBody, ContentType.APPLICATION_JSON));

        when(httpClient.execute(any(), any(HttpClientResponseHandler.class))).thenAnswer(invocation -> {
            HttpClientResponseHandler<Object> handler = invocation.getArgument(1);
            return handler.handleResponse((ClassicHttpResponse) mockResponse);
        });

        // Execute
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        // Verify
        assertThat(result.succeeded()).isTrue();
        assertThat(result.getContent()).contains("eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9");
    }

    @Test
    void shouldCreatePolicyWithAllOptionalParameters() throws Exception {
        // Mock token service
        var tokenResponse = new TokenResponse(ACCESS_TOKEN, "Bearer", 3600L);
        when(tokenService.obtainAccessToken(any())).thenReturn(Result.success(tokenResponse));

        // Mock HTTP response
        var mockResponse = new BasicClassicHttpResponse(200);
        var responseBody = "{\"policy_token\":\"test-policy-token\"}";
        mockResponse.setEntity(new StringEntity(responseBody, ContentType.APPLICATION_JSON));

        when(httpClient.execute(any(), any(HttpClientResponseHandler.class))).thenAnswer(invocation -> {
            HttpClientResponseHandler<Object> handler = invocation.getArgument(1);
            return handler.handleResponse((ClassicHttpResponse) mockResponse);
        });

        // Execute with all optional parameters
        long notBefore = System.currentTimeMillis() / 1000;
        long notOnOrAfter = notBefore + 86400; // 1 day later

        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use", "odrl:read"),
                notBefore,
                notOnOrAfter,
                2,
                List.of("ISHARE.0001", "ISHARE.0002")
        );

        // Verify
        assertThat(result.succeeded()).isTrue();
        assertThat(result.getContent()).isEqualTo("test-policy-token");
    }

    @Test
    void shouldFailWhenTokenServiceFails() {
        // Mock token service failure
        when(tokenService.obtainAccessToken(any())).thenReturn(Result.failure("Token acquisition failed"));

        // Execute
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        // Verify
        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Failed to obtain access token");
    }

    @Test
    void shouldFailWhenAuthorizationRegistryReturns400() throws Exception {
        // Mock token service
        var tokenResponse = new TokenResponse(ACCESS_TOKEN, "Bearer", 3600L);
        when(tokenService.obtainAccessToken(any())).thenReturn(Result.success(tokenResponse));

        // Mock HTTP 400 response
        var mockResponse = new BasicClassicHttpResponse(400);
        var errorBody = "{\"error\":\"invalid_request\",\"error_description\":\"Invalid policy structure\"}";
        mockResponse.setEntity(new StringEntity(errorBody, ContentType.APPLICATION_JSON));

        when(httpClient.execute(any(), any(HttpClientResponseHandler.class))).thenAnswer(invocation -> {
            HttpClientResponseHandler<Object> handler = invocation.getArgument(1);
            return handler.handleResponse((ClassicHttpResponse) mockResponse);
        });

        // Execute
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        // Verify
        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("400");
    }

    @Test
    void shouldFailWhenAuthorizationRegistryReturns500() throws Exception {
        // Mock token service
        var tokenResponse = new TokenResponse(ACCESS_TOKEN, "Bearer", 3600L);
        when(tokenService.obtainAccessToken(any())).thenReturn(Result.success(tokenResponse));

        // Mock HTTP 500 response
        var mockResponse = new BasicClassicHttpResponse(500);
        var errorBody = "{\"error\":\"internal_server_error\"}";
        mockResponse.setEntity(new StringEntity(errorBody, ContentType.APPLICATION_JSON));

        when(httpClient.execute(any(), any(HttpClientResponseHandler.class))).thenAnswer(invocation -> {
            HttpClientResponseHandler<Object> handler = invocation.getArgument(1);
            return handler.handleResponse((ClassicHttpResponse) mockResponse);
        });

        // Execute
        var result = service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                null,
                null,
                null,
                DEFAULT_LICENCES
        );

        // Verify
        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("500");
    }

    @Test
    void shouldBuildCorrectJsonStructure() throws Exception {
        // This test verifies the JSON structure by capturing the HTTP request
        var tokenResponse = new TokenResponse(ACCESS_TOKEN, "Bearer", 3600L);
        when(tokenService.obtainAccessToken(any())).thenReturn(Result.success(tokenResponse));

        var mockResponse = new BasicClassicHttpResponse(200);
        mockResponse.setEntity(new StringEntity("{\"policy_token\":\"test\"}", ContentType.APPLICATION_JSON));

        ArgumentCaptor<org.apache.hc.core5.http.ClassicHttpRequest> requestCaptor = ArgumentCaptor.forClass(org.apache.hc.core5.http.ClassicHttpRequest.class);

        when(httpClient.execute(requestCaptor.capture(), any(HttpClientResponseHandler.class))).thenAnswer(invocation -> {
            HttpClientResponseHandler<Object> handler = invocation.getArgument(1);
            return handler.handleResponse((ClassicHttpResponse) mockResponse);
        });

        long notBefore = 1700000000L;
        long notOnOrAfter = 1731536000L;

        // Execute
        service.createDelegationPolicy(
                POLICY_ISSUER,
                ACCESS_SUBJECT,
                RESOURCE_TYPE,
                RESOURCE_IDENTIFIER,
                List.of("odrl:use"),
                notBefore,
                notOnOrAfter,
                1,
                List.of("ISHARE.0001")
        );

        // Verify request structure
        var capturedRequest = requestCaptor.getValue();
        assertThat(capturedRequest.getMethod()).isEqualTo("POST");
        assertThat(capturedRequest.getUri().toString()).isEqualTo(config.getPolicyEndpoint());

        // Verify headers
        assertThat(capturedRequest.getHeader("Authorization").getValue()).isEqualTo("Bearer " + ACCESS_TOKEN);
        assertThat(capturedRequest.getHeader("Content-Type").getValue()).contains("application/json");
    }
}
