package eu.ishare.oauth2.client.jwt;

import eu.ishare.oauth2.client.spi.SignatureException;
import eu.ishare.oauth2.client.utils.TestHelper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.security.KeyPair;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Unit tests for SignatureService class. */
class SignatureServiceTest {

    private SignatureService signatureService;
    private KeyPair keyPair;
    private PrivateKey privateKey;
    private PublicKey publicKey;

    @BeforeEach
    void setUp() throws Exception {
        signatureService = new SignatureService();
        var testHelper = new TestHelper();
        keyPair = testHelper.generateTestKeyPair();
        privateKey = keyPair.getPrivate();
        publicKey = keyPair.getPublic();
    }

    @ParameterizedTest
    @ValueSource(strings = {"RS256", "RS384", "RS512"})
    void should_sign_and_verify_data_with_supported_algorithms(String algorithm) throws SignatureException {
        byte[] data = "test data".getBytes();

        byte[] signature = signatureService.sign(data, privateKey, algorithm);
        assertThat(signature).isNotNull();
        assertThat(signature.length).isGreaterThan(0);

        boolean isValid = signatureService.verify(data, signature, publicKey, algorithm);
        assertThat(isValid).isTrue();
    }

    @ParameterizedTest
    @MethodSource("dataVariationsProvider")
    void should_sign_and_verify_various_data_types(byte[] data, String description) throws SignatureException {
        byte[] signature = signatureService.sign(data, privateKey, "RS256");
        assertThat(signature).isNotNull();
        assertThat(signature.length).isGreaterThan(0);

        boolean isValid = signatureService.verify(data, signature, publicKey, "RS256");
        assertThat(isValid).isTrue();
    }

    private static Stream<Arguments> dataVariationsProvider() {
        byte[] largeData = new byte[10000];
        for (int i = 0; i < largeData.length; i++) {
            largeData[i] = (byte) (i % 256);
        }

        return Stream.of(
                Arguments.of("test string data".getBytes(), "string data"),
                Arguments.of(new byte[0], "empty data"),
                Arguments.of(largeData, "large data")
        );
    }

    @Test
    void should_detect_invalid_signature() throws SignatureException {
        byte[] data = "test data".getBytes();
        byte[] signature = signatureService.sign(data, privateKey, "RS256");

        // Modify the data
        byte[] modifiedData = "modified data".getBytes();

        boolean isValid = signatureService.verify(modifiedData, signature, publicKey, "RS256");
        assertThat(isValid).isFalse();
    }

    @Test
    void should_detect_invalid_signature_bytes() throws SignatureException {
        byte[] data = "test data".getBytes();
        byte[] signature = signatureService.sign(data, privateKey, "RS256");

        // Modify the signature
        signature[0] = (byte) (signature[0] + 1);

        boolean isValid = signatureService.verify(data, signature, publicKey, "RS256");
        assertThat(isValid).isFalse();
    }

    @Test
    void should_return_supported_algorithms() {
        String[] algorithms = signatureService.getSupportedAlgorithms();
        assertThat(algorithms).contains("RS256", "RS384", "RS512");
        assertThat(algorithms).hasSize(3);
    }

    @ParameterizedTest
    @MethodSource("supportedAlgorithmsProvider")
    void should_check_supported_algorithms(String algorithm, boolean expectedSupport) {
        assertThat(signatureService.isAlgorithmSupported(algorithm)).isEqualTo(expectedSupport);
    }

    private static Stream<Arguments> supportedAlgorithmsProvider() {
        return Stream.of(
                Arguments.of("RS256", true),
                Arguments.of("RS384", true),
                Arguments.of("RS512", true),
                Arguments.of("HS256", false),
                Arguments.of("ES256", false),
                Arguments.of("INVALID", false)
        );
    }

    @ParameterizedTest
    @MethodSource("invalidAlgorithmProvider")
    void should_throw_exception_for_invalid_algorithm_in_sign(String algorithm, String expectedMessage) {
        byte[] data = "test data".getBytes();

        assertThatThrownBy(() -> signatureService.sign(data, privateKey, algorithm))
                .isInstanceOf(SignatureException.class)
                .hasMessageContaining(expectedMessage);
    }

    private static Stream<Arguments> invalidAlgorithmProvider() {
        return Stream.of(
                Arguments.of(null, "Algorithm cannot be null or empty"),
                Arguments.of("", "Algorithm cannot be null or empty"),
                Arguments.of("   ", "Algorithm cannot be null or empty")
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {"HS256", "ES256", "INVALID", "PS256"})
    void should_throw_exception_for_unsupported_algorithm(String algorithm) {
        byte[] data = "test data".getBytes();

        assertThatThrownBy(() -> signatureService.sign(data, privateKey, algorithm))
                .isInstanceOf(SignatureException.class)
                .hasMessageContaining("Unsupported algorithm: " + algorithm);
    }

    @Test
    void should_throw_exception_for_null_private_key() {
        byte[] data = "test data".getBytes();

        assertThatThrownBy(() -> signatureService.sign(data, null, "RS256"))
                .isInstanceOf(SignatureException.class)
                .hasMessageContaining("Private key cannot be null");
    }

    @Test
    void should_throw_exception_for_null_public_key_in_verification() throws SignatureException {
        byte[] data = "test data".getBytes();
        byte[] signature = signatureService.sign(data, privateKey, "RS256");

        assertThatThrownBy(() -> signatureService.verify(data, signature, null, "RS256"))
                .isInstanceOf(SignatureException.class)
                .hasMessageContaining("Public key cannot be null");
    }

    @ParameterizedTest
    @MethodSource("invalidVerificationAlgorithmProvider")
    void should_throw_exception_for_invalid_algorithm_in_verification(String algorithm, String expectedMessage) throws SignatureException {
        byte[] data = "test data".getBytes();
        byte[] signature = signatureService.sign(data, privateKey, "RS256");

        assertThatThrownBy(() -> signatureService.verify(data, signature, publicKey, algorithm))
                .isInstanceOf(SignatureException.class)
                .hasMessageContaining(expectedMessage);
    }

    private static Stream<Arguments> invalidVerificationAlgorithmProvider() {
        return Stream.of(
                Arguments.of(null, "Algorithm cannot be null or empty"),
                Arguments.of("HS256", "Unsupported algorithm: HS256"),
                Arguments.of("ES256", "Unsupported algorithm: ES256")
        );
    }




}
