package eu.ishare.edc.policies;

import eu.ishare.edc.policies.compliance.IshareFrameworkComplianceCredentialFunction;
import eu.ishare.edc.policies.scope.ComplianceCredentialScopeMappingFunction;
import eu.ishare.edc.policies.scope.CompositeScopeToCriterionTransformer;
import org.eclipse.edc.connector.controlplane.contract.spi.policy.ContractNegotiationPolicyContext;
import org.eclipse.edc.identityhub.spi.transformation.ScopeToCriterionTransformer;
import org.eclipse.edc.policy.context.request.spi.RequestContractNegotiationPolicyContext;
import org.eclipse.edc.policy.engine.spi.PolicyEngine;
import org.eclipse.edc.policy.engine.spi.RuleBindingRegistry;
import org.eclipse.edc.policy.model.Permission;
import org.eclipse.edc.runtime.metamodel.annotation.Extension;
import org.eclipse.edc.runtime.metamodel.annotation.Inject;
import org.eclipse.edc.runtime.metamodel.annotation.Provider;
import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.spi.system.ServiceExtension;
import org.eclipse.edc.spi.system.ServiceExtensionContext;

import static org.eclipse.edc.policy.model.OdrlNamespace.ODRL_SCHEMA;

/**
 * EDC extension for iSHARE credential policy evaluation.
 * Registers policy functions that validate iSHARE Framework Compliance Credentials
 * during contract negotiations.
 */
@Extension(value = IshareCredentialPoliciesExtension.NAME)
public class IshareCredentialPoliciesExtension implements ServiceExtension {

    public static final String NAME = "iSHARE Credential Policies Extension";

    @Inject
    private Monitor monitor;

    @Inject
    private PolicyEngine policyEngine;

    @Inject
    private RuleBindingRegistry ruleBindingRegistry;

    @Override
    public String name() {
        return NAME;
    }

    @Override
    public void initialize(ServiceExtensionContext context) {
        monitor.info("Initializing " + NAME);
        registerPolicyFunctions();
        registerScopeMappingFunction();
        monitor.info(NAME + " initialized successfully");
    }

    /**
     * Registers the scope mapping function that adds the IshareFrameworkComplianceCredential
     * scope to all policy requests.
     */
    private void registerScopeMappingFunction() {
        var scopeMappingFunction = new ComplianceCredentialScopeMappingFunction();

        policyEngine.registerPostValidator(
                RequestContractNegotiationPolicyContext.class, scopeMappingFunction::apply);

        monitor.info("Registered ComplianceCredentialScopeMappingFunction for all request contexts");
    }

    private void registerPolicyFunctions() {
        var negotiationScope = ContractNegotiationPolicyContext.NEGOTIATION_SCOPE;

        // Bind IshareFrameworkComplianceCredential constraint
        ruleBindingRegistry.bind(
                IshareFrameworkComplianceCredentialFunction.CREDENTIAL_TYPE, negotiationScope);

        // Bind use action
        ruleBindingRegistry.bind("use", negotiationScope);
        ruleBindingRegistry.bind(ODRL_SCHEMA + "use", negotiationScope);

        // Register function for contract negotiation context
        policyEngine.registerFunction(
                ContractNegotiationPolicyContext.class,
                Permission.class,
                IshareFrameworkComplianceCredentialFunction.CREDENTIAL_TYPE,
                IshareFrameworkComplianceCredentialFunction.create(monitor));
    }

    /**
     * Provides the composite ScopeToCriterionTransformer that handles multiple credential types.
     * Maps scopes to query for their respective credential definition object IDs:
     * - MembershipCredential → membership-credential-def-id
     * - IshareFrameworkComplianceCredential → ishare-framework-compliance-def
     */
    @Provider
    public ScopeToCriterionTransformer createScopeTransformer(ServiceExtensionContext context) {
        return new CompositeScopeToCriterionTransformer();
    }
}
