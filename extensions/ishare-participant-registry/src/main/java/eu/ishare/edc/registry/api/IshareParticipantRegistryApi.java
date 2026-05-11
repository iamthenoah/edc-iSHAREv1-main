package eu.ishare.edc.registry.api;

import eu.ishare.edc.registry.model.ParticipantInfo;
import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;

/**
 * REST API for iSHARE Participant Registry operations.
 * Provides endpoints for retrieving participant information from the iSHARE registry.
 */
@OpenAPIDefinition(
        info = @Info(
                description = "API for querying iSHARE participant information from the participant registry",
                title = "iSHARE Participant Registry API",
                version = "v1"
        )
)
@Tag(name = "iSHARE Participant Registry")
public interface IshareParticipantRegistryApi {

    /**
     * Retrieves participant information from the iSHARE registry by participant ID.
     * If no participantId is provided, returns information for the requesting participant agent.
     *
     * @param participantId The iSHARE participant ID to query (optional, defaults to the requesting participant's own ID)
     * @return JSON object containing participant information including roles, agreements, and status
     */
    @Operation(
            description = "Gets detailed information about a participant from the iSHARE registry including status, roles, and agreements. " +
                    "If no participantId is provided, returns information for the requesting participant agent (self).",
            responses = {
                    @ApiResponse(
                            responseCode = "200",
                            description = "Participant information retrieved successfully",
                            content = @Content(schema = @Schema(implementation = ParticipantInfo.class))
                    ),
                    @ApiResponse(
                            responseCode = "400",
                            description = "Request was malformed or no default participant ID is configured",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    ),
                    @ApiResponse(
                            responseCode = "404",
                            description = "Participant not found in registry",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    ),
                    @ApiResponse(
                            responseCode = "500",
                            description = "Internal server error or registry service unavailable",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    )
            }
    )
    ParticipantInfo getParticipantInfo(@Parameter(description = "The iSHARE participant ID (optional, defaults to the requesting participant's own ID)") String participantId);

    /**
     * Error detail schema for API documentation.
     */
    class ApiErrorDetail {
        private String message;
        private String path;
        private String invalidValue;

        public String getMessage() {
            return message;
        }

        public String getPath() {
            return path;
        }

        public String getInvalidValue() {
            return invalidValue;
        }
    }
}
