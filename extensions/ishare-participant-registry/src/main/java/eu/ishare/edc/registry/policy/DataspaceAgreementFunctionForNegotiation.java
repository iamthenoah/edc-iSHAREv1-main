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
 * Policy function that validates dataspace agreement acceptance for iSHARE participants in contract negotiation context.
 * Evaluates the {@code ishare:hasDataspaceAgreement} constraint.
 */
public class DataspaceAgreementFunctionForNegotiation
        implements AtomicConstraintRuleFunction<Permission, ContractNegotiationPolicyContext> {

    public static final String CONSTRAINT_KEY = "https://w3id.org/iSHAREScheme/v2.0.1/policy#hasDataspaceAgreement";

    private final IshareParticipantRegistryService registryService;
    private final IshareOperandParser operandParser;
    private final ParticipantAgentValidator agentValidator;
    private final Monitor monitor;

    public DataspaceAgreementFunctionForNegotiation(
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

        monitor.debug("Evaluating ishare:hasDataspaceAgreement constraint");

        if (operator != Operator.EQ) {
            var message = String.format("Unsupported operator '%s' for hasDataspaceAgreement constraint (only 'eq' supported)", operator);
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var operandResult = operandParser.parseDataspaceAgreement(rightValue);
        if (operandResult.failed()) {
            var message = "Failed to parse dataspace agreement operand: " + operandResult.getFailureDetail();
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var dataspaceAgreementId = operandResult.getContent();
        monitor.debug(String.format("Required agreement ID: %s", dataspaceAgreementId));

        var validationResult = agentValidator.validateAndExtract(context);
        if (validationResult.failed()) {
            context.reportProblem(validationResult.getFailureDetail());
            monitor.warning(validationResult.getFailureDetail());
            return false;
        }

        var participantId = validationResult.getContent().agentId();

        var verificationResult = registryService.verifyDataspaceAgreement(participantId, dataspaceAgreementId);
        if (verificationResult.failed()) {
            var message = String.format(
                    "Dataspace agreement verification failed for participant '%s': %s",
                    participantId, verificationResult.getFailureDetail());
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var verification = verificationResult.getContent();
        
        if (!verification.isValid()) {
            var message = String.format(
                    "Participant '%s' does not have valid agreement '%s' (status: %s)",
                    participantId, dataspaceAgreementId, verification.status());
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        monitor.info(String.format(
                "Dataspace agreement verified for participant '%s' with agreement '%s'",
                participantId, dataspaceAgreementId));
        return true;
    }
}
