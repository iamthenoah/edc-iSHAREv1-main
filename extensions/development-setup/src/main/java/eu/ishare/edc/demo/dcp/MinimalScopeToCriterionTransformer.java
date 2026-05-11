package eu.ishare.edc.dev.setup;

import org.eclipse.edc.identityhub.spi.transformation.ScopeToCriterionTransformer;
import org.eclipse.edc.spi.query.Criterion;
import org.eclipse.edc.spi.result.Result;

import java.util.List;

import static org.eclipse.edc.spi.result.Result.failure;
import static org.eclipse.edc.spi.result.Result.success;

/**
 * Demo scope transformer that handles membership credential scopes. Creates credential definitions
 * with the object id "membership-credential-def-id"
 */
public class MinimalScopeToCriterionTransformer implements ScopeToCriterionTransformer {

    // Criterion field and value constants
    public static final String TYPE_OPERAND = "metadata.credentialObjectId";
    public static final String MEMBERSHIP_CREDENTIAL_OBJECT_ID = "membership-credential-def-id";
    public static final String LIKE_OPERATOR = "like";

    // Scope format constants
    public static final String EXPECTED_ALIAS = "org.eclipse.edc.vc.type";
    public static final String EXPECTED_CREDENTIAL_TYPE = "MembershipCredential";
    public static final String SCOPE_SEPARATOR = ":";

    // Allowed operations
    private static final List<String> ALLOWED_OPERATIONS = List.of("read", "*", "all");

    @Override
    public Result<Criterion> transform(String scope) {
        if (scope == null) {
            return failure("Scope cannot be null");
        }

        // Parse scope into tokens
        var tokens = parseTokens(scope);
        if (tokens.failed()) {
            return failure(tokens.getFailureDetail());
        }

        // Validate alias, credential type, and operation
        var validation = validateTokens(tokens.getContent());
        if (validation.failed()) {
            return failure(validation.getFailureDetail());
        }

        return success(new Criterion(TYPE_OPERAND, LIKE_OPERATOR, MEMBERSHIP_CREDENTIAL_OBJECT_ID));
    }

    /** Splits the scope string into tokens */
    private Result<String[]> parseTokens(String scope) {
        String[] tokens = scope.split(SCOPE_SEPARATOR);

        if (tokens.length != 3) {
            return failure(
                    "Scope must have exactly 3 parts separated by ':', got %d parts"
                            .formatted(tokens.length));
        }

        return success(tokens);
    }

    /** Validates the parsed tokens against expected values */
    private Result<Void> validateTokens(String[] tokens) {
        String alias = tokens[0];
        String credentialType = tokens[1];
        String operation = tokens[2];

        // Validate alias
        if (!EXPECTED_ALIAS.equals(alias)) {
            return failure(
                    "Invalid scope alias. Expected '%s', got '%s'"
                            .formatted(EXPECTED_ALIAS, alias));
        }

        // Validate credential type
        if (!EXPECTED_CREDENTIAL_TYPE.equals(credentialType)) {
            return failure(
                    "Invalid credential type. Expected '%s', got '%s'"
                            .formatted(EXPECTED_CREDENTIAL_TYPE, credentialType));
        }

        // Validate operation
        if (!ALLOWED_OPERATIONS.contains(operation)) {
            return failure(
                    "Invalid operation '%s'. Allowed operations: %s"
                            .formatted(operation, ALLOWED_OPERATIONS));
        }

        return success(null);
    }
}
