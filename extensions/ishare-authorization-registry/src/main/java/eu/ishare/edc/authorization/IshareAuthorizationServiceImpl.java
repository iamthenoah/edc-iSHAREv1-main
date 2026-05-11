package eu.ishare.edc.authorization;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import eu.ishare.edc.authorization.config.IshareAuthorizationRegistryConfig;
import eu.ishare.edc.authorization.domain.DelegationEvidence;
import eu.ishare.edc.authorization.domain.DelegationToken;
import eu.ishare.edc.authorization.domain.PolicySet;
import eu.ishare.edc.authorization.domain.PolicySetTarget;
import eu.ishare.edc.authorization.domain.PolicyTarget;
import eu.ishare.edc.authorization.domain.Rule;
import eu.ishare.edc.authorization.domain.Target;
import eu.ishare.edc.authorization.dto.request.DelegationPolicyRequest;
import eu.ishare.edc.authorization.dto.response.DelegationEvidenceInfo;
import eu.ishare.edc.authorization.dto.response.DelegationTokenResponse;
import eu.ishare.edc.authorization.result.VerificationResult;
import eu.ishare.edc.authorization.spi.IshareAuthorizationService;
import eu.ishare.oauth2.client.token.TokenService;
import eu.ishare.oauth2.client.util.Result;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.core5.http.ParseException;
import org.apache.hc.core5.http.io.entity.EntityUtils;
import org.apache.hc.core5.http.io.entity.StringEntity;
import org.apache.hc.core5.http.io.support.ClassicRequestBuilder;
import org.eclipse.edc.spi.monitor.Monitor;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;

/**
 * Implementation of the iSHARE Authorization Registry service.
 * Handles authentication, token management, and API calls to the iSHARE authorization registry.
 */
public class IshareAuthorizationServiceImpl implements IshareAuthorizationService {

    private static final String CONTENT_TYPE_JSON = "application/json";
    private static final long ONE_YEAR_IN_SECONDS = 365L * 24 * 60 * 60; // 31,536,000 seconds
    private static final int DEFAULT_MAX_DELEGATION_DEPTH = 1;
    private static final String DEFAULT_ATTRIBUTE_WILDCARD = "*";
    private static final String DEFAULT_ACTION = "odrl:use";
    private static final String DEFAULT_EFFECT = "Permit";

    private final IshareAuthorizationRegistryConfig config;
    private final TokenService tokenService;
    private final CloseableHttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final Monitor monitor;

    public IshareAuthorizationServiceImpl(
            IshareAuthorizationRegistryConfig config,
            TokenService tokenService,
            Monitor monitor) {
        this(config, tokenService, HttpClients.createDefault(), monitor);
    }

    public IshareAuthorizationServiceImpl(
            IshareAuthorizationRegistryConfig config,
                                          TokenService tokenService,
                                          CloseableHttpClient httpClient,
                                          Monitor monitor) {
        this.config = config;
        this.tokenService = tokenService;
        this.httpClient = httpClient;
        this.objectMapper = new ObjectMapper();
        this.monitor = monitor;
    }

    @Override
    public Result<VerificationResult> verifyDelegationEvidenceLicence(String policyIssuer, String accessSubject, String resourceType, String resourceIdentifier, String licenceId) {
        if (policyIssuer == null || policyIssuer.trim().isEmpty()) {
            return Result.failure("Policy issuer cannot be null or empty");
        }

        if (accessSubject == null || accessSubject.trim().isEmpty()) {
            return Result.failure("Access subject cannot be null or empty");
        }

        if (resourceType == null || resourceType.trim().isEmpty()) {
            return Result.failure("Resource type cannot be null or empty");
        }

        if (resourceIdentifier == null || resourceIdentifier.trim().isEmpty()) {
            return Result.failure("Resource identifier cannot be null or empty");
        }

        if (licenceId == null || licenceId.trim().isEmpty()) {
            return Result.failure("Licence ID cannot be null or empty");
        }

        try {
            var delegationToken = queryDelegationEvidence(policyIssuer, accessSubject, resourceType, resourceIdentifier);
            if (delegationToken.failed()) {
                return Result.failure(delegationToken.getFailureDetail());
            }

            // Verify effect is Permit
            if (!hasPermitEffect(delegationToken.getContent())) {
                monitor.warning(String.format("No Permit effect found in delegation token for subject '%s'", accessSubject));
                return Result.failure("No Permit effect found in delegation evidence");
            }

            var result = performLicenceVerification(delegationToken.getContent(), accessSubject, licenceId);
            monitor.info(String.format("Successfully verified licence for access subject '%s' with licence '%s'",
                    accessSubject, licenceId));
            return Result.success(result);

        } catch (Exception e) {
            monitor.severe("Failed to verify licence for access subject: " + accessSubject, e);
            return Result.failure("Licence verification failed: " + e.getMessage());
        }
    }

