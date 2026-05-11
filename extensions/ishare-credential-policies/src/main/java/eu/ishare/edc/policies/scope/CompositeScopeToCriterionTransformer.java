package eu.ishare.edc.policies.scope;

import org.eclipse.edc.identityhub.spi.transformation.ScopeToCriterionTransformer;
import org.eclipse.edc.spi.query.Criterion;
import org.eclipse.edc.spi.result.Result;

import java.util.List;
import java.util.Map;

import static org.eclipse.edc.spi.result.Result.failure;
import static org.eclipse.edc.spi.result.Result.success;

/**
 * Composite scope transformer that handles multiple credential types.
 * Maps scopes to their respective credential definition object IDs.
 *
 * <p>Supported scopes:
 * <ul>
 *   <li>org.eclipse.edc.vc.type:MembershipCredential:read → membership-credential-def-id</li>
 *   <li>org.eclipse.edc.vc.type:IshareFrameworkComplianceCredential:read → ishare-framework-compliance-def</li>
 * </ul>
 */
public class CompositeScopeToCriterionTransformer implements ScopeToCriterionTransformer {

    // Criterion field constant
    public static final String TYPE_OPERAND = "metadata.credentialObjectId";
    public static final String LIKE_OPERATOR = "like";

    // Scope format constants
    public static final String EXPECTED_ALIAS = "org.eclipse.edc.vc.type";
    public static final String SCOPE_SEPARATOR = ":";

    // Allowed operations
    private static final List<String> ALLOWED_OPERATIONS = List.of("read", "*", "all");

    // Credential type to object ID mappings
    private static final Map<String, String> CREDENTIAL_TYPE_TO_OBJECT_ID = Map.of(
            "MembershipCredential", "membership-credential-def-id",
            "IshareFrameworkComplianceCredential", "ishare-framework-compliance-def"
    );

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

        String[] parts = tokens.getContent();
        String alias = parts[0];
        String credentialType = parts[1];
        String operation = parts[2];

        // Validate alias
        if (!EXPECTED_ALIAS.equals(alias)) {
            return failure(
                    "Invalid scope alias. Expected '%s', got '%s'"
                            .formatted(EXPECTED_ALIAS, alias));
        }

        // Validate operation
        if (!ALLOWED_OPERATIONS.contains(operation)) {
            return failure(
                    "Invalid operation '%s'. Allowed operations: %s"
                            .formatted(operation, ALLOWED_OPERATIONS));
        }

        // Look up the credential object ID
        var objectId = CREDENTIAL_TYPE_TO_OBJECT_ID.get(credentialType);
        if (objectId == null) {
            return failure(
                    "Unknown credential type '%s'. Supported types: %s"
                            .formatted(credentialType, CREDENTIAL_TYPE_TO_OBJECT_ID.keySet()));
        }

        return success(new Criterion(TYPE_OPERAND, LIKE_OPERATOR, objectId));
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
}
