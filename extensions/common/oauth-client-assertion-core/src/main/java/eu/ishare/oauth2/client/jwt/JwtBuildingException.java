package eu.ishare.oauth2.client.jwt;

/**
 * Base unchecked exception for failures occurring while constructing or signing JWTs in this
 * module. Callers may catch this type to handle all JWT build-time errors uniformly.
 */
public class JwtBuildingException extends RuntimeException {

    /**
     * Creates a new instance with a message.
     *
     * @param message the error message
     */
    public JwtBuildingException(String message) {
        super(message);
    }

    /**
     * Creates a new instance with a message and a cause.
     *
     * @param message the error message
     * @param cause the underlying cause
     */
    public JwtBuildingException(String message, Throwable cause) {
        super(message, cause);
    }
}
