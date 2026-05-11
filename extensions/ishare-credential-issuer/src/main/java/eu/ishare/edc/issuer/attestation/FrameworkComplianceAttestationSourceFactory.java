package eu.ishare.edc.issuer.attestation;

import eu.ishare.edc.registry.spi.IshareParticipantRegistryService;
import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationSource;
import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationSourceFactory;
import org.eclipse.edc.issuerservice.spi.issuance.model.AttestationDefinition;
import org.eclipse.edc.spi.monitor.Monitor;

/**
 * Factory for creating FrameworkComplianceAttestationSource instances.
 */
public class FrameworkComplianceAttestationSourceFactory implements AttestationSourceFactory {

    private final IshareParticipantRegistryService registryService;
    private final Monitor monitor;

    public FrameworkComplianceAttestationSourceFactory(
            IshareParticipantRegistryService registryService,
            Monitor monitor) {
        this.registryService = registryService;
        this.monitor = monitor;
    }

    @Override
    public AttestationSource createSource(AttestationDefinition definition) {
        return new FrameworkComplianceAttestationSource(registryService, monitor);
    }
}
