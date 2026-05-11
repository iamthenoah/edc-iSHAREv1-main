export function shortenIdentifier(value: string, head = 10, tail = 6): string {
  if (!value) {
    return value;
  }

  if (value.length <= head + tail + 3) {
    return value;
  }

  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

/**
 * Normalizes negotiation error messages to user-friendly text.
 * Translates technical EDC errors into clear messages for users.
 */
export function normalizeNegotiationError(
  errorMessage: string | undefined,
  negotiationState?: string,
  agreementId?: string,
): string | undefined {
  // If negotiation is terminated without an agreement, show a clear message
  if (negotiationState === "TERMINATED" && !agreementId) {
    return "Contract negotiation failed. No agreement could be established. Access may not be permitted based on the policy requirements.";
  }

  if (!errorMessage) {
    return undefined;
  }

  // Normalize common technical error messages
  const lowerMessage = errorMessage.toLowerCase();

  // Handle termination-related errors
  if (lowerMessage.includes("termination") || lowerMessage.includes("terminated")) {
    return "Contract negotiation failed. No agreement could be established.";
  }

  // Handle null/JSON parsing errors (often indicate backend issues)
  if (lowerMessage.includes("cannot be null") || lowerMessage.includes("json")) {
    return "Contract negotiation failed. No agreement could be established.";
  }

  // Handle permission/authorization errors
  if (
    lowerMessage.includes("not permitted") ||
    lowerMessage.includes("unauthorized") ||
    lowerMessage.includes("forbidden") ||
    lowerMessage.includes("access denied")
  ) {
    return "Contract negotiation failed. Access is not permitted based on the policy requirements.";
  }

  // Return original message if no pattern matches (might be user-friendly already)
  return errorMessage;
}

