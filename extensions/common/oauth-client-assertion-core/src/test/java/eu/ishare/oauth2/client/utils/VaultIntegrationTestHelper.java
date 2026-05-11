package eu.ishare.oauth2.client.utils;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.hc.client5.http.classic.methods.HttpGet;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.CloseableHttpResponse;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Base64;
import java.util.Map;
import java.util.Properties;

/**
 * Helper class for integration tests that need to interact with HashiCorp Vault.
 * This class provides utilities for resolving private keys from Vault and managing
 * test-specific secrets following the project's established patterns.
 *
 * <p>This helper integrates with the existing HashiCorp Vault infrastructure
 * used by the EDC project, maintaining consistency with vault configuration
 * and secret management approaches.
 */
public class VaultIntegrationTestHelper {

    private static final Logger LOGGER = LoggerFactory.getLogger(VaultIntegrationTestHelper.class);
    private static final String CONFIG_FILE = "integration-test.properties";

    private static final String VAULT_URL_KEY = "edc.vault.hashicorp.url";
    private static final String VAULT_TOKEN_KEY = "edc.vault.hashicorp.token";

    private static final String PARTICIPANT_ID_KEY_TEMPLATE = "ishare.test.participant.%s.id";
    private static final String PRIVATE_KEY_ALIAS_KEY_TEMPLATE = "ishare.test.participant.%s.privatekey.alias";
    private static final String CERTIFICATE_ALIAS_KEY_TEMPLATE = "ishare.test.participant.%s.certificate.alias";
    private static final String CERTIFICATE_PATH_KEY_TEMPLATE = "ishare.certificate.%s.path";

    private static final String DEFAULT_VAULT_URL = "http://localhost:8200";
    private static final String DEFAULT_VAULT_TOKEN = "supersecret";
    private final String vaultUrl;
    private final String vaultToken;
    private final CloseableHttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final Properties testConfig;

    /**
     * Creates a new VaultIntegrationTestHelper with default configuration.
     * Loads configuration from integration-test.properties following the
     * project's configuration pattern.
     *
     * @throws RuntimeException if configuration cannot be loaded
     */
    public VaultIntegrationTestHelper() {
        this.testConfig = loadTestConfiguration();
        this.vaultUrl = testConfig.getProperty(VAULT_URL_KEY, DEFAULT_VAULT_URL);
        this.vaultToken = testConfig.getProperty(VAULT_TOKEN_KEY, DEFAULT_VAULT_TOKEN);
        this.httpClient = HttpClients.createDefault();
        this.objectMapper = new ObjectMapper();
    }

    /**
     * Resolves a private key from HashiCorp Vault using the specified alias.
     * This method follows the same pattern as EDC's Vault integration.
     *
     * @param keyAlias The vault alias for the private key (e.g., "pa0-ishare-test-key")
     * @return The resolved PrivateKey, or null if not found
     * @throws RuntimeException if key resolution fails
     */
    public PrivateKey resolvePrivateKey(String keyAlias) {
        try {
            String secretPath = "secret/data/" + keyAlias;
            String url = vaultUrl + "/v1/" + secretPath;

            HttpGet request = new HttpGet(url);
            request.setHeader("X-Vault-Token", vaultToken);
            request.setHeader("Content-Type", "application/json");

            try (CloseableHttpResponse response = httpClient.execute(request)) {
                int statusCode = response.getCode();
                String responseBody = new String(
                        response.getEntity().getContent().readAllBytes(),
                        StandardCharsets.UTF_8
                );

                if (statusCode == 200) {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> vaultResponse = objectMapper.readValue(responseBody, Map.class);
                    @SuppressWarnings("unchecked")
                    Map<String, Object> data = (Map<String, Object>) vaultResponse.get("data");
                    @SuppressWarnings("unchecked")
                    Map<String, Object> secretData = (Map<String, Object>) data.get("data");

                    String privateKeyPem = (String) secretData.get("content");
                    if (privateKeyPem != null) {
                        return parsePrivateKeyFromPem(privateKeyPem);
                    }
                } else if (statusCode == 404) {
                    LOGGER.warn("Private key not found in Vault: {}", keyAlias);
                    return null;
                } else {
                    LOGGER.error("Failed to resolve private key from Vault. Status: {}, Response: {}", statusCode, responseBody);
                    return null;
                }
            }
        } catch (Exception e) {
            LOGGER.error("Error resolving private key from Vault: {}", e.getMessage(), e);
            return null;
        }

        return null;
    }


