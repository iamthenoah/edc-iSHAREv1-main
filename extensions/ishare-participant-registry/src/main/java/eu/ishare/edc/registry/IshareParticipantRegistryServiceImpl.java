package eu.ishare.edc.registry;

import com.fasterxml.jackson.databind.ObjectMapper;
import eu.ishare.edc.registry.config.IshareParticipantRegistryConfig;
import eu.ishare.edc.registry.model.MembershipStatus;
import eu.ishare.edc.registry.model.ParticipantInfo;
import eu.ishare.edc.registry.model.PartiesTokenResponse;
import eu.ishare.edc.registry.model.RegistryParty;
import eu.ishare.edc.registry.model.VerificationResult;
import eu.ishare.edc.registry.spi.IshareParticipantRegistryService;
import eu.ishare.oauth2.client.assertion.OauthConfig;
import eu.ishare.oauth2.client.token.TokenService;
import eu.ishare.oauth2.client.util.Result;
import org.apache.hc.client5.http.classic.methods.HttpGet;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.core5.http.ClassicHttpRequest;
import org.apache.hc.core5.http.ParseException;
import org.apache.hc.core5.http.io.entity.EntityUtils;
import org.eclipse.edc.spi.monitor.Monitor;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.Base64;

/**
 * Implementation of the iSHARE Participant Registry service.
 * Handles authentication, token management, and API calls to the iSHARE registry.
 */
public class IshareParticipantRegistryServiceImpl implements IshareParticipantRegistryService {

    private final IshareParticipantRegistryConfig config;
    private final TokenService tokenService;
    private final CloseableHttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final Monitor monitor;

    public IshareParticipantRegistryServiceImpl(
            IshareParticipantRegistryConfig config,
            TokenService tokenService,
            CloseableHttpClient httpClient,
            Monitor monitor) {
        this.config = config;
        this.tokenService = tokenService;
        this.httpClient = httpClient;
        this.objectMapper = new ObjectMapper();
        this.monitor = monitor;
    }

    public IshareParticipantRegistryServiceImpl(
            IshareParticipantRegistryConfig config,
            TokenService tokenService,
            Monitor monitor) {
        this(config, tokenService, HttpClients.createDefault(), monitor);
    }

    @Override
    public Result<VerificationResult> verifyDataspaceMembership(String participantId, String dataspaceId) {
        if (participantId == null || participantId.trim().isEmpty()) {
            return Result.failure("Participant ID cannot be null or empty");
        }

        if (dataspaceId == null || dataspaceId.trim().isEmpty()) {
            return Result.failure("Dataspace ID cannot be null or empty");
        }

        try {
            var participant = queryParticipant(participantId);
            if (participant.failed()) {
                return Result.failure(participant.getFailureDetail());
            }

            var result = performMembershipVerification(participant.getContent(), participantId, dataspaceId);
            monitor.info(String.format("Successfully verified membership for participant '%s' in dataspace '%s'",
                    participantId, dataspaceId));
            return Result.success(result);
        } catch (Exception e) {
            monitor.severe("Failed to verify membership for participant: " + participantId, e);
            return Result.failure("Membership verification failed: " + e.getMessage());
        }
    }

    @Override
    public Result<VerificationResult> verifyDataspaceAgreement(String participantId, String dataspaceAgreementId) {
        if (participantId == null || participantId.trim().isEmpty()) {
            return Result.failure("Participant ID cannot be null or empty");
        }

        if (dataspaceAgreementId == null || dataspaceAgreementId.trim().isEmpty()) {
            return Result.failure("Agreement ID cannot be null or empty");
        }

        // Parse agreement ID format: "dataspace_id:type:hash"
        var parts = dataspaceAgreementId.split(":", 2);
        if (parts.length != 2) {
            return Result.failure(String.format(
                    "Invalid agreement ID format '%s'. Expected format: 'dataspace_id:type:hash'", dataspaceAgreementId));
        }

        var dataspaceId = parts[0];
        var agreementType = parts[1];

        try {
            var participant = queryParticipant(participantId);
            if (participant.failed()) {
                return Result.failure(participant.getFailureDetail());
            }

            var result = performAgreementVerification(
                    participant.getContent(), participantId, dataspaceId, agreementType);
            monitor.info(String.format(
                    "Successfully verified agreement for participant '%s' with agreement '%s'",
                    participantId, dataspaceAgreementId));
            return Result.success(result);
        } catch (Exception e) {
            monitor.severe("Failed to verify agreement for participant: " + participantId, e);
            return Result.failure("Agreement verification failed: " + e.getMessage());
        }
    }