    @Override
    public Result<VerificationResult> verifyDelegationEvidenceRegistry(String policyIssuer, String accessSubject, String resourceType, String resourceIdentifier, String registryId) {
        if (policyIssuer == null || policyIssuer.trim().isEmpty()) {
            return Result.failure("Policy issuer cannot be null or empty");
        }

        if (accessSubject == null || accessSubject.trim().isEmpty()) {
            return Result.failure("Access subject cannot be null or empty");
        }

        if (resourceType == null || resourceType.trim().isEmpty()) {
            return Result.failure("Resource type cannot be null or empty");
        }

        if (resourceIdentifier == null || resourceIdentifier.trim().isEmpty()) {
            return Result.failure("Resource identifier cannot be null or empty");
        }

        if (registryId == null || registryId.trim().isEmpty()) {
            return Result.failure("Registry ID cannot be null or empty");
        }

        try {
            var delegationToken = queryDelegationEvidence(policyIssuer, accessSubject, resourceType, resourceIdentifier);
            if (delegationToken.failed()) {
                return Result.failure(delegationToken.getFailureDetail());
            }

            // Verify effect is Permit
            if (!hasPermitEffect(delegationToken.getContent())) {
                monitor.warning(String.format("No Permit effect found in delegation token for subject '%s'", accessSubject));
                return Result.failure("No Permit effect found in delegation evidence");
            }

            var result = performRegistryVerification(delegationToken.getContent(), accessSubject, registryId);
            monitor.info(String.format("Successfully verified registry for access subject '%s' with registry '%s'",
                    accessSubject, registryId));
            return Result.success(result);

        } catch (Exception e) {
            monitor.severe("Failed to verify registry for access subject: " + accessSubject, e);
            return Result.failure("Registry verification failed: " + e.getMessage());
        }
    }

    @Override
    public Result<DelegationEvidenceInfo> getDelegationEvidence(String policyIssuer, String accessSubject, String resourceType, String resourceIdentifier) {
        if (policyIssuer == null || policyIssuer.trim().isEmpty()) {
            return Result.failure("Policy issuer cannot be null or empty");
        }

        if (accessSubject == null || accessSubject.trim().isEmpty()) {
            return Result.failure("Access subject cannot be null or empty");
        }

        if (resourceType == null || resourceType.trim().isEmpty()) {
            return Result.failure("Resource type cannot be null or empty");
        }

        if (resourceIdentifier == null || resourceIdentifier.trim().isEmpty()) {
            return Result.failure("Resource identifier cannot be null or empty");
        }

        try {
            var delegationToken = queryDelegationEvidence(policyIssuer, accessSubject, resourceType, resourceIdentifier);
            if (delegationToken.failed()) {
                return Result.failure(delegationToken.getFailureDetail());
            }

            var delegationInfo = DelegationEvidenceInfo.from(delegationToken.getContent());
            monitor.info(String.format("Successfully retrieved delegation evidence for access subject '%s'", accessSubject));
            return Result.success(delegationInfo);
        } catch (Exception e) {
            monitor.severe("Failed to get delegation evidence for access subject: " + accessSubject, e);
            return Result.failure("Delegation evidence retrieval failed: " + e.getMessage());
        }
    }

    @Override
    public boolean isAvailable() {
        try {
            config.validate();
            return true;
        } catch (Exception e) {
            monitor.warning("Authorization service is not available: " + e.getMessage());
            return false;
        }
    }

