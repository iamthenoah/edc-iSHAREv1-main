package eu.ishare.edc.registry.policy;

import eu.ishare.edc.registry.policy.util.IshareOperandParser;
import eu.ishare.edc.registry.policy.util.ParticipantAgentValidator;
import eu.ishare.edc.registry.spi.IshareParticipantRegistryService;
import org.eclipse.edc.connector.controlplane.contract.spi.policy.ContractNegotiationPolicyContext;
import org.eclipse.edc.policy.engine.spi.AtomicConstraintRuleFunction;
import org.eclipse.edc.policy.model.Operator;
import org.eclipse.edc.policy.model.Permission;
import org.eclipse.edc.spi.monitor.Monitor;

import java.util.Objects;

/**
 * Policy function that validates dataspace membership for iSHARE participants in contract negotiation context.
 * Evaluates the {@code ishare:hasDataspaceMembership} constraint by verifying
 * that the participant holds an active membership in the specified dataspace.
 */
public class DataspaceMembershipFunctionForNegotiation
        implements AtomicConstraintRuleFunction<Permission, ContractNegotiationPolicyContext> {

    public static final String CONSTRAINT_KEY = "https://w3id.org/iSHAREScheme/v2.0.1/policy#hasDataspaceMembership";

    private final IshareParticipantRegistryService registryService;
    private final IshareOperandParser operandParser;
    private final ParticipantAgentValidator agentValidator;
    private final Monitor monitor;

    public DataspaceMembershipFunctionForNegotiation(
            IshareParticipantRegistryService registryService,
            IshareOperandParser operandParser,
            ParticipantAgentValidator agentValidator,
            Monitor monitor) {
        this.registryService = Objects.requireNonNull(registryService, "registryService");
        this.operandParser = Objects.requireNonNull(operandParser, "operandParser");
        this.agentValidator = Objects.requireNonNull(agentValidator, "agentValidator");
        this.monitor = Objects.requireNonNull(monitor, "monitor");
    }

    @Override
    public boolean evaluate(
            Operator operator,
            Object rightValue,
            Permission permission,
            ContractNegotiationPolicyContext context) {

        monitor.debug("Evaluating ishare:hasDataspaceMembership constraint");

        if (operator != Operator.EQ) {
            var message = String.format("Unsupported operator '%s' for hasDataspaceMembership constraint (only 'eq' supported)", operator);
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var operandResult = operandParser.parseDataspaceId(rightValue);
        if (operandResult.failed()) {
            var message = "Failed to parse dataspace membership operand: " + operandResult.getFailureDetail();
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var dataspaceId = operandResult.getContent();
        monitor.debug(String.format("Required dataspace ID: %s", dataspaceId));

        var validationResult = agentValidator.validateAndExtract(context);
        if (validationResult.failed()) {
            context.reportProblem(validationResult.getFailureDetail());
            monitor.warning(validationResult.getFailureDetail());
            return false;
        }

        var participantId = validationResult.getContent().agentId();

        var verificationResult = registryService.verifyDataspaceMembership(participantId, dataspaceId);
        if (verificationResult.failed()) {
            var message = String.format(
                    "Dataspace membership verification failed for participant '%s': %s",
                    participantId, verificationResult.getFailureDetail());
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var verification = verificationResult.getContent();
        
        if (!verification.isValid()) {
            var message = String.format(
                    "Participant '%s' is not a valid member of dataspace '%s' (status: %s)",
                    participantId, dataspaceId, verification.status());
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        monitor.info(String.format(
                "Dataspace membership verified for participant '%s' in dataspace '%s'",
                participantId, dataspaceId));
        return true;
    }
}
