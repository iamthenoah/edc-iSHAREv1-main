package eu.ishare.edc.registry;

import eu.ishare.edc.registry.config.IshareParticipantRegistryConfig;
import eu.ishare.oauth2.client.assertion.ClientAssertionService;
import eu.ishare.oauth2.client.token.TokenService;
import eu.ishare.oauth2.client.util.Result;
import org.apache.hc.client5.http.classic.methods.HttpGet;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.core5.http.ClassicHttpResponse;
import org.apache.hc.core5.http.ContentType;
import org.apache.hc.core5.http.io.HttpClientResponseHandler;
import org.apache.hc.core5.http.io.entity.StringEntity;
import org.eclipse.edc.junit.testfixtures.TestUtils;
import org.eclipse.edc.spi.monitor.Monitor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class IshareParticipantRegistryServiceImplTest {

    @Mock
    private IshareParticipantRegistryConfig config;

    @Mock
    private ClientAssertionService clientAssertionService;

    @Mock
    private TokenService tokenService;

    @Mock
    private CloseableHttpClient httpClient;

    @Mock
    private Monitor monitor;

    private TestableIshareParticipantRegistryServiceImpl service;

    private static class TestableIshareParticipantRegistryServiceImpl
            extends IshareParticipantRegistryServiceImpl {
        private Result<String> mockTokenResult;

        TestableIshareParticipantRegistryServiceImpl(
                IshareParticipantRegistryConfig config,
                TokenService tokenService,
                CloseableHttpClient httpClient,
                Monitor monitor) {
            super(config, tokenService, httpClient, monitor);
        }

        public void setMockTokenResult(Result<String> mockTokenResult) {
            this.mockTokenResult = mockTokenResult;
        }

        @Override
        Result<String> getValidAccessToken() {
            return mockTokenResult != null ? mockTokenResult :
                    super.getValidAccessToken();
        }
    }

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);

        when(config.getClientId()).thenReturn("TEST_CLIENT");
        when(config.getAudience()).thenReturn("TEST_AUDIENCE");
        when(config.getTokenEndpoint()).thenReturn("https://test.token.endpoint");
        when(config.getPartiesEndpoint()).thenReturn("https://test.parties.endpoint");
        when(config.getTtlSeconds()).thenReturn(30);

        service = new TestableIshareParticipantRegistryServiceImpl(
                config, tokenService, httpClient, monitor);
    }

    private void mockHttp(int statusCode, String bodyJson) throws IOException {
        when(httpClient.execute(any(HttpGet.class), any(HttpClientResponseHandler.class)))
                .thenAnswer(invocation -> {
                    @SuppressWarnings("unchecked")
                    HttpClientResponseHandler<Object> handler = (HttpClientResponseHandler<Object>) invocation.getArguments()[1];
                    ClassicHttpResponse resp = new org.apache.hc.core5.http.message.BasicClassicHttpResponse(statusCode, "");
                    if (bodyJson != null) {
                        resp.setEntity(new StringEntity(bodyJson, ContentType.APPLICATION_JSON));
                    }
                    return handler.handleResponse(resp);
                });
    }

    private String jwtWithPayload(String jsonPayload) {
        var header = "{}";
        var enc = java.util.Base64.getUrlEncoder().withoutPadding();
        return enc.encodeToString(header.getBytes()) + "." + enc.encodeToString(jsonPayload.getBytes()) + ".sig";
    }

    @Test
    void verifyDataspaceMembership_shouldReturnSuccess_whenParticipantIsMember() throws IOException {
        var participantId = "EU.EORI.TEST123";
        var dataspaceId = "DSP.EU.NL.DutchMobility";
        var accessToken = "test.access.token";

        service.setMockTokenResult(Result.success(accessToken));

        var mockedResponse = """
                {
                  "parties_info": {
                    "total_count": 1,
                    "pageCount": 1,
                    "count": 1,
                    "data": [
                      {
                        "id": "did:ishare:EU.NL.TEST123",
                        "alsoKnownAs": [
                          "eori:EU.EORI.TEST123"
                        ],
                        "schemaVersion": "v2",
                        "party_id": "EU.EORI.TEST123",
                        "adherence": {
                          "status": "Active"
                        },
                        "agreements": [
                          {
                            "type": "AccessionAgreement",
                            "title": "Dataspace Membership Agreement",
                            "status": "Accepted",
                            "dataspace_id": "DSP.EU.NL.DutchMobility"
                          }
                        ],
                        "additional_info": {}
                      }
                    ]
                  }
                }
                """;
        var jwt = jwtWithPayload(mockedResponse);
        var responseBody = "{\"parties_token\":\"" + jwt + "\"}";
        mockHttp(200, responseBody);

        var result = service.verifyDataspaceMembership(participantId, dataspaceId);

        assertThat(result.succeeded()).isTrue();
        var verificationResult = result.getContent();
        assertThat(verificationResult.isValid()).isTrue();
        assertThat(verificationResult.participantId()).isEqualTo(participantId);
        assertThat(verificationResult.status()).contains("Active");
        assertThat(verificationResult.errorMessage()).isNull();
    }

    @Test
    void verifyDataspaceMembership_shouldReturnNotMember_whenParticipantNotFound() throws IOException {
        var participantId = "EU.EORI.NONEXISTENT";
        var dataspaceId = "DSP.EU.NL.DutchMobility";
        service.setMockTokenResult(Result.success(mockedPartyTokenResponse()));

        var payloadJson = "{\"parties_info\": { \"total_count\":0, \"pageCount\":1, \"count\":0, \"data\": [] }}";
        var jwt = jwtWithPayload(payloadJson);
        var responseBody = "{\"parties_token\":\"" + jwt + "\"}";
        mockHttp(200, responseBody);

        var result = service.verifyDataspaceMembership(participantId, dataspaceId);

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Participant not found");
    }

    @Test
    void verifyDataspaceMembership_shouldReturnFailure_whenTokenServiceFails() {
        var participantId = "EU.EORI.TEST123";
        var dataspaceId = "DSP.EU.NL.DutchMobility";

        service.setMockTokenResult(Result.failure("Token service error"));

        var result = service.verifyDataspaceMembership(participantId, dataspaceId);

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Failed to obtain access token");
    }

    @Test
    void verifyDataspaceMembership_shouldReturnFailure_whenNullParticipantId() {
        var dataspaceId = "DSP.EU.NL.DutchMobility";
        var result = service.verifyDataspaceMembership(null, dataspaceId);

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Participant ID cannot be null or empty");
    }

    @Test
    void getParticipantInfo_shouldReturnParticipantInfo_whenParticipantExists() throws IOException {
        var partyId = "EU.EORI.NLKVK24324527";
        service.setMockTokenResult(Result.success(mockedPartyTokenResponse()));

        var mockedPartiesTokenResponse = TestUtils.getResourceFileContentAsString("parties-token-response.jon");
        mockHttp(200, mockedPartiesTokenResponse);

        var result = service.getParticipantInfo(partyId);

        assertThat(result.succeeded()).isTrue();
        var participantInfo = result.getContent();
        assertThat(participantInfo.partyId()).isEqualTo(partyId);
        assertThat(participantInfo.name()).isEqualTo("Eneco Consumer Finance BV");
        assertThat(participantInfo.status()).isEqualTo("Active");
    }

    @Test
    void getParticipantInfo_shouldReturnFailure_whenHttpError() throws IOException {
        var partyId = "EU.EORI.TEST123";
        service.setMockTokenResult(Result.success(mockedPartyTokenResponse()));

        mockHttp(404, null);

        var result = service.getParticipantInfo(partyId);

        assertThat(result.failed()).isTrue();
        assertThat(result.getFailureDetail()).contains("Registry returned status: 404");
    }

    @Test
    void isAvailable_shouldReturnTrue_whenConfigIsValid() {
        var available = service.isAvailable();

        assertThat(available).isTrue();
    }

    private String mockedPartyTokenResponse() {
        return """
              {
                "parties_token" : "jwt.token.here"
              }
                """;
    }
}