    @Override
    public Result<VerificationResult> verifyRole(String participantId, String roleId) {
        if (participantId == null || participantId.trim().isEmpty()) {
            return Result.failure("Participant ID cannot be null or empty");
        }

        if (roleId == null || roleId.trim().isEmpty()) {
            return Result.failure("Role ID cannot be null or empty");
        }

        try {
            var participant = queryParticipant(participantId);
            if (participant.failed()) {
                return Result.failure(participant.getFailureDetail());
            }

            var result = performRoleVerification(participant.getContent(), participantId, roleId);
            monitor.info(String.format(
                    "Successfully verified role for participant '%s' with role '%s'",
                    participantId, roleId));
            return Result.success(result);
        } catch (Exception e) {
            monitor.severe("Failed to verify role for participant: " + participantId, e);
            return Result.failure("Role verification failed: " + e.getMessage());
        }
    }

    @Override
    public Result<ParticipantInfo> getParticipantInfo(String participantId) {
        if (participantId == null || participantId.trim().isEmpty()) {
            return Result.failure("Participant ID cannot be null or empty");
        }

        try {
            var participant = queryParticipant(participantId);
            if (participant.failed()) {
                return Result.failure(participant.getFailureDetail());
            }

            var registryParty = participant.getContent();
            var participantInfo = new ParticipantInfo(
                    registryParty.id(),
                    registryParty.alsoKnownAs(),
                    registryParty.partyId(),
                    participantId,
                    registryParty.partyName(),
                    resolveMembershipStatus(registryParty),
                    null,
                    registryParty.roles(),
                    registryParty.agreements(),
                    null
            );

            monitor.info(String.format("Successfully retrieved participant info for: %s", participantId));
            return Result.success(participantInfo);
        } catch (Exception e) {
            monitor.severe("Failed to get participant info for: " + participantId, e);
            return Result.failure("Participant info retrieval failed: " + e.getMessage());
        }
    }

    @Override
    public boolean isAvailable() {
        try {
            config.validate();
            return true;
        } catch (Exception e) {
            monitor.warning("Registry service is not available: " + e.getMessage());
            return false;
        }
    }

