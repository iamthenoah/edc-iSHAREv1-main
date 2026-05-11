package eu.ishare.oauth2.client.utils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;

/**
 * Utility class providing helper methods for test scenarios.
 * This class contains common functionality used across multiple test classes
 * to reduce code duplication and improve test maintainability.
 */
public class TestHelper {

    /**
     * Generates a test RSA key pair for demonstration and testing purposes.
     * Creates a 2048-bit RSA key pair suitable for JWT signing in test scenarios.
     *
     * @return KeyPair containing both private and public keys
     * @throws RuntimeException if key generation fails
     */
    public KeyPair generateTestKeyPair() {
        try {
            var keyGen = KeyPairGenerator.getInstance("RSA");
            keyGen.initialize(2048);
            return keyGen.generateKeyPair();
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate test key pair", e);
        }
    }

    /**
     * Generates a test RSA private key for demonstration and testing purposes.
     * Creates a 2048-bit RSA private key suitable for JWT signing in test scenarios.
     *
     * @return PrivateKey for signing JWT assertions
     * @throws RuntimeException if key generation fails
     */
    public PrivateKey generateTestPrivateKey() {
        return generateTestKeyPair().getPrivate();
    }

    /**
     * Loads a certificate file from the test resources directory.
     * The certificate content is loaded as a UTF-8 encoded string with
     * leading and trailing whitespace trimmed.
     *
     * @param filename the name of the certificate file to load from resources
     * @return the certificate content as a trimmed string
     * @throws IllegalArgumentException if the certificate file is not found
     * @throws RuntimeException if an I/O error occurs while reading the file
     */
    public String loadCertificateFromResources(String filename) {
        try (var inputStream = getClass().getClassLoader().getResourceAsStream(filename)) {
            if (inputStream == null) {
                throw new IllegalArgumentException("Certificate file not found: " + filename);
            }
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8).trim();
        } catch (IOException e) {
            throw new RuntimeException("Failed to load certificate from resources", e);
        }
    }
}
