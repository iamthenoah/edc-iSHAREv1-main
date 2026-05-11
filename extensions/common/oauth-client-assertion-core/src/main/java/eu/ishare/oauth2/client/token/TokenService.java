package eu.ishare.oauth2.client.token;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import eu.ishare.oauth2.client.assertion.ClientAssertionService;
import eu.ishare.oauth2.client.assertion.OauthConfig;
import eu.ishare.oauth2.client.spi.TokenProvider;
import eu.ishare.oauth2.client.util.Result;
import org.apache.hc.client5.http.classic.methods.HttpPost;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.CloseableHttpResponse;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.core5.http.ContentType;
import org.apache.hc.core5.http.io.entity.StringEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Service for obtaining OAuth 2.0 access tokens using client assertions. This service implements
 * the TokenProvider interface and provides token acquisition, caching, and renewal functionality.
 */
public class TokenService implements TokenProvider {

    private static final Logger LOGGER = LoggerFactory.getLogger(TokenService.class);
    private final ClientAssertionService assertionService;
    private final TokenCache tokenCache;
    private final CloseableHttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final boolean enableCaching;

    /** Creates a new TokenService with default settings. */
    public TokenService() {
        this(new ClientAssertionService(), new TokenCache(), HttpClients.createDefault(), true);
    }

    /**
     * Creates a new TokenService with the specified parameters.
     *
     * @param assertionService The assertion service to use
     * @param tokenCache The token cache to use
     * @param httpClient The HTTP client to use
     * @param enableCaching Whether to enable token caching
     */
    public TokenService(
            ClientAssertionService assertionService,
            TokenCache tokenCache,
            CloseableHttpClient httpClient,
            boolean enableCaching) {
        this.assertionService = assertionService;
        this.tokenCache = tokenCache;
        this.httpClient = httpClient;
        this.objectMapper = new ObjectMapper();
        this.objectMapper.registerModule(new JavaTimeModule());
        this.enableCaching = enableCaching;
    }

    @Override
    public Result<TokenResponse> obtainToken(
            String tokenEndpoint,
            String clientAssertion,
            String grantType,
            String scope,
            Map<String, String> additionalParams) {
        try {
            Map<String, String> requestBody = buildRequestBody(clientAssertion, grantType, scope, additionalParams);
            String formData = buildFormData(requestBody);
            HttpPost request = createTokenRequest(tokenEndpoint, formData);
            TokenHttpResponse httpResponse = executeTokenRequest(request);
            return processTokenResponse(httpResponse.getBody(), httpResponse.getStatusCode());
        } catch (IOException e) {
            return Result.failure("Failed to obtain token: " + e.getMessage());
        }
    }

    @Override
    public Result<TokenResponse> obtainToken(
            String tokenEndpoint, String clientAssertion, String scope) {
        return obtainToken(tokenEndpoint, clientAssertion, "client_credentials", scope, null);
    }

    /**
     * Obtains an access token using the provided OAuth configuration.
     *
     * @param config The OAuth configuration
     * @return Result containing the token response or error information
     */
    public Result<TokenResponse> obtainAccessToken(OauthConfig config) {
        if (enableCaching) {
            var cacheKey = generateCacheKey(config);
            var cachedToken =
                    tokenCache.get(cacheKey, 30);
            if (cachedToken != null) {
                return Result.success(cachedToken);
            }
        }

        try {
            var clientAssertion = assertionService.createClientAssertion(config);

            Map<String, String> additional = new HashMap<>();
            if (config.getAdditionalParams() != null) {
                additional.putAll(config.getAdditionalParams());
            }
            if (config.getClientId() != null && !config.getClientId().isBlank()) {
                additional.put("client_id", config.getClientId());
            }

            Result<TokenResponse> result =
                    obtainToken(
                            config.getTokenEndpoint(),
                            clientAssertion,
                            config.getGrantType(),
                            config.getScope(),
                            additional);

            if (result.succeeded() && enableCaching) {
                String cacheKey = generateCacheKey(config);
                tokenCache.put(cacheKey, result.getContent());
            }

            return result;
        } catch (Exception e) {
            return Result.failure("Failed to obtain access token: " + e.getMessage());
        }
    }