    /**
     * Queries the iSHARE authorization registry for delegation evidence.
     * Combines authentication, request creation, execution, validation, and parsing into a single operation.
     *
     * @param policyIssuer the policy issuer
     * @param accessSubject the access subject requesting access
     * @param resourceType the type of resource being accessed
     * @param resourceIdentifier the identifier of the resource
     * @return Result containing the parsed and validated DelegationToken or error message
     */
    private Result<DelegationToken> queryDelegationEvidence(String policyIssuer, String accessSubject, String resourceType, String resourceIdentifier) {
        try {
            var accessToken = getValidAccessToken();
            if (accessToken.failed()) {
                return Result.failure("Failed to obtain access token: " + accessToken.getFailureDetail());
            }

            var requestBody = createDelegationRequest(policyIssuer, accessSubject, resourceType, resourceIdentifier);
            var request = ClassicRequestBuilder.post(config.getDelegationEndpoint())
                    .setHeader("Authorization", "Bearer " + accessToken.getContent())
                    .setHeader("Accept", CONTENT_TYPE_JSON)
                    .setHeader("Content-Type", CONTENT_TYPE_JSON)
                    .setEntity(new StringEntity(requestBody, StandardCharsets.UTF_8))
                    .build();

            var response = httpClient.execute(request, r -> {
                int statusCode = r.getCode();
                String responseBody = "";
                if (r.getEntity() != null) {
                    try {
                        responseBody = EntityUtils.toString(r.getEntity(), StandardCharsets.UTF_8);
                    } catch (ParseException e) {
                        throw new IOException("Failed to parse HTTP response", e);
                    }
                }
                return new HttpResponse(statusCode, responseBody);
            });

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                var delegationToken = parseDelegationTokenFromResponse(response.body(), accessSubject);

                if (delegationToken == null) {
                    monitor.warning(String.format("Failed to parse delegation token for access subject '%s'", accessSubject));
                    return Result.failure("Failed to parse delegation evidence");
                }

                monitor.debug(String.format("Successfully obtained delegation evidence for access subject '%s'", accessSubject));
                return Result.success(delegationToken);
            } else {
                monitor.warning(String.format("Authorization registry returned status %d for access subject '%s'",
                        response.statusCode(), accessSubject));
                return Result.failure("Authorization registry responded with status: " + response.statusCode());
            }
        } catch (Exception e) {
            monitor.severe("Failed to query authorization registry for access subject: " + accessSubject, e);
            return Result.failure("Delegation evidence query failed: " + e.getMessage());
        }
    }

    Result<String> getValidAccessToken() {
        try {
            var oauthConfig = config.createOauthConfigBuilder()
                    .clientId(config.getClientId())
                    .audience(config.getAudience())
                    .issuer(config.getClientId())
                    .scope(config.getScope())
                    .build();

            var tokenResult = tokenService.obtainAccessToken(oauthConfig);
            if (tokenResult.succeeded()) {
                return Result.success(tokenResult.getContent().getAccessToken());
            } else {
                return Result.failure(tokenResult.getFailureDetail());
            }
        } catch (Exception e) {
            return Result.failure("Failed to create access token: " + e.getMessage());
        }
    }

    /**
     * Creates a delegation request for querying the authorization registry.
     * This method builds a generic query request with wildcards to check if ANY delegation exists
     * for the given resource. The hardcoded values are intentional for query purposes:
     * - attributes: "*" (wildcard to match any attributes)
     * - actions: "odrl:use" (standard action for querying)
     * - effect: "Permit" (we're looking for permitted delegations)
     *
     * @param policyIssuer the policy issuer
     * @param accessSubject the access subject
     * @param resourceType the resource type
     * @param resourceIdentifier the resource identifier
     * @return JSON string for the delegation query request
     * @throws JsonProcessingException if JSON serialization fails
     */
    private String createDelegationRequest(String policyIssuer, String accessSubject, String resourceType, String resourceIdentifier) throws JsonProcessingException {
        var root = objectMapper.createObjectNode();
        var delegationRequest = root.putObject("delegationRequest");
        delegationRequest.put("policyIssuer", policyIssuer);

        delegationRequest.putObject("target")
                .put("accessSubject", accessSubject);

        var policySets = delegationRequest.putArray("policySets");
        var policySet = policySets.addObject();
        var policies = policySet.putArray("policies");
        var policy = policies.addObject();

        var targetNode = policy.putObject("target");
        var resourceNode = targetNode.putObject("resource");
        resourceNode.put("type", resourceType);

        var identifiers = resourceNode.putArray("identifiers");
        identifiers.add(resourceIdentifier);

        var attributes = resourceNode.putArray("attributes");
        attributes.add(DEFAULT_ATTRIBUTE_WILDCARD);

        var actions = targetNode.putArray("actions");
        actions.add(DEFAULT_ACTION);

        var rules = policy.putArray("rules");
        var rule = rules.addObject();
        rule.put("effect", DEFAULT_EFFECT);

        return objectMapper.writeValueAsString(root);
    }

    /**
     * Parses the authorization registry response and extracts the validated delegation token.
     * Combines JWT decoding, parsing, and validation into a single operation.
     *
     * @param responseBody the HTTP response body from the authorization registry
     * @param expectedAccessSubject the expected access subject (for validation)
     * @return The parsed and validated DelegationToken, or null if parsing/validation fails
     */
    private DelegationToken parseDelegationTokenFromResponse(String responseBody, String expectedAccessSubject) {
        try {
            var delegationResponse = objectMapper.readValue(responseBody, DelegationTokenResponse.class);
            var jwtToken = delegationResponse.delegationToken();

            if (jwtToken == null || jwtToken.isBlank()) {
                monitor.warning("Delegation response did not contain a delegation token");
                return null;
            }

            var parts = jwtToken.split("\\.");
            if (parts.length < 2) {
                monitor.warning("Invalid JWT format in delegation token");
                return null;
            }

            var decoder = Base64.getUrlDecoder();
            var payloadJson = new String(decoder.decode(parts[1]), StandardCharsets.UTF_8);

            var delegationToken = objectMapper.readValue(payloadJson, DelegationToken.class);

            if (delegationToken.delegationEvidence() == null) {
                monitor.warning("Delegation evidence was not present in token payload");
                return null;
            }

            if (delegationToken.isExpired()) {
                monitor.warning("Delegation token has expired");
                return null;
            }

            if (!delegationToken.delegationEvidence().isTimeValid()) {
                monitor.warning("Delegation evidence is not currently valid based on time constraints");
                return null;
            }

            if (delegationToken.audience() == null || !delegationToken.audience().equals(config.getClientId())) {
                monitor.warning(String.format("Token audience '%s' does not match expected client ID '%s'",
                        delegationToken.audience(), config.getClientId()));
                return null;
            }

            if (delegationToken.subject() == null || !delegationToken.subject().equals(expectedAccessSubject)) {
                monitor.warning(String.format("Token subject '%s' does not match expected access subject '%s'",
                        delegationToken.subject(), expectedAccessSubject));
                return null;
            }

            return delegationToken;

        } catch (IllegalArgumentException e) {
            monitor.warning("Failed to decode JWT in delegation response", e);
            return null;
        } catch (IOException e) {
            monitor.warning("Failed to parse delegation response", e);
            return null;
        }
    }

    /**
     * Checks if the delegation token contains at least one rule with a Permit effect.
     *
     * @param delegationToken the parsed delegation token
     * @return true if Permit effect is found, false otherwise
     */
    private boolean hasPermitEffect(DelegationToken delegationToken) {
        if (delegationToken.delegationEvidence() == null) {
            return false;
        }

        var evidence = delegationToken.delegationEvidence();
        if (evidence.policySets() == null || evidence.policySets().isEmpty()) {
            return false;
        }

        return evidence.policySets().stream()
                .flatMap(policySet -> policySet.policies().stream())
                .flatMap(policy -> policy.rules().stream())
                .anyMatch(Rule::isPermit);
    }

    /**
     * Performs license verification on the delegation token.
     *
     * @param delegationToken the parsed delegation token
     * @param accessSubject the access subject
     * @param licenceId the license ID to verify
     * @return VerificationResult containing the verification outcome
     */
    private VerificationResult performLicenceVerification(DelegationToken delegationToken, String accessSubject, String licenceId) {
        var evidence = delegationToken.delegationEvidence();

        boolean licenseFound = evidence.policySets().stream()
                .filter(policySet -> policySet.target() != null && policySet.target().environment() != null)
                .flatMap(policySet -> policySet.target().environment().licenses().stream())
                .anyMatch(license -> license.equalsIgnoreCase(licenceId));

        if (licenseFound) {
            monitor.debug(String.format("License '%s' found in delegation token for subject '%s'",
                    licenceId, accessSubject));
            return new VerificationResult(
                    true,
                    "License verification successful",
                    delegationToken.issuer(),
                    accessSubject,
                    evidence.policyIssuer()
            );
        } else {
            monitor.warning(String.format("License '%s' not found in delegation token for subject '%s'",
                    licenceId, accessSubject));
            return new VerificationResult(
                    false,
                    "Required license not found in delegation evidence",
                    delegationToken.issuer(),
                    accessSubject,
                    evidence.policyIssuer()
            );
        }
    }

    /**
     * Performs registry verification on the delegation token.
     * Verifies that the token issuer matches the expected registry ID.
     *
     * @param delegationToken the parsed delegation token
     * @param accessSubject the access subject
     * @param registryId the expected registry ID
     * @return VerificationResult containing the verification outcome
     */
    private VerificationResult performRegistryVerification(DelegationToken delegationToken, String accessSubject, String registryId) {
        var evidence = delegationToken.delegationEvidence();
        String tokenIssuer = delegationToken.issuer();

        if (tokenIssuer == null || tokenIssuer.isEmpty()) {
            monitor.warning(String.format("Token issuer is null or empty for subject '%s'", accessSubject));
            return new VerificationResult(
                    false,
                    "Token issuer is not present",
                    null,
                    accessSubject,
                    evidence.policyIssuer()
            );
        }

        boolean registryMatches = tokenIssuer.equalsIgnoreCase(registryId);

        if (registryMatches) {
            monitor.debug(String.format("Registry verification successful: token issuer '%s' matches expected registry '%s' for subject '%s'",
                    tokenIssuer, registryId, accessSubject));
            return new VerificationResult(
                    true,
                    "Registry verification successful",
                    tokenIssuer,
                    accessSubject,
                    evidence.policyIssuer()
            );
        } else {
            monitor.warning(String.format("Registry verification failed: token issuer '%s' does not match expected registry '%s' for subject '%s'",
                    tokenIssuer, registryId, accessSubject));
            return new VerificationResult(
                    false,
                    String.format("Token issuer '%s' does not match expected registry '%s'", tokenIssuer, registryId),
                    tokenIssuer,
                    accessSubject,
                    evidence.policyIssuer()
            );
        }
    }

    @Override
    public Result<String> createDelegationPolicy(
            String policyIssuer,
            String accessSubject,
            String resourceType,
            String resourceIdentifier,
            List<String> actions,
            Long notBefore,
            Long notOnOrAfter,
            Integer maxDelegationDepth,
            List<String> licences) {
        
        if (policyIssuer == null || policyIssuer.trim().isEmpty()) {
            return Result.failure("Policy issuer cannot be null or empty");
        }
        if (accessSubject == null || accessSubject.trim().isEmpty()) {
            return Result.failure("Access subject cannot be null or empty");
        }
        if (resourceType == null || resourceType.trim().isEmpty()) {
            return Result.failure("Resource type cannot be null or empty");
        }
        if (resourceIdentifier == null || resourceIdentifier.trim().isEmpty()) {
            return Result.failure("Resource identifier cannot be null or empty");
        }
        if (actions == null || actions.isEmpty()) {
            return Result.failure("Actions list cannot be null or empty");
        }
        if (licences == null || licences.isEmpty()) {
            return Result.failure("Licences list cannot be null or empty");
        }

        if (notBefore != null && notOnOrAfter != null && notBefore >= notOnOrAfter) {
            return Result.failure("notBefore must be less than notOnOrAfter");
        }

        monitor.debug(String.format("Creating delegation policy for issuer '%s', subject '%s', resource '%s:%s'",
                policyIssuer, accessSubject, resourceType, resourceIdentifier));

        try {
            var accessToken = getValidAccessToken();
            if (accessToken.failed()) {
                return Result.failure("Failed to obtain access token: " + accessToken.getFailureDetail());
            }

            var requestBody = buildPolicyCreationRequest(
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

            var request = ClassicRequestBuilder.post(config.getPolicyEndpoint())
                    .setHeader("Authorization", "Bearer " + accessToken.getContent())
                    .setHeader("Accept", CONTENT_TYPE_JSON)
                    .setHeader("Content-Type", CONTENT_TYPE_JSON)
                    .setEntity(new StringEntity(requestBody, StandardCharsets.UTF_8))
                    .build();

            var response = httpClient.execute(request, r -> {
                int statusCode = r.getCode();
                String responseBody = "";
                if (r.getEntity() != null) {
                    try {
                        responseBody = EntityUtils.toString(r.getEntity(), StandardCharsets.UTF_8);
                    } catch (ParseException e) {
                        throw new IOException("Failed to parse HTTP response", e);
                    }
                }
                return new HttpResponse(statusCode, responseBody);
            });

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                monitor.info(String.format("Successfully created delegation policy for subject '%s'", accessSubject));
                
                if (response.body() == null || response.body().isBlank()) {
                    monitor.warning("Authorization registry returned empty response body");
                    return Result.failure("Empty response from authorization registry");
                }
                
                try {
                    var policyTokenResponse = objectMapper.readTree(response.body());
                    if (policyTokenResponse.has("policy_token") && !policyTokenResponse.get("policy_token").isNull()) {
                        var policyToken = policyTokenResponse.get("policy_token").asText();
                        if (policyToken != null && !policyToken.isBlank()) {
                            return Result.success(policyToken);
                        }
                    }
                    monitor.debug("policy_token field not found in response, using raw response body");
                    return Result.success(response.body());
                } catch (JsonProcessingException e) {
                    monitor.warning("Failed to parse policy creation response as JSON, using raw body", e);
                    return Result.success(response.body());
                }
            } else {
                monitor.warning(String.format("Authorization registry returned status %d when creating policy for subject '%s': %s",
                        response.statusCode(), accessSubject, response.body()));
                return Result.failure("Authorization registry responded with status: " + response.statusCode() + 
                        " - " + response.body());
            }
        } catch (Exception e) {
            monitor.severe("Failed to create delegation policy for access subject: " + accessSubject, e);
            return Result.failure("Policy creation failed: " + e.getMessage());
        }
    }

    /**
     * Builds the JSON request body for creating a delegation policy.
     *
     * @param policyIssuer the policy issuer
     * @param accessSubject the access subject
     * @param resourceType the resource type
     * @param resourceIdentifier the resource identifier
     * @param actions list of permitted actions
     * @param notBefore validity start timestamp (optional)
     * @param notOnOrAfter validity end timestamp (optional)
     * @param maxDelegationDepth maximum delegation depth (optional)
     * @param licences list of licences (required)
     * @return JSON string for the request body
     * @throws JsonProcessingException if JSON serialization fails
     */
    private String buildPolicyCreationRequest(
            String policyIssuer,
            String accessSubject,
            String resourceType,
            String resourceIdentifier,
            List<String> actions,
            Long notBefore,
            Long notOnOrAfter,
            Integer maxDelegationDepth,
            List<String> licences) throws JsonProcessingException {
        
        long currentTime = System.currentTimeMillis() / 1000;
        long effectiveNotBefore = notBefore != null ? notBefore : currentTime;
        long effectiveNotOnOrAfter = notOnOrAfter != null ? notOnOrAfter : currentTime + ONE_YEAR_IN_SECONDS;
        int effectiveMaxDelegationDepth = maxDelegationDepth != null ? maxDelegationDepth : DEFAULT_MAX_DELEGATION_DEPTH;
        
        var policySetResource = new eu.ishare.edc.authorization.domain.Resource(
                resourceType,
                List.of(resourceIdentifier),
                List.of(DEFAULT_ATTRIBUTE_WILDCARD)
        );
        
        var environment = new PolicySetTarget.Environment(licences);
        
        var policySetTarget = new PolicySetTarget(policySetResource, environment);
        
        var policyResource = new eu.ishare.edc.authorization.domain.Resource(
                resourceType,
                List.of(resourceIdentifier),
                List.of(DEFAULT_ATTRIBUTE_WILDCARD)
        );
        
        var policyTarget = new PolicyTarget(policyResource, actions);
        
        var rule = new Rule(DEFAULT_EFFECT);
        
        var policy = new eu.ishare.edc.authorization.domain.Policy(policyTarget, List.of(rule));
        
        var policySet = new PolicySet(effectiveMaxDelegationDepth, policySetTarget, List.of(policy));
        
        var delegationEvidence = new DelegationEvidence(
                effectiveNotBefore,
                effectiveNotOnOrAfter,
                policyIssuer,
                new Target(accessSubject),
                List.of(policySet)
        );
        
        var request = new DelegationPolicyRequest(delegationEvidence);
        
        return objectMapper.writeValueAsString(request);
    }

    record HttpResponse(int statusCode, String body) {
    }
}
