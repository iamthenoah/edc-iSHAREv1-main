package eu.ishare.edc.dev.setup;

import org.eclipse.edc.issuerservice.spi.issuance.model.AttestationDefinition;
import org.eclipse.edc.validator.spi.ValidationResult;
import org.eclipse.edc.validator.spi.Validator;

public class AlwaysTrueAttestationSourceValidator implements Validator<AttestationDefinition> {
    @Override
    public ValidationResult validate(AttestationDefinition attestationDefinition) {
        return ValidationResult.success();
    }
}
