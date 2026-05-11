package eu.ishare.edc.issuer.attestation;

import eu.ishare.edc.registry.spi.IshareParticipantRegistryService;
import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationContext;
import org.eclipse.edc.issuerservice.spi.issuance.attestation.AttestationSource;
import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.spi.result.Result;

import java.util.HashMap;
import java.util.Map;

/**
 * Attestation source that queries the iSHARE Participant Registry to verify
 * framework compliance and returns the compliance data for credential issuance.
 *
 * Based on iSHARE Framework Compliance Claim model:
 * https://dev.ishare.eu/participant-registry-role/claim-models
 */
public class FrameworkComplianceAttestationSource implements AttestationSource {

    private final IshareParticipantRegistryService registryService;
    private final Monitor monitor;

    public FrameworkComplianceAttestationSource(
            IshareParticipantRegistryService registryService,
            Monitor monitor) {
        this.registryService = registryService;
        this.monitor = monitor;
    }

    @Override
    public Result<Map<String, Object>> execute(AttestationContext context) {
        var holderDid = context.participantId();

        monitor.info("Verifying framework compliance for holder: " + holderDid);

        // Query participant registry for status
        var participantResult = registryService.getParticipantInfo(holderDid);

        if (participantResult.failed()) {
            return Result.failure(
                    "Failed to query participant registry: " + participantResult.getFailureDetail());
        }

        var participant = participantResult.getContent();
        var status = participant.status();

        // Check if participant has active status
        if (!"active".equalsIgnoreCase(status) && !"Active".equalsIgnoreCase(status)) {
            return Result.failure("Participant is not active in registry: " + status);
        }

        // Build credential claims - simplified for POC
        var claims = new HashMap<String, Object>();
        claims.put("status", "active");
        claims.put("partyId", participant.partyId());
        claims.put("partyName", participant.name());

        monitor.info("Framework compliance verified for: " + holderDid);

        return Result.success(claims);
    }
}
