package eu.ishare.oauth2.client.spi;

import java.security.PrivateKey;

/**
 * Provider interface for creating digital signatures. This interface abstracts the signing process
 * for JWT tokens and other cryptographic operations.
 */
public interface SignatureProvider {

    /**
     * Signs the given data using the specified private key and algorithm.
     *
     * @param data The data to sign
     * @param privateKey The private key to use for signing
     * @param algorithm The signing algorithm (e.g., "RS256", "RS384", "RS512")
     * @return The digital signature
     * @throws SignatureException if signing fails
     */
    byte[] sign(byte[] data, PrivateKey privateKey, String algorithm) throws SignatureException;

    /**
     * Signs the given data using the specified private key and algorithm.
     *
     * @param data The data to sign as a string
     * @param privateKey The private key to use for signing
     * @param algorithm The signing algorithm (e.g., "RS256", "RS384", "RS512")
     * @return The digital signature
     * @throws SignatureException if signing fails
     */
    byte[] sign(String data, PrivateKey privateKey, String algorithm) throws SignatureException;

    /**
     * Verifies a signature against the given data and public key.
     *
     * @param data The original data
     * @param signature The signature to verify
     * @param publicKey The public key to use for verification
     * @param algorithm The signing algorithm used
     * @return true if the signature is valid, false otherwise
     * @throws SignatureException if verification fails
     */
    boolean verify(
            byte[] data, byte[] signature, java.security.PublicKey publicKey, String algorithm)
            throws SignatureException;

    /**
     * Gets the list of supported algorithms.
     *
     * @return Array of supported algorithm names
     */
    String[] getSupportedAlgorithms();

    /**
     * Checks if the given algorithm is supported.
     *
     * @param algorithm The algorithm to check
     * @return true if supported, false otherwise
     */
    boolean isAlgorithmSupported(String algorithm);
}
