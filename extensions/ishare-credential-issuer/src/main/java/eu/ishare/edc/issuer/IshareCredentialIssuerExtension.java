package eu.ishare.edc.issuer;

import eu.ishare.edc.issuer.attestation.FrameworkComplianceAttestationSourceFactory;
import eu.ishare.edc.issuer.attestation.FrameworkComplianceAttestationSourceValidator;
import eu.ishare.edc.registry.spi.IshareParticipantRegistryService;
import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationDefinitionValidatorRegistry;
import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationSourceFactoryRegistry;
import org.eclipse.edc.runtime.metamodel.annotation.Extension;
import org.eclipse.edc.runtime.metamodel.annotation.Inject;
import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.spi.system.ServiceExtension;
import org.eclipse.edc.spi.system.ServiceExtensionContext;

/**
 * EDC extension for iSHARE credential issuance.
 * Registers attestation sources that query the iSHARE Participant Registry
 * to verify framework compliance before issuing credentials.
 */
@Extension(value = IshareCredentialIssuerExtension.NAME)
public class IshareCredentialIssuerExtension implements ServiceExtension {

    public static final String NAME = "iSHARE Credential Issuer Extension";
    public static final String FRAMEWORK_COMPLIANCE_ATTESTATION_TYPE = "ishare-framework-compliance";

    @Inject
    private Monitor monitor;

    @Inject
    private IshareParticipantRegistryService registryService;

    @Inject
    private AttestationSourceFactoryRegistry attestationFactoryRegistry;

    @Inject
    private AttestationDefinitionValidatorRegistry attestationValidatorRegistry;

    @Override
    public String name() {
        return NAME;
    }

    @Override
    public void initialize(ServiceExtensionContext context) {
        monitor.info("Initializing " + NAME);

        // Register attestation factory and validator
        attestationFactoryRegistry.registerFactory(
                FRAMEWORK_COMPLIANCE_ATTESTATION_TYPE,
                new FrameworkComplianceAttestationSourceFactory(registryService, monitor));
        attestationValidatorRegistry.registerValidator(
                FRAMEWORK_COMPLIANCE_ATTESTATION_TYPE,
                new FrameworkComplianceAttestationSourceValidator());

        monitor.info(String.format(
                "%s initialized successfully. Attestation type '%s' registered.",
                NAME, FRAMEWORK_COMPLIANCE_ATTESTATION_TYPE));
    }
}
