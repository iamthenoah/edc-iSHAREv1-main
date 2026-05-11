package eu.ishare.oauth2.client.jwt;

import eu.ishare.oauth2.client.spi.SignatureException;
import eu.ishare.oauth2.client.spi.SignatureProvider;

import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.Signature;
import java.util.Arrays;
import java.util.List;

/**
 * Service for creating and verifying digital signatures using various algorithms. This
 * implementation supports RSA-based signature algorithms (RS256, RS384, RS512) and provides a
 * foundation for extending to other signature algorithms.
 */
public class SignatureService implements SignatureProvider {

    private static final List<String> SUPPORTED_ALGORITHMS =
            Arrays.asList("RS256", "RS384", "RS512");

    @Override
    public byte[] sign(byte[] data, PrivateKey privateKey, String algorithm)
            throws SignatureException {
        validateAlgorithm(algorithm);
        validatePrivateKey(privateKey);

        try {
            Signature signature = Signature.getInstance(getSignatureAlgorithmName(algorithm));
            signature.initSign(privateKey);
            signature.update(data);
            return signature.sign();
        } catch (Exception e) {
            throw new SignatureException("Failed to sign data: " + e.getMessage(), e);
        }
    }

    @Override
    public byte[] sign(String data, PrivateKey privateKey, String algorithm)
            throws SignatureException {
        return sign(data.getBytes(java.nio.charset.StandardCharsets.UTF_8), privateKey, algorithm);
    }

    @Override
    public boolean verify(byte[] data, byte[] signature, PublicKey publicKey, String algorithm)
            throws SignatureException {
        validateAlgorithm(algorithm);
        validatePublicKey(publicKey);

        try {
            Signature sig = Signature.getInstance(getSignatureAlgorithmName(algorithm));
            sig.initVerify(publicKey);
            sig.update(data);
            return sig.verify(signature);
        } catch (Exception e) {
            throw new SignatureException("Failed to verify signature: " + e.getMessage(), e);
        }
    }

    @Override
    public String[] getSupportedAlgorithms() {
        return SUPPORTED_ALGORITHMS.toArray(new String[0]);
    }

    @Override
    public boolean isAlgorithmSupported(String algorithm) {
        return SUPPORTED_ALGORITHMS.contains(algorithm);
    }

    /**
     * Validates that the algorithm is supported.
     *
     * @param algorithm The algorithm to validate
     * @throws SignatureException if the algorithm is not supported
     */
    private void validateAlgorithm(String algorithm) throws SignatureException {
        if (algorithm == null || algorithm.trim().isEmpty()) {
            throw new SignatureException("Algorithm cannot be null or empty");
        }
        if (!isAlgorithmSupported(algorithm)) {
            throw new SignatureException(
                    "Unsupported algorithm: " +
                            algorithm +
                            ". Supported algorithms: " +
                            String.join(", ", SUPPORTED_ALGORITHMS));
        }
    }

    /**
     * Validates that the private key is not null.
     *
     * @param privateKey The private key to validate
     * @throws SignatureException if the private key is null
     */
    private void validatePrivateKey(PrivateKey privateKey) throws SignatureException {
        if (privateKey == null) {
            throw new SignatureException("Private key cannot be null");
        }
    }

    /**
     * Validates that the public key is not null.
     *
     * @param publicKey The public key to validate
     * @throws SignatureException if the public key is null
     */
    private void validatePublicKey(PublicKey publicKey) throws SignatureException {
        if (publicKey == null) {
            throw new SignatureException("Public key cannot be null");
        }
    }

    /**
     * Maps JWT algorithm names to Java Signature algorithm names.
     *
     * @param jwtAlgorithm The JWT algorithm name (e.g., "RS256")
     * @return The Java Signature algorithm name (e.g., "SHA256withRSA")
     * @throws SignatureException if the algorithm is not supported
     */
    private String getSignatureAlgorithmName(String jwtAlgorithm) throws SignatureException {
        return switch (jwtAlgorithm) {
            case "RS256" -> "SHA256withRSA";
            case "RS384" -> "SHA384withRSA";
            case "RS512" -> "SHA512withRSA";
            default -> throw new SignatureException("Unsupported algorithm: " + jwtAlgorithm);
        };
    }
}
