package eu.ishare.edc.authorization.spi;

/**
 * Exception thrown when operations with the iSHARE Authorization Registry fail.
 * This exception wraps various underlying causes such as HTTP errors, authentication failures,
 * or configuration issues.
 */
public class IshareAuthorizationRegistryException extends Exception {

    /**
     * Creates a new exception with the specified message.
     *
     * @param message the error message
     */
    public IshareAuthorizationRegistryException(String message) {
        super(message);
    }

    /**
     * Creates a new exception with the specified message and cause.
     *
     * @param message the error message
     * @param cause the underlying cause
     */
    public IshareAuthorizationRegistryException(String message, Throwable cause) {
        super(message, cause);
    }
}
