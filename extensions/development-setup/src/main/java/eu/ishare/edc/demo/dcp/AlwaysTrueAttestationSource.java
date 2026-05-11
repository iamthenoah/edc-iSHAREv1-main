package eu.ishare.edc.dev.setup;

import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationContext;
import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationSource;
import org.eclipse.edc.spi.result.Result;

import java.util.Map;

public class AlwaysTrueAttestationSource implements AttestationSource {
    @Override
    public Result<Map<String, Object>> execute(AttestationContext attestationContext) {
        return Result.success(Map.of("alwaysTrue", true));
    }
}
