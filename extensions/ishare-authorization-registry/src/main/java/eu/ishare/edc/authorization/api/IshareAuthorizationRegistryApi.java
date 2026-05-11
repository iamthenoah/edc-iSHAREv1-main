package eu.ishare.edc.authorization.api;

import eu.ishare.edc.authorization.dto.request.CreateDelegationPolicyRequest;
import eu.ishare.edc.authorization.dto.request.DelegationEvidenceRequest;
import eu.ishare.edc.authorization.dto.response.CreateDelegationPolicyResponse;
import eu.ishare.edc.authorization.dto.response.DelegationEvidenceInfo;
import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;

/**
 * OpenAPI definition for iSHARE Authorization Registry API.
 * Provides endpoints for retrieving and creating delegation evidence in the authorization registry.
 */
@OpenAPIDefinition(
        info = @Info(description = "iSHARE Authorization Registry API", title = "iSHARE Authorization Registry", version = "v1"))
@Tag(name = "iSHARE Authorization Registry")
public interface IshareAuthorizationRegistryApi {

    @Operation(
            description = "Retrieves delegation evidence from the iSHARE authorization registry for the specified access subject and resource. " +
                    "If no accessSubject is provided, uses the requesting participant agent's own ID.",
            responses = {
                    @ApiResponse(
                            responseCode = "200",
                            description = "Delegation evidence retrieved successfully",
                            content = @Content(schema = @Schema(implementation = DelegationEvidenceInfo.class))
                    ),
                    @ApiResponse(
                            responseCode = "400",
                            description = "Request was malformed or missing required parameters",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    ),
                    @ApiResponse(
                            responseCode = "404",
                            description = "Delegation evidence not found or access subject not found in registry",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    ),
                    @ApiResponse(
                            responseCode = "500",
                            description = "Internal server error or authorization registry unavailable",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    )
            }
    )
    DelegationEvidenceInfo getDelegationEvidence(DelegationEvidenceRequest request);

    @Operation(
            description = "Creates a delegation policy in the iSHARE authorization registry, granting the specified access subject " +
                    "permission to access the specified resource. The policy issuer must have authority to create delegations.",
            responses = {
                    @ApiResponse(
                            responseCode = "200",
                            description = "Delegation policy created successfully",
                            content = @Content(schema = @Schema(implementation = CreateDelegationPolicyResponse.class))
                    ),
                    @ApiResponse(
                            responseCode = "400",
                            description = "Request was malformed or missing required parameters",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    ),
                    @ApiResponse(
                            responseCode = "401",
                            description = "Authentication failed with authorization registry",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    ),
                    @ApiResponse(
                            responseCode = "403",
                            description = "Not authorized to create delegation policy",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    ),
                    @ApiResponse(
                            responseCode = "409",
                            description = "Delegation policy already exists",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    ),
                    @ApiResponse(
                            responseCode = "500",
                            description = "Internal server error or authorization registry unavailable",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    ),
                    @ApiResponse(
                            responseCode = "502",
                            description = "Bad gateway - authorization registry returned an error",
                            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApiErrorDetail.class)))
                    )
            }
    )
    CreateDelegationPolicyResponse createDelegationPolicy(CreateDelegationPolicyRequest request);

    /**
     * Error detail for API responses.
     */
    @Schema(name = "ApiErrorDetail", description = "Error details")
    record ApiErrorDetail(
            @Schema(description = "Error message") String message,
            @Schema(description = "Error type") String type,
            @Schema(description = "Path to the error") String path
    ) {
    }
}
