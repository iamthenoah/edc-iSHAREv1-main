package eu.ishare.edc.policies.scope;

import org.eclipse.edc.policy.context.request.spi.RequestPolicyContext;
import org.eclipse.edc.policy.engine.spi.PolicyValidatorRule;
import org.eclipse.edc.policy.model.Policy;

import java.util.HashSet;
import java.util.Set;

/**
 * Policy validator function that adds the IshareFrameworkComplianceCredential scope
 * to all policy requests. This ensures that the compliance credential is requested
 * during credential presentation.
 */
public class ComplianceCredentialScopeMappingFunction implements PolicyValidatorRule<RequestPolicyContext> {

    public static final String COMPLIANCE_CREDENTIAL_READ_SCOPE =
            "org.eclipse.edc.vc.type:IshareFrameworkComplianceCredential:read";

    private final Set<String> defaultScopes;

    public ComplianceCredentialScopeMappingFunction() {
        this.defaultScopes = Set.of(COMPLIANCE_CREDENTIAL_READ_SCOPE);
    }

    public ComplianceCredentialScopeMappingFunction(Set<String> additionalScopes) {
        var scopes = new HashSet<String>();
        scopes.add(COMPLIANCE_CREDENTIAL_READ_SCOPE);
        scopes.addAll(additionalScopes);
        this.defaultScopes = Set.copyOf(scopes);
    }

    @Override
    public Boolean apply(Policy policy, RequestPolicyContext requestPolicyContext) {
        var requestScopeBuilder = requestPolicyContext.requestScopeBuilder();
        var rq = requestScopeBuilder.build();
        var existingScope = rq.getScopes();
        var newScopes = new HashSet<>(defaultScopes);
        newScopes.addAll(existingScope);
        requestScopeBuilder.scopes(newScopes);
        return true;
    }
}
