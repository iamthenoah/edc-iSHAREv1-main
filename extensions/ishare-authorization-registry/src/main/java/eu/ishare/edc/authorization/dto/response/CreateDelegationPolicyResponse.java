package eu.ishare.edc.authorization.dto.response;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Response model for delegation policy creation.
 */
@Schema(description = "Response from creating delegation policy in the authorization registry")
public record CreateDelegationPolicyResponse(
        @JsonProperty("policyToken")
        @Schema(description = "The policy token (JWT) returned by the authorization registry")
        String policyToken,

        @JsonProperty("status")
        @Schema(description = "Status of the policy creation operation")
        String status,

        @JsonProperty("message")
        @Schema(description = "Additional information about the operation")
        String message
) {
    @JsonCreator
    public CreateDelegationPolicyResponse {
        // Compact constructor for record
    }

    /**
     * Creates a success response.
     *
     * @param policyToken the policy token returned by the AR
     * @return success response
     */
    public static CreateDelegationPolicyResponse success(String policyToken) {
        return new CreateDelegationPolicyResponse(policyToken, "success", "Policy created successfully");
    }

    /**
     * Creates a success response with custom message.
     *
     * @param policyToken the policy token returned by the AR
     * @param message custom message
     * @return success response
     */
    public static CreateDelegationPolicyResponse success(String policyToken, String message) {
        return new CreateDelegationPolicyResponse(policyToken, "success", message);
    }
}
