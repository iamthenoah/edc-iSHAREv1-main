package eu.ishare.oauth2.client.spi;

/** Exception thrown when client assertion creation or validation fails. */
public class ClientAssertionException extends Exception {

    public ClientAssertionException(String message) {
        super(message);
    }

    public ClientAssertionException(String message, Throwable cause) {
        super(message, cause);
    }
}
