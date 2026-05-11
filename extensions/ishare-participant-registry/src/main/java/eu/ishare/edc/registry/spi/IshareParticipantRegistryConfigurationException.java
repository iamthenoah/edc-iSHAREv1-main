package eu.ishare.edc.registry.spi;

/**
 * Runtime exception thrown when iSHARE Participant Registry configuration fails.
 * This exception indicates configuration issues that should be resolved before
 * the service can be used, such as missing credentials, invalid endpoints, or
 * vault access problems.
 */
public class IshareParticipantRegistryConfigurationException extends RuntimeException {

    /**
     * Creates a new configuration exception with the specified message.
     *
     * @param message the error message
     */
    public IshareParticipantRegistryConfigurationException(String message) {
        super(message);
    }

    /**
     * Creates a new configuration exception with the specified message and cause.
     *
     * @param message the error message
     * @param cause the underlying cause
     */
    public IshareParticipantRegistryConfigurationException(String message, Throwable cause) {
        super(message, cause);
    }
}
