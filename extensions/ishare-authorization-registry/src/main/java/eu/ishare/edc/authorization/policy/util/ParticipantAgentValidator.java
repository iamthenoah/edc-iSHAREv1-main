package eu.ishare.edc.authorization.policy.util;

import org.eclipse.edc.participant.spi.ParticipantAgentPolicyContext;
import org.eclipse.edc.policy.engine.spi.PolicyContext;
import org.eclipse.edc.spi.result.Result;

/**
 * Validates policy context and extracts participant agent information.
 */
public class ParticipantAgentValidator {

    public static final String MEMBERSHIP_VC_CLAIM_KEY = "vc";

    /**
     * Validates the policy context and extracts participant agent details.
     *
     * @param context the policy context
     * @return Result containing validated agent context or failure message
     */
    public Result<ValidatedAgentContext> validateAndExtract(PolicyContext context) {
        if (!(context instanceof ParticipantAgentPolicyContext agentContext)) {
            return Result.failure(String.format(
                    "Expected ParticipantAgentPolicyContext but got %s",
                    context.getClass().getSimpleName()));
        }

        var participantAgent = agentContext.participantAgent();
        if (participantAgent == null) {
            return Result.failure("ParticipantAgent is null in policy context");
        }

        var agentId = participantAgent.getIdentity();
        if (agentId == null || agentId.trim().isEmpty()) {
            return Result.failure("Participant identity is null or empty");
        }

        var claims = participantAgent.getClaims();
        if (claims.isEmpty()) {
            return Result.failure(String.format(
                    "No claims available for participant %s", agentId));
        }

        var membershipCredential = claims.get(MEMBERSHIP_VC_CLAIM_KEY);
        if (membershipCredential == null) {
            return Result.failure(String.format(
                    "Required claim '%s' not found for participant %s",
                    MEMBERSHIP_VC_CLAIM_KEY, agentId));
        }

        return Result.success(new ValidatedAgentContext(
                agentId,
                membershipCredential,
                claims));
    }

    public record ValidatedAgentContext(
            String agentId,
            Object membershipCredential,
            java.util.Map<String, Object> claims) {
    }
}
