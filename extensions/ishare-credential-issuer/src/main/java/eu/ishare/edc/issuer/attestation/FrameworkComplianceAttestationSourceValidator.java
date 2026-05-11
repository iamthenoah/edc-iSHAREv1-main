package eu.ishare.edc.issuer.attestation;

import org.eclipse.edc.issuerservice.spi.issuance.model.AttestationDefinition;
import org.eclipse.edc.validator.spi.ValidationResult;
import org.eclipse.edc.validator.spi.Validator;

/**
 * Validator for framework compliance attestation definitions.
 * Currently performs minimal validation for POC purposes.
 */
public class FrameworkComplianceAttestationSourceValidator implements Validator<AttestationDefinition> {

    @Override
    public ValidationResult validate(AttestationDefinition attestationDefinition) {
        // Minimal validation for POC - accept any configuration
        return ValidationResult.success();
    }
}