    /**
     * Resolves a certificate from HashiCorp Vault and returns it as an {@link X509Certificate}.
     *
     * @param certAlias The vault alias for the certificate (e.g., "pa0-ishare-test-cert")
     * @return The resolved X509Certificate, or null if not found
     */
    public X509Certificate resolveCertificate(String certAlias) {
        String pem = resolveCertificatePem(certAlias);
        if (pem == null) {
            return null;
        }
        try {
            String normalized = pem
                    .replace("-----BEGIN CERTIFICATE-----", "")
                    .replace("-----END CERTIFICATE-----", "")
                    .replaceAll("\\s", "");
            byte[] der = Base64.getDecoder().decode(normalized);
            CertificateFactory cf = CertificateFactory.getInstance("X.509");
            try (ByteArrayInputStream in = new ByteArrayInputStream(der)) {
                return (X509Certificate) cf.generateCertificate(in);
            }
        } catch (Exception e) {
            LOGGER.error("Failed parsing certificate for alias {}: {}", certAlias, e.getMessage(), e);
            return null;
        }
    }

    /**
     * Resolves a certificate from HashiCorp Vault and returns the PEM content as stored.
     *
     * @param certAlias The vault alias for the certificate (e.g., "pa0-ishare-test-cert")
     * @return The certificate PEM content, or null if not found
     */
    public String resolveCertificatePem(String certAlias) {
        try {
            String secretPath = "secret/data/" + certAlias;
            String url = vaultUrl + "/v1/" + secretPath;

            HttpGet request = new HttpGet(url);
            request.setHeader("X-Vault-Token", vaultToken);
            request.setHeader("Content-Type", "application/json");

            try (CloseableHttpResponse response = httpClient.execute(request)) {
                int statusCode = response.getCode();
                String responseBody = new String(
                        response.getEntity().getContent().readAllBytes(),
                        StandardCharsets.UTF_8
                );

                if (statusCode == 200) {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> vaultResponse = objectMapper.readValue(responseBody, Map.class);
                    @SuppressWarnings("unchecked")
                    Map<String, Object> data = (Map<String, Object>) vaultResponse.get("data");
                    @SuppressWarnings("unchecked")
                    Map<String, Object> secretData = (Map<String, Object>) data.get("data");

                    return (String) secretData.get("content");
                } else if (statusCode == 404) {
                    LOGGER.warn("Certificate not found in Vault: {}", certAlias);
                    return null;
                } else {
                    LOGGER.error("Failed to resolve certificate from Vault. Status: {}, Response: {}", statusCode, responseBody);
                    return null;
                }
            }
        } catch (Exception e) {
            LOGGER.error("Error resolving certificate from Vault: {}", e.getMessage(), e);
            return null;
        }
    }

    /**
     * Gets the certificate alias for a given participant.
     * If not configured explicitly, derives it from the private key alias by replacing "-key" with "-cert".
     *
     * @param participantName The participant name (e.g., "pa0", "pa1")
     * @return The vault alias for the participant's certificate
     */
    public String getCertificateAlias(String participantName) {
        String explicit = testConfig.getProperty(String.format(CERTIFICATE_ALIAS_KEY_TEMPLATE, participantName));
        if (explicit != null && !explicit.isEmpty()) {
            return explicit;
        }
        String keyAlias = getPrivateKeyAlias(participantName);
        if (keyAlias != null && !keyAlias.isEmpty()) {
            return keyAlias.replace("-key", "-cert");
        }
        return null;
    }


    /**
     * Checks if HashiCorp Vault is accessible and healthy.
     *
     * @return true if Vault is accessible, false otherwise
     */
    public boolean isVaultHealthy() {
        try {
            String url = vaultUrl + "/v1/sys/health";
            HttpGet request = new HttpGet(url);

            try (CloseableHttpResponse response = httpClient.execute(request)) {
                int statusCode = response.getCode();
                return statusCode == 200;
            }
        } catch (Exception e) {
            LOGGER.warn("Cannot reach Vault at {}: {}", vaultUrl, e.getMessage());
            return false;
        }
    }

    /**
     * Gets a configuration property from the test configuration.
     *
     * @param key The property key
     * @return The property value, or null if not found
     */
    public String getConfigProperty(String key) {
        return testConfig.getProperty(key);
    }

