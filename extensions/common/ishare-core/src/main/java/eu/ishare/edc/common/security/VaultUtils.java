package eu.ishare.edc.common.security;

import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.spi.security.Vault;

import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Base64;
import java.util.List;

/**
 * Utility class for loading cryptographic keys and certificates from the EDC Vault.
 * Consolidated in a shared module so multiple extensions can reuse the same logic.
 */
public class VaultUtils {

    private static final String ISHARE_KEY_ALGORITHM = "RSA";

    private final Vault vault;
    private final Monitor monitor;

    public VaultUtils(Vault vault, Monitor monitor) {
        this.vault = vault;
        this.monitor = monitor;
    }

    public PrivateKey loadPrivateKey(String alias) {
        try {
            monitor.debug("Loading private key from Vault with alias: " + alias);

            var secret = vault.resolveSecret(alias);
            if (secret == null || secret.isBlank()) {
                throw new VaultKeyLoadingException("Vault secret not found for private key alias: " + alias);
            }

            var privateKey = parsePrivateKeyFromPem(secret);

            monitor.debug("Successfully loaded private key from Vault with alias: " + alias);
            return privateKey;

        } catch (Exception e) {
            monitor.severe("Failed to load private key from Vault with alias '" + alias + "': " + e.getMessage(), e);
            throw new VaultKeyLoadingException("Failed to load private key from Vault", e);
        }
    }

    public List<X509Certificate> loadCertificateChain(String alias) {
        try {
            monitor.debug("Loading certificate chain from Vault with alias: " + alias);

            var secret = vault.resolveSecret(alias);
            if (secret == null || secret.isBlank()) {
                throw new VaultKeyLoadingException("Vault secret not found for certificate alias: " + alias);
            }

            CertificateFactory cf = CertificateFactory.getInstance("X.509");
            var input = new java.io.ByteArrayInputStream(secret.getBytes());
            var cert = (X509Certificate) cf.generateCertificate(input);

            monitor.debug("Successfully loaded certificate chain from Vault with alias: " + alias);
            return List.of(cert);

        } catch (Exception e) {
            monitor.severe("Failed to load certificate chain from Vault with alias '" + alias + "': " + e.getMessage(), e);
            throw new VaultKeyLoadingException("Failed to load certificate from Vault", e);
        }
    }

    private PrivateKey parsePrivateKeyFromPem(String privateKeyPem) throws Exception {
        String privateKeyContent = privateKeyPem
                .replaceAll("-----BEGIN PRIVATE KEY-----", "")
                .replaceAll("-----END PRIVATE KEY-----", "")
                .replaceAll("-----BEGIN RSA PRIVATE KEY-----", "")
                .replaceAll("-----END RSA PRIVATE KEY-----", "")
                .replaceAll("\\s", "");

        byte[] keyBytes = Base64.getDecoder().decode(privateKeyContent);
        PKCS8EncodedKeySpec keySpec = new PKCS8EncodedKeySpec(keyBytes);
        KeyFactory keyFactory = KeyFactory.getInstance(ISHARE_KEY_ALGORITHM);
        return keyFactory.generatePrivate(keySpec);
    }

    public static class VaultKeyLoadingException extends RuntimeException {

        public VaultKeyLoadingException(String message) {
            super(message);
        }

        public VaultKeyLoadingException(String message, Throwable cause) {
            super(message, cause);
        }
    }
}
