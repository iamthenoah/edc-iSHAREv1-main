package eu.ishare.edc.registry.spi;

import eu.ishare.edc.registry.model.ParticipantInfo;
import eu.ishare.edc.registry.model.VerificationResult;
import eu.ishare.oauth2.client.util.Result;

/**
 * Service interface for interacting with the iSHARE Participant Registry.
 * Provides methods to verify participant membership and retrieve participant information.
 */
public interface IshareParticipantRegistryService {

    /**
     * Verifies if a participant is a member of the specified dataspace.
     *
     * @param participantId The participant identifier
     * @param dataspaceId The dataspace identifier to verify membership in
     * @return Membership verification result wrapped in a Result
     */
    Result<VerificationResult> verifyDataspaceMembership(String participantId, String dataspaceId);

    /**
     * Verifies if a participant has accepted a specific dataspace agreement.
     *
     * @param participantId The participant identifier
     * @param dataspaceAgreementId The agreement identifier in format "dataspace_id:type:hash"
     * @return Membership verification result wrapped in a Result
     */
    Result<VerificationResult> verifyDataspaceAgreement(String participantId, String dataspaceAgreementId);

    /**
     * Verifies if a participant has a specific role.
     *
     * @param participantId The participant identifier
     * @param roleId The role identifier (e.g., ServiceProvider, ServiceConsumer)
     * @return Membership verification result wrapped in a Result
     */
    Result<VerificationResult> verifyRole(String participantId, String roleId);

    /**
     * Retrieves detailed participant information from the registry.
     *
     * @param participantId The participant identifier
     * @return Participant information wrapped in a Result
     */
    Result<ParticipantInfo> getParticipantInfo(String participantId);

    /**
     * Checks if the registry service is available and properly configured.
     *
     * @return True if available, false otherwise
     */
    boolean isAvailable();
}