    /**
     * Gets a configuration property with a default value.
     *
     * @param key          The property key
     * @param defaultValue The default value if key is not found
     * @return The property value or default value
     */
    public String getConfigProperty(String key, String defaultValue) {
        return testConfig.getProperty(key, defaultValue);
    }

    /**
     * Gets the private key alias for a given participant.
     *
     * @param participantName The participant name (e.g., "pa0", "pa1")
     * @return The vault alias for the participant's private key
     */
    public String getPrivateKeyAlias(String participantName) {
        return testConfig.getProperty(String.format(PRIVATE_KEY_ALIAS_KEY_TEMPLATE, participantName));
    }

    /**
     * Gets the participant ID for a given participant.
     *
     * @param participantName The participant name (e.g., "pa0", "pa1")
     * @return The iSHARE participant ID (EORI)
     */
    public String getParticipantId(String participantName) {
        return testConfig.getProperty(String.format(PARTICIPANT_ID_KEY_TEMPLATE, participantName));
    }

    /**
     * Loads certificate content from test resources for a given participant.
     *
     * @param participantName The participant name (e.g., "pa0", "pa1")
     * @return The base64-encoded certificate content, or null if not found
     */
    public String loadCertificateContent(String participantName) {
        String certificatePath = testConfig.getProperty(String.format(CERTIFICATE_PATH_KEY_TEMPLATE, participantName));
        if (certificatePath == null) {
            LOGGER.warn("No certificate path configured for participant: {}", participantName);
            return null;
        }

        try (InputStream is = getClass().getClassLoader().getResourceAsStream(certificatePath)) {
            if (is == null) {
                LOGGER.warn("Certificate file not found: {}", certificatePath);
                return null;
            }

            String certificatePem = new String(is.readAllBytes(), StandardCharsets.UTF_8);
            return convertPemToBase64Der(certificatePem);
        } catch (Exception e) {
            LOGGER.error("Error loading certificate for participant {}: {}", participantName, e.getMessage(), e);
            return null;
        }
    }

    /**
     * Converts a PEM certificate to base64-encoded DER format.
     *
     * @param certificatePem The certificate in PEM format
     * @return The base64-encoded DER certificate
     */
    private String convertPemToBase64Der(String certificatePem) {
        return certificatePem
                .replaceAll("-----BEGIN CERTIFICATE-----", "")
                .replaceAll("-----END CERTIFICATE-----", "")
                .replaceAll("\\s", "");
    }

    /**
     * Closes the HTTP client and cleans up resources.
     */
    public void close() {
        try {
            httpClient.close();
        } catch (IOException e) {
            LOGGER.warn("Error closing HTTP client: {}", e.getMessage(), e);
        }
    }

    /**
     * Loads test configuration from integration-test.properties.
     *
     * @return The loaded Properties
     * @throws RuntimeException if configuration cannot be loaded
     */
    private Properties loadTestConfiguration() {
        Properties props = new Properties();
        try (InputStream is = getClass().getClassLoader().getResourceAsStream(CONFIG_FILE)) {
            if (is == null) {
                throw new RuntimeException(CONFIG_FILE + " not found in classpath");
            }
            props.load(is);
            return props;
        } catch (IOException e) {
            throw new RuntimeException("Failed to load integration test configuration", e);
        }
    }

    /**
     * Parses a private key from PEM format.
     *
     * @param privateKeyPem The private key in PEM format
     * @return The parsed PrivateKey
     * @throws Exception if parsing fails
     */
    private PrivateKey parsePrivateKeyFromPem(String privateKeyPem) throws Exception {
        // Remove PEM headers and whitespace
        String privateKeyContent = privateKeyPem
                .replaceAll("-----BEGIN PRIVATE KEY-----", "")
                .replaceAll("-----END PRIVATE KEY-----", "")
                .replaceAll("-----BEGIN RSA PRIVATE KEY-----", "")
                .replaceAll("-----END RSA PRIVATE KEY-----", "")
                .replaceAll("\\s", "");

        byte[] keyBytes = Base64.getDecoder().decode(privateKeyContent);

        PKCS8EncodedKeySpec keySpec = new PKCS8EncodedKeySpec(keyBytes);
        KeyFactory keyFactory = KeyFactory.getInstance("RSA");
        return keyFactory.generatePrivate(keySpec);
    }
}
