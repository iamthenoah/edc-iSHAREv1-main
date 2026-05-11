package eu.ishare.oauth2.client.spi;

/** Exception thrown when signature creation or verification fails. */
public class SignatureException extends Exception {

    public SignatureException(String message) {
        super(message);
    }

    public SignatureException(String message, Throwable cause) {
        super(message, cause);
    }
}
