package eu.ishare.oauth2.client.spi;

import eu.ishare.oauth2.client.token.TokenResponse;
import eu.ishare.oauth2.client.util.Result;

import java.util.Map;

/**
 * Provider interface for obtaining OAuth 2.0 access tokens using client assertions. This interface
 * abstracts the token acquisition process and provides a consistent API for different token
 * acquisition strategies.
 */
public interface TokenProvider {

    /**
     * Obtains an access token using client assertion authentication.
     *
     * @param tokenEndpoint The OAuth 2.0 token endpoint URL
     * @param clientAssertion The JWT client assertion for authentication
     * @param grantType The OAuth 2.0 grant type (e.g., "client_credentials")
     * @param scope The requested scope (optional, can be null)
     * @param additionalParams Additional parameters to include in the token request
     * @return Result containing the token response or error information
     */
    Result<TokenResponse> obtainToken(
            String tokenEndpoint,
            String clientAssertion,
            String grantType,
            String scope,
            Map<String, String> additionalParams);

    /**
     * Obtains an access token using client credentials grant with the specified scope. This is a
     * convenience method that uses "client_credentials" as the grant type.
     *
     * @param tokenEndpoint The OAuth 2.0 token endpoint URL
     * @param clientAssertion The JWT client assertion for authentication
     * @param scope The requested scope (optional, can be null)
     * @return Result containing the token response or error information
     */
    Result<TokenResponse> obtainToken(String tokenEndpoint, String clientAssertion, String scope);
}
