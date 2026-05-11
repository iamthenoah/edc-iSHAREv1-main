package eu.ishare.edc.registry.spi;

/**
 * Exception thrown when operations with the iSHARE Participant Registry fail.
 * This exception wraps various underlying causes such as HTTP errors, authentication failures,
 * or configuration issues.
 */
public class IshareParticipantRegistryException extends Exception {

    /**
     * Creates a new exception with the specified message.
     *
     * @param message the error message
     */
    public IshareParticipantRegistryException(String message) {
        super(message);
    }

    /**
     * Creates a new exception with the specified message and cause.
     *
     * @param message the error message
     * @param cause the underlying cause
     */
    public IshareParticipantRegistryException(String message, Throwable cause) {
        super(message, cause);
    }
}
