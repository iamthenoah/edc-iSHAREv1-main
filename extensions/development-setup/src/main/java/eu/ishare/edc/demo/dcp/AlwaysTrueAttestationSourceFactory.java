package eu.ishare.edc.dev.setup;

import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationSource;
import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationSourceFactory;
import org.eclipse.edc.issuerservice.spi.issuance.model.AttestationDefinition;

public class AlwaysTrueAttestationSourceFactory implements AttestationSourceFactory {
    @Override
    public AttestationSource createSource(AttestationDefinition definition) {
        var config = definition.getConfiguration();
        return new AlwaysTrueAttestationSource();
    }
}
