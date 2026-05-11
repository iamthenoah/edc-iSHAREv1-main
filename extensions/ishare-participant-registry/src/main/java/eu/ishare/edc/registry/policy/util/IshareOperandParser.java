package eu.ishare.edc.registry.policy.util;

import org.eclipse.edc.spi.result.Result;

/**
 * Parses iSHARE operands from policy constraints.
 * EDC's policy engine currently extracts only the @value from typed operands,
 * so we receive simple string values here.
 */
public class IshareOperandParser {

    /**
     * Parses a dataspace ID operand.
     *
     * @param rightValue the right operand value (string extracted by EDC)
     * @return Result containing the dataspace ID or failure message
     */
    public Result<String> parseDataspaceId(Object rightValue) {
        return parseStringOperand(rightValue, "DataspaceId");
    }

    /**
     * Parses a dataspace agreement operand.
     *
     * @param rightValue the right operand value (string extracted by EDC)
     * @return Result containing the agreement ID or failure message
     */
    public Result<String> parseDataspaceAgreement(Object rightValue) {
        return parseStringOperand(rightValue, "DataspaceAgreementId");
    }

    /**
     * Parses a role operand.
     *
     * @param rightValue the right operand value (string extracted by EDC)
     * @return Result containing the role ID or failure message
     */
    public Result<String> parseRole(Object rightValue) {
        return parseStringOperand(rightValue, "RoleId");
    }

    /**
     * Parses a licence ID operand.
     *
     * @param rightValue the right operand value (string extracted by EDC)
     * @return Result containing the licence ID or failure message
     */
    public Result<String> parseLicenceId(Object rightValue) {
        return parseStringOperand(rightValue, "LicenceId");
    }

    /**
     * Parses an authorization registry ID operand.
     *
     * @param rightValue the right operand value (string extracted by EDC)
     * @return Result containing the registry ID or failure message
     */
    public Result<String> parseAuthorizationRegistryId(Object rightValue) {
        return parseStringOperand(rightValue, "AuthorizationRegistryId");
    }

    private Result<String> parseStringOperand(Object rightValue, String operandType) {
        if (rightValue == null) {
            return Result.failure(String.format("%s operand cannot be null", operandType));
        }

        if (!(rightValue instanceof String value)) {
            return Result.failure(String.format(
                    "%s operand must be a String, but was: %s",
                    operandType, rightValue.getClass().getSimpleName()));
        }

        if (value.isBlank()) {
            return Result.failure(String.format("%s operand cannot be blank", operandType));
        }

        return Result.success(value);
    }
}
