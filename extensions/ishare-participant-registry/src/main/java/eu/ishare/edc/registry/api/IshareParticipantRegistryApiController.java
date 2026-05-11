package eu.ishare.edc.registry.api;

import eu.ishare.edc.registry.model.ParticipantInfo;
import eu.ishare.edc.registry.spi.IshareParticipantRegistryService;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.web.spi.exception.BadGatewayException;
import org.eclipse.edc.web.spi.exception.InvalidRequestException;
import org.eclipse.edc.web.spi.exception.ObjectNotFoundException;

/**
 * REST API controller for iSHARE Participant Registry operations.
 * Handles HTTP requests for participant information retrieval.
 */
@Path("/v1/ishare/participants")
@Produces(MediaType.APPLICATION_JSON)
public class IshareParticipantRegistryApiController implements IshareParticipantRegistryApi {

    private final IshareParticipantRegistryService registryService;
    private final Monitor monitor;
    private final String defaultParticipantId;

    /**
     * Creates a new API controller instance.
     *
     * @param registryService The iSHARE participant registry service
     * @param monitor EDC monitor for logging
     * @param defaultParticipantId Default participant ID to use when none is provided (the participant agent's own ID)
     */
    public IshareParticipantRegistryApiController(
            IshareParticipantRegistryService registryService,
            Monitor monitor,
            String defaultParticipantId) {
        this.registryService = registryService;
        this.monitor = monitor;
        this.defaultParticipantId = defaultParticipantId;
    }

    @GET
    @Override
    public ParticipantInfo getParticipantInfo(@QueryParam("participantId") String participantId) {
        // Use default participant ID if none provided
        var effectiveParticipantId = participantId;
        if (effectiveParticipantId == null || effectiveParticipantId.trim().isEmpty()) {
            effectiveParticipantId = defaultParticipantId;
            monitor.debug(String.format("No participantId provided, using default: %s", effectiveParticipantId));
        }

        // Validate effective participant ID
        if (effectiveParticipantId == null || effectiveParticipantId.trim().isEmpty()) {
            monitor.debug("No participantId provided and no default configured");
            throw new InvalidRequestException("participantId query parameter is required when no default is configured");
        }

        monitor.debug(String.format("Retrieving participant info for: %s", effectiveParticipantId));

        // Check if service is available
        if (!registryService.isAvailable()) {
            monitor.warning("Registry service is not available");
            throw new BadGatewayException("iSHARE registry service is not available or not configured");
        }

        // Call service to get participant info
        var result = registryService.getParticipantInfo(effectiveParticipantId);

        if (result.failed()) {
            var errorMessage = result.getFailureDetail();
            monitor.debug(String.format("Failed to retrieve participant info: %s", errorMessage));

            // Check if it's a not found error
            if (errorMessage.contains("not found") || errorMessage.contains("NOT_FOUND")) {
                throw new ObjectNotFoundException(ParticipantInfo.class, effectiveParticipantId);
            }

            // Otherwise it's a service error
            throw new BadGatewayException(
                    String.format("Failed to retrieve participant information: %s", errorMessage));
        }

        monitor.debug(String.format("Successfully retrieved participant info for: %s", effectiveParticipantId));
        return result.getContent();
    }
}