    /**
     * Queries the iSHARE registry for a participant by ID.
     * Combines authentication, request creation, execution, and response parsing into a single operation.
     * The registry searches the id parameter against the party's id and alsoKnownAs fields.
     *
     * @param participantId The participant ID to query (matches against id or alsoKnownAs)
     * @return Result containing the participant data or error message
     */
    private Result<RegistryParty> queryParticipant(String participantId) {
        try {
            // Get access token
            var accessToken = getValidAccessToken();
            if (accessToken.failed()) {
                return Result.failure("Failed to obtain access token: " + accessToken.getFailureDetail());
            }

            // Create and execute request - id parameter matches against party id and alsoKnownAs
            var url = config.getPartiesEndpoint() + "?id=" + participantId;
            var request = new HttpGet(url);
            request.setHeader("Authorization", "Bearer " + accessToken.getContent());
            request.setHeader("Accept", "application/json");

            var response = executeRequest(request);

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                var participant = parseParticipantFromResponse(response.body());

                if (participant == null) {
                    monitor.debug(String.format("Participant '%s' not found in registry response", participantId));
                    return Result.failure("Participant not found: " + participantId);
                }

                return Result.success(participant);
            } else {
                monitor.warning(String.format("Registry query failed for participant '%s' with status: %d",
                        participantId, response.statusCode()));
                return Result.failure("Registry returned status: " + response.statusCode());
            }
        } catch (Exception e) {
            monitor.severe("Failed to query registry for participant: " + participantId, e);
            return Result.failure("Registry query failed: " + e.getMessage());
        }
    }

    Result<String> getValidAccessToken() {
        try {
            var oauthConfig = OauthConfig.builder()
                    .clientId(config.getClientId())
                    .audience(config.getAudience())
                    .tokenEndpoint(config.getTokenEndpoint())
                    .issuer(config.getClientId())
                    .privateKey(config.getPrivateKey())
                    .certificateChain(config.getCertificateChain())
                    .algorithm("RS256")
                    .scope("iSHARE")
                    .grantType("client_credentials")
                    .ttlSeconds(config.getTtlSeconds())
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

    private HttpResponse executeRequest(ClassicHttpRequest request) throws IOException {
        return httpClient.execute(request, response -> {
            int statusCode = response.getCode();
            String body = "";
            if (response.getEntity() != null) {
                try {
                    body = EntityUtils.toString(response.getEntity(), StandardCharsets.UTF_8);
                } catch (ParseException e) {
                    throw new IOException("Failed to parse HTTP response", e);
                }
            }
            return new HttpResponse(statusCode, body);
        });
    }

    /**
     * Parses the registry response body and extracts the first participant.
     * Combines JWT decoding, response parsing, and participant extraction into a single operation.
     *
     * @param responseBody The raw HTTP response body from the registry
     * @return The first participant from the response, or null if not found or parsing fails
     */
    private RegistryParty parseParticipantFromResponse(String responseBody) {
        try {
            // Extract parties_token from response
            var root = objectMapper.readTree(responseBody);
            var partiesTokenNode = root.get("parties_token");
            if (partiesTokenNode == null || !partiesTokenNode.isTextual()) {
                monitor.debug("No parties_token found in registry response");
                return null;
            }

            // Decode JWT payload
            var jwt = partiesTokenNode.asText();
            var parts = jwt.split("\\.");
            if (parts.length < 2) {
                monitor.debug("Invalid JWT format in parties_token");
                return null;
            }

            var decoder = Base64.getUrlDecoder();
            var payload = new String(decoder.decode(parts[1]), StandardCharsets.UTF_8);

            // Parse payload to PartiesTokenResponse
            var partiesTokenResponse = objectMapper.readValue(payload, PartiesTokenResponse.class);

            // Extract first participant from data array
            if (partiesTokenResponse == null || partiesTokenResponse.partiesInfo() == null) {
                return null;
            }

            var data = partiesTokenResponse.partiesInfo().data();
            if (data == null || data.isEmpty()) {
                return null;
            }

            return data.get(0);

        } catch (IllegalArgumentException e) {
            monitor.warning("Failed to decode JWT in registry response", e);
            return null;
        } catch (IOException e) {
            monitor.warning("Failed to parse registry response", e);
            return null;
        }
    }

    private VerificationResult performMembershipVerification(
            RegistryParty participant,
            String participantId,
            String dataspaceId) {

        // Check 1: Status must be active
        var statusString = resolveMembershipStatus(participant);
        var status = MembershipStatus.fromString(statusString);

        if (status != MembershipStatus.ACTIVE) {
            monitor.debug(String.format("Participant '%s' status is '%s', not ACTIVE", participantId, status.wireValue()));
            return VerificationResult.success(false, participantId, status.wireValue());
        }

        // Check 2: Must have AccessionAgreement with matching dataspace_id
        var agreements = participant.agreements();
        if (agreements == null || agreements.isEmpty()) {
            monitor.debug(String.format("Participant '%s' has no agreements", participantId));
            return VerificationResult.success(false, participantId, "NO_AGREEMENTS");
        }

        var hasValidAccessionAgreement = agreements.stream()
                .filter(agreement -> "AccessionAgreement".equals(agreement.type()))
                .filter(agreement -> "Accepted".equalsIgnoreCase(agreement.status()))
                .anyMatch(agreement -> {
                    var agreementDataspaceId = agreement.dataspaceId();
                    // dataspace_id is required in agreements
                    if (agreementDataspaceId == null || agreementDataspaceId.isBlank()) {
                        monitor.debug("Agreement has no dataspace_id, skipping");
                        return false;
                    }
                    var matches = agreementDataspaceId.equals(dataspaceId);
                    monitor.debug(String.format("Agreement dataspace_id '%s' %s required '%s'",
                            agreementDataspaceId, matches ? "matches" : "does not match", dataspaceId));
                    return matches;
                });

        if (!hasValidAccessionAgreement) {
            monitor.debug(String.format("Participant '%s' has no valid AccessionAgreement for dataspace '%s'",
                    participantId, dataspaceId));
            return VerificationResult.success(false, participantId, "NO_VALID_AGREEMENT");
        }

        monitor.debug(String.format("Participant '%s' is a valid member of dataspace '%s'", participantId, dataspaceId));
        return VerificationResult.success(true, participantId, status.wireValue());
    }

    private VerificationResult performAgreementVerification(
            RegistryParty participant,
            String participantId,
            String dataspaceId,
            String agreementType) {

        // Check 1: Must have agreements
        var agreements = participant.agreements();
        if (agreements == null || agreements.isEmpty()) {
            monitor.debug(String.format("Participant '%s' has no agreements", participantId));
            return VerificationResult.success(false, participantId, "NO_AGREEMENTS");
        }

        // Check 2: Must have matching agreement (by type, hash, and dataspace)
        var hasMatchingAgreement = agreements.stream()
                .filter(agreement -> agreementType.equalsIgnoreCase(agreement.type()))
                .filter(agreement -> "Accepted".equalsIgnoreCase(agreement.status()))
                .anyMatch(agreement -> {
                    var agreementDataspaceId = agreement.dataspaceId();
                    // dataspace_id is required in agreements
                    if (agreementDataspaceId == null || agreementDataspaceId.isBlank()) {
                        monitor.debug(String.format(
                                "Agreement '%s' has no dataspace_id, skipping",
                                agreementType));
                        return false;
                    }
                    var matches = agreementDataspaceId.equals(dataspaceId);
                    monitor.debug(String.format(
                            "Agreement '%s' dataspace_id '%s' %s required '%s'",
                            agreementType, agreementDataspaceId,
                            matches ? "matches" : "does not match", dataspaceId));
                    return matches;
                });

        if (!hasMatchingAgreement) {
            monitor.debug(String.format(
                    "Participant '%s' has no matching agreement '%s' for dataspace '%s'",
                    participantId, agreementType, dataspaceId));
            return VerificationResult.success(false, participantId, "NO_MATCHING_AGREEMENT");
        }

        monitor.debug(String.format(
                "Participant '%s' has valid agreement '%s' for dataspace '%s'",
                participantId, agreementType, dataspaceId));
        return VerificationResult.success(true, participantId, "ACCEPTED");
    }

    private VerificationResult performRoleVerification(
            RegistryParty participant,
            String participantId,
            String roleId) {

        // Check 1: Must have roles
        var roles = participant.roles();
        if (roles == null || roles.isEmpty()) {
            monitor.debug(String.format("Participant '%s' has no roles", participantId));
            return VerificationResult.success(false, participantId, "NO_ROLES");
        }

        // Check 2: Must have matching role with valid date range
        var now = Instant.now();
        var hasMatchingRole = roles.stream()
                .filter(role -> roleId.equalsIgnoreCase(role.role()))
                .anyMatch(role -> isRoleDateValid(role, now));

        if (!hasMatchingRole) {
            monitor.debug(String.format(
                    "Participant '%s' does not have valid role '%s' (role not found or dates invalid)",
                    participantId, roleId));
            return VerificationResult.success(false, participantId, "ROLE_NOT_FOUND_OR_INVALID");
        }

        monitor.debug(String.format(
                "Participant '%s' has valid role '%s'",
                participantId, roleId));
        return VerificationResult.success(true, participantId, "ROLE_VERIFIED");
    }

    /**
     * Validates if a role is currently valid based on its start and end dates.
     * Date format expected: ISO 8601 (e.g., "2025-09-08T00:00:00.000Z")
     *
     * @param role The role to validate
     * @param now The current timestamp
     * @return true if the role is valid (current time is between start and end dates)
     */
    private boolean isRoleDateValid(ParticipantInfo.Role role, Instant now) {
        try {
            var startDate = role.startDate();
            var endDate = role.endDate();

            // If dates are missing, consider the role invalid
            if (startDate == null || startDate.isBlank() || endDate == null || endDate.isBlank()) {
                monitor.debug(String.format(
                        "Role '%s' has missing start or end date",
                        role.role()));
                return false;
            }

            var start = Instant.parse(startDate);
            var end = Instant.parse(endDate);

            // Check if current time is within the valid range
            var isValid = !now.isBefore(start) && !now.isAfter(end);

            if (!isValid) {
                monitor.debug(String.format(
                        "Role '%s' is outside valid date range (start: %s, end: %s, now: %s)",
                        role.role(), startDate, endDate, now));
            }

            return isValid;
        } catch (DateTimeParseException e) {
            monitor.warning(String.format(
                    "Failed to parse dates for role '%s': %s",
                    role.role(), e.getMessage()));
            return false;
        }
    }


    private String resolveMembershipStatus(RegistryParty party) {
        var status = party.status();
        if (status == null || status.isBlank()) {
            var adherence = party.adherence();
            if (adherence != null) {
                var s = adherence.get("status");
                if (s instanceof String str && !str.isBlank()) {
                    return str;
                }
            }
            return "UNKNOWN";
        }
        return status;
    }


    record HttpResponse(int statusCode, String body) {
    }
}
