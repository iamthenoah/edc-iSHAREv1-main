package eu.ishare.oauth2.client.jwt;

/**
 * Exception indicating a failure while encoding an {@code X509Certificate} for inclusion in the
 * JWT {@code x5c} header parameter.
 */
public class CertificateEncodingException extends JwtBuildingException {

    /**
     * Creates a new instance with a message and a cause.
     *
     * @param message the error message
     * @param cause the underlying cause
     */
    public CertificateEncodingException(String message, Throwable cause) {
        super(message, cause);
    }
}