    /**
     * Generates a cache key for the given configuration.
     *
     * @param config The OAuth configuration
     * @return A cache key string
     */
    private String generateCacheKey(OauthConfig config) {
        return String.format(
                "%s:%s:%s:%s",
                config.getClientId(),
                config.getTokenEndpoint(),
                config.getScope() != null ? config.getScope() : "",
                config.getAlgorithm());
    }

    /**
     * Gets the token cache used by this service.
     *
     * @return The token cache
     */
    public TokenCache getTokenCache() {
        return tokenCache;
    }

    /** Clears the token cache. */
    public void clearCache() {
        tokenCache.clear();
    }

    /**
     * Removes expired tokens from the cache.
     *
     * @return The number of expired tokens removed
     */
    public int removeExpiredTokens() {
        return tokenCache.removeExpired();
    }

    /**
     * Gets cache statistics.
     *
     * @return Cache statistics as a string
     */
    public String getCacheStats() {
        return tokenCache.getStats();
    }

    /**
     * Checks if caching is enabled.
     *
     * @return true if caching is enabled, false otherwise
     */
    public boolean isCachingEnabled() {
        return enableCaching;
    }

    /** Closes the HTTP client and cleans up resources. */
    public void close() {
        try {
            httpClient.close();
        } catch (IOException e) {
            LOGGER.error("Error closing HTTP client: {}", e.getMessage(), e);
        }
    }

    /**
     * Builds the request body map for OAuth token requests.
     */
    private Map<String, String> buildRequestBody(String clientAssertion, String grantType, String scope, Map<String, String> additionalParams) {
        Map<String, String> requestBody = new HashMap<>();
        requestBody.put("grant_type", grantType);
        requestBody.put("client_assertion_type", "urn:ietf:params:oauth:client-assertion-type:jwt-bearer");
        requestBody.put("client_assertion", clientAssertion);

        if (scope != null && !scope.trim().isEmpty()) {
            requestBody.put("scope", scope);
        }

        if (additionalParams != null) {
            requestBody.putAll(additionalParams);
        }

        return requestBody;
    }

    /**
     * Builds URL-encoded form data from request parameters.
     */
    private String buildFormData(Map<String, String> requestBody) {
        var formData = new StringBuilder();
        for (Map.Entry<String, String> entry : requestBody.entrySet()) {
            if (!formData.isEmpty()) {
                formData.append("&");
            }
            var encodedKey = URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8);
            var encodedValue = entry.getValue() == null ? "" : URLEncoder.encode(entry.getValue(), StandardCharsets.UTF_8);
            formData.append(encodedKey).append("=").append(encodedValue);
        }
        return formData.toString();
    }

    /**
     * Creates an HTTP POST request for token acquisition.
     */
    private HttpPost createTokenRequest(String tokenEndpoint, String formData) {
        var request = new HttpPost(tokenEndpoint);
        request.setHeader("Content-Type", "application/x-www-form-urlencoded");
        request.setHeader("Accept", "application/json");
        request.setEntity(new StringEntity(formData, ContentType.APPLICATION_FORM_URLENCODED));
        return request;
    }

    /**
     * Executes the HTTP request and returns response data.
     */
    private TokenHttpResponse executeTokenRequest(HttpPost request) throws IOException {
        try (CloseableHttpResponse response = httpClient.execute(request)) {
            int statusCode = response.getCode();
            String responseBody = new String(response.getEntity().getContent().readAllBytes(), StandardCharsets.UTF_8);
            return new TokenHttpResponse(statusCode, responseBody);
        }
    }

    /**
     * Processes the token response and returns a Result.
     */
    private Result<TokenResponse> processTokenResponse(String responseBody, int statusCode) throws IOException {
        if (statusCode >= 200 && statusCode < 300) {
            var tokenResponse = objectMapper.readValue(responseBody, TokenResponse.class);

            if (tokenResponse.getAccessToken() == null || tokenResponse.getAccessToken().isEmpty()) {
                return Result.failure("Token response missing access_token or invalid format: " + responseBody);
            }
            return Result.success(tokenResponse);
        }
        return Result.failure("Token request failed with status " + statusCode + ": " + responseBody);
    }

    /**
     * Simple wrapper for HTTP response data.
     */
    private static class TokenHttpResponse {
        private final int statusCode;
        private final String body;

        TokenHttpResponse(int statusCode, String body) {
            this.statusCode = statusCode;
            this.body = body;
        }

        int getStatusCode() {
            return statusCode;
        }

        String getBody() {
            return body;
        }
    }
}
