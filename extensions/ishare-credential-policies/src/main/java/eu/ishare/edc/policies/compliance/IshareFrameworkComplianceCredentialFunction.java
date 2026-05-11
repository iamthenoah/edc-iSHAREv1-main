package eu.ishare.edc.policies.compliance;

import org.eclipse.edc.iam.verifiablecredentials.spi.model.CredentialSubject;
import org.eclipse.edc.iam.verifiablecredentials.spi.model.VerifiableCredential;
import org.eclipse.edc.participant.spi.ParticipantAgentPolicyContext;
import org.eclipse.edc.policy.engine.spi.AtomicConstraintRuleFunction;
import org.eclipse.edc.policy.model.Operator;
import org.eclipse.edc.policy.model.Permission;
import org.eclipse.edc.spi.monitor.Monitor;

import java.util.List;

/**
 * Policy function that validates iSHARE Framework Compliance Credential.
 *
 * <p>Usage in policy: IshareFrameworkComplianceCredential eq active
 *
 * <p>Checks that the participant holds a valid IshareFrameworkComplianceCredential with
 * status=active in the credentialSubject.
 */
public class IshareFrameworkComplianceCredentialFunction<C extends ParticipantAgentPolicyContext>
        implements AtomicConstraintRuleFunction<Permission, C> {

    public static final String CREDENTIAL_TYPE = "IshareFrameworkComplianceCredential";

    private static final String VC_CLAIM_KEY = "vc";
    private static final String ACTIVE = "active";
    private static final String STATUS_CLAIM = "status";

    private final Monitor monitor;

    private IshareFrameworkComplianceCredentialFunction(Monitor monitor) {
        this.monitor = monitor;
    }

    public static <C extends ParticipantAgentPolicyContext> IshareFrameworkComplianceCredentialFunction<C> create(
            Monitor monitor) {
        return new IshareFrameworkComplianceCredentialFunction<>(monitor);
    }

    @Override
    @SuppressWarnings("unchecked")
    public boolean evaluate(
            Operator operator,
            Object rightOperand,
            Permission permission,
            C policyContext) {

        monitor.debug("Evaluating IshareFrameworkComplianceCredential constraint");

        if (!operator.equals(Operator.EQ)) {
            policyContext.reportProblem(
                    "Invalid operator '%s', only accepts '%s'".formatted(operator, Operator.EQ));
            return false;
        }

        if (!ACTIVE.equals(rightOperand)) {
            policyContext.reportProblem(
                    "Right-operand must be equal to '%s', but was '%s'".formatted(ACTIVE, rightOperand));
            return false;
        }

        var participantAgent = policyContext.participantAgent();
        if (participantAgent == null) {
            policyContext.reportProblem("No ParticipantAgent found on context.");
            return false;
        }

        var claims = participantAgent.getClaims();
        var vcClaim = claims.get(VC_CLAIM_KEY);

        if (vcClaim == null) {
            policyContext.reportProblem("No VC claim found for participant");
            return false;
        }

        // Find and validate the IshareFrameworkComplianceCredential
        monitor.debug("VC claim type: %s".formatted(vcClaim.getClass().getName()));

        var vcList = (List<?>) vcClaim;
        monitor.debug("VC list size: %d".formatted(vcList.size()));

        // Debug: print each VC info
        for (int i = 0; i < vcList.size(); i++) {
            var vc = vcList.get(i);
            monitor.debug("VC[%d] class: %s".formatted(i, vc.getClass().getName()));
            if (vc instanceof VerifiableCredential vcObj) {
                monitor.debug("VC[%d] types: %s".formatted(i, vcObj.getType()));
                monitor.debug("VC[%d] credentialSubject: %s".formatted(i, vcObj.getCredentialSubject()));
            }
        }

        var isValid = vcList.stream()
                .filter(VerifiableCredential.class::isInstance)
                .map(VerifiableCredential.class::cast)
                .filter(this::hasComplianceCredentialType)
                .anyMatch(this::isValidCredentialSubject);

        if (isValid) {
            monitor.info("IshareFrameworkComplianceCredential verified as active");
            return true;
        }

        policyContext.reportProblem(
                "No valid IshareFrameworkComplianceCredential with active status found");
        return false;
    }

    private boolean hasComplianceCredentialType(VerifiableCredential vc) {
        var types = vc.getType();
        monitor.debug("hasComplianceCredentialType - types: %s".formatted(types));

        if (types == null || types.isEmpty()) {
            monitor.debug("Types is null or empty, returning false");
            return false;
        }

        var result = types.stream().anyMatch(t -> t.endsWith(CREDENTIAL_TYPE));
        monitor.debug("hasComplianceCredentialType result: %s".formatted(result));
        return result;
    }

    private boolean isValidCredentialSubject(VerifiableCredential vc) {
        var credentialSubjects = vc.getCredentialSubject();
        monitor.debug("isValidCredentialSubject - credentialSubjects: %s".formatted(credentialSubjects));

        if (credentialSubjects == null || credentialSubjects.isEmpty()) {
            monitor.debug("credentialSubjects is null or empty, returning false");
            return false;
        }

        var result = credentialSubjects.stream().anyMatch(this::hasActiveStatus);
        monitor.debug("isValidCredentialSubject result: %s".formatted(result));
        return result;
    }

    private boolean hasActiveStatus(CredentialSubject subject) {
        var claims = subject.getClaims();
        monitor.debug("hasActiveStatus - claims keys: %s".formatted(claims.keySet()));

        var status = claims.get(STATUS_CLAIM);
        monitor.debug("hasActiveStatus - status value: %s".formatted(status));

        var result = ACTIVE.equalsIgnoreCase(String.valueOf(status));
        monitor.debug("hasActiveStatus result: %s (comparing '%s' with '%s')".formatted(
                result, String.valueOf(status), ACTIVE));
        return result;
    }
}
