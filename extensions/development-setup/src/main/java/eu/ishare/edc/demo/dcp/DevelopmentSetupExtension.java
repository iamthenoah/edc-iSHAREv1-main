package eu.ishare.edc.dev.setup;

import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationDefinitionValidatorRegistry;
import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationSourceFactoryRegistry;
import org.eclipse.edc.jsonld.spi.JsonLd;
import org.eclipse.edc.policy.context.request.spi.RequestCatalogPolicyContext;
import org.eclipse.edc.policy.context.request.spi.RequestContractNegotiationPolicyContext;
import org.eclipse.edc.policy.context.request.spi.RequestTransferProcessPolicyContext;
import org.eclipse.edc.policy.context.request.spi.RequestVersionPolicyContext;
import org.eclipse.edc.policy.engine.spi.PolicyEngine;
import org.eclipse.edc.runtime.metamodel.annotation.Extension;
import org.eclipse.edc.runtime.metamodel.annotation.Inject;
import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.spi.system.ServiceExtension;
import org.eclipse.edc.spi.system.ServiceExtensionContext;

import java.util.Set;

import static eu.ishare.edc.dev.setup.DevelopmentSetupExtension.NAME;

@Extension(value = NAME)
public class DevelopmentSetupExtension implements ServiceExtension {

    public static final String NAME = "Development Setup Extension";

    public static final String MEMBERSHIP_CREDENTIAL_READ_SCOPE =
            "org.eclipse.edc.vc.type:MembershipCredential:read";

    @Inject private JsonLd jsonLd;

    @Inject private PolicyEngine policyEngine;

    @Inject private AttestationSourceFactoryRegistry attestationSourceFactoryRegistry;

    @Inject private AttestationDefinitionValidatorRegistry attestationDefinitionValidatorRegistry;

    private Monitor monitor;

    @Override
    public String name() {
        return NAME;
    }

    @Override
    public void initialize(ServiceExtensionContext context) {
        monitor = context.getMonitor();

        var contextMappingFunction =
                new DefaultScopeMappingFunction(Set.of(MEMBERSHIP_CREDENTIAL_READ_SCOPE));

        policyEngine.registerPostValidator(
                RequestCatalogPolicyContext.class, contextMappingFunction::apply);
        policyEngine.registerPostValidator(
                RequestContractNegotiationPolicyContext.class, contextMappingFunction::apply);
        policyEngine.registerPostValidator(
                RequestTransferProcessPolicyContext.class, contextMappingFunction::apply);
        policyEngine.registerPostValidator(
                RequestVersionPolicyContext.class, contextMappingFunction::apply);

        // Register attestation factory and validator
        attestationSourceFactoryRegistry.registerFactory(
                "always-true", new AlwaysTrueAttestationSourceFactory());
        attestationDefinitionValidatorRegistry.registerValidator(
                "always-true", new AlwaysTrueAttestationSourceValidator());
    }
}
