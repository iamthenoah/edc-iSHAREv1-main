package eu.ishare.oauth2.client.token;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Unit tests for TokenResponse class. */
class TokenResponseTest {

    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        objectMapper.registerModule(new JavaTimeModule());
    }

    @Test
    void should_create_token_response_with_constructor() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);

        assertThat(token.getAccessToken()).isEqualTo("access-token");
        assertThat(token.getTokenType()).isEqualTo("Bearer");
        assertThat(token.getExpiresIn()).isEqualTo(3600L);
        assertThat(token.getIssuedAt()).isNotNull();
        assertThat(token.getExpiresAt()).isNotNull();
    }

    @Test
    void should_calculate_expiration_time_correctly() {
        Instant now = Instant.now();
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        token.setIssuedAt(now);

        assertThat(token.getExpiresAt())
                .isEqualTo(now.plusSeconds(3600));
    }

    @Test
    void should_detect_expired_token() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        token.setIssuedAt(Instant.now().minusSeconds(7200)); // Issued 2 hours ago

        assertThat(token.isExpired()).isTrue();
    }

    @Test
    void should_detect_non_expired_token() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        token.setIssuedAt(Instant.now().minusSeconds(1800));

        assertThat(token.isExpired()).isFalse();
    }


    @Test
    void should_detect_token_will_not_expire_within_time() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        token.setIssuedAt(Instant.now().minusSeconds(1800));

        assertThat(token.willExpireWithin(300)).isFalse();
    }

    @Test
    void should_return_null_for_will_expire_within_when_no_expiration() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", null);

        assertThat(token.willExpireWithin(300)).isFalse();
    }

    @Test
    void should_generate_authorization_header() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);

        assertThat(token.getAuthorizationHeader()).isEqualTo("Bearer access-token");
    }

    @Test
    void should_generate_authorization_header_with_default_type() {
        TokenResponse token = new TokenResponse("access-token", null, 3600L);

        assertThat(token.getAuthorizationHeader()).isEqualTo("Bearer access-token");
    }

    @Test
    void should_return_null_authorization_header_for_null_token() {
        TokenResponse token = new TokenResponse(null, "Bearer", 3600L);

        assertThat(token.getAuthorizationHeader()).isNull();
    }

    @Test
    void should_handle_additional_fields() {
        Map<String, Object> additionalFields = new HashMap<>();
        additionalFields.put("custom_field", "custom_value");
        additionalFields.put("numeric_field", 123);

        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        token.setAdditionalFields(additionalFields);

        assertThat(token.getAdditionalFields()).containsEntry("custom_field", "custom_value");
        assertThat(token.getAdditionalFields()).containsEntry("numeric_field", 123);
    }

    @Test
    void should_handle_refresh_token() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        token.setRefreshToken("refresh-token");

        assertThat(token.getRefreshToken()).isEqualTo("refresh-token");
    }

    @Test
    void should_handle_scope() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        token.setScope("read write");

        assertThat(token.getScope()).isEqualTo("read write");
    }

    @Test
    void should_serialize_to_json() throws Exception {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        token.setScope("read write");
        token.setRefreshToken("refresh-token");

        Map<String, Object> additionalFields = new HashMap<>();
        additionalFields.put("custom_field", "custom_value");
        token.setAdditionalFields(additionalFields);

        String json = objectMapper.writeValueAsString(token);

        assertThat(json).contains("\"access_token\":\"access-token\"")
                .contains("\"token_type\":\"Bearer\"")
                .contains("\"expires_in\":3600").contains("\"scope\":\"read write\"")
                .contains("\"refresh_token\":\"refresh-token\"");
    }

    @Test
    void should_deserialize_from_json() throws Exception {
        String json =
                """
                {
                    "access_token": "access-token",
                    "token_type": "Bearer",
                    "expires_in": 3600,
                    "scope": "read write",
                    "refresh_token": "refresh-token"
                }
                """;

        TokenResponse token = objectMapper.readValue(json, TokenResponse.class);

        assertThat(token.getAccessToken()).isEqualTo("access-token");
        assertThat(token.getTokenType()).isEqualTo("Bearer");
        assertThat(token.getExpiresIn()).isEqualTo(3600L);
        assertThat(token.getScope()).isEqualTo("read write");
        assertThat(token.getRefreshToken()).isEqualTo("refresh-token");
    }

    @Test
    void should_deserialize_minimal_json() throws Exception {
        String json =
                """
                {
                    "access_token": "access-token",
                    "token_type": "Bearer",
                    "expires_in": 3600
                }
                """;

        TokenResponse token = objectMapper.readValue(json, TokenResponse.class);

        assertThat(token.getAccessToken()).isEqualTo("access-token");
        assertThat(token.getTokenType()).isEqualTo("Bearer");
        assertThat(token.getExpiresIn()).isEqualTo(3600L);
        assertThat(token.getScope()).isNull();
        assertThat(token.getRefreshToken()).isNull();
    }

    @Test
    void should_handle_null_expires_in() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", null);

        assertThat(token.getExpiresIn()).isNull();
        assertThat(token.getExpiresAt()).isNull();
        assertThat(token.isExpired()).isFalse();
    }

    @Test
    void should_update_expiration_when_expires_in_changes() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        Instant originalExpiresAt = token.getExpiresAt();

        token.setExpiresIn(7200L);

        assertThat(token.getExpiresIn()).isEqualTo(7200L);
        assertThat(token.getExpiresAt()).isNotEqualTo(originalExpiresAt);
    }

    @Test
    void should_update_expiration_when_issued_at_changes() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        Instant originalExpiresAt = token.getExpiresAt();

        Instant newIssuedAt = Instant.now().minusSeconds(1800);
        token.setIssuedAt(newIssuedAt);

        assertThat(token.getIssuedAt()).isEqualTo(newIssuedAt);
        assertThat(token.getExpiresAt()).isNotEqualTo(originalExpiresAt);
        assertThat(token.getExpiresAt()).isEqualTo(newIssuedAt.plusSeconds(3600));
    }

    @Test
    void should_redact_sensitive_data_in_toString() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 3600L);
        token.setRefreshToken("refresh-token");

        String tokenString = token.toString();

        assertThat(tokenString)
                .contains("[REDACTED]")
                .doesNotContain("access-token")
                .doesNotContain("refresh-token")
                .contains("Bearer")
                .contains("3600");
    }

    @Test
    void should_handle_null_values_in_toString() {
        TokenResponse token = new TokenResponse(null, null, null);

        String tokenString = token.toString();

        assertThat(tokenString).contains("null");
    }

    @Test
    void should_handle_edge_case_expiration_times() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", 0L);

        assertThat(token.getExpiresIn()).isZero();
        assertThat(token.getExpiresAt()).isEqualTo(token.getIssuedAt());
        assertThat(token.isExpired()).isTrue();
    }

    @Test
    void should_handle_negative_expiration_times() {
        TokenResponse token = new TokenResponse("access-token", "Bearer", -1L);

        assertThat(token.getExpiresIn()).isEqualTo(-1L);
        assertThat(token.getExpiresAt()).isEqualTo(token.getIssuedAt().minusSeconds(1));
        assertThat(token.isExpired()).isTrue();
    }
}
