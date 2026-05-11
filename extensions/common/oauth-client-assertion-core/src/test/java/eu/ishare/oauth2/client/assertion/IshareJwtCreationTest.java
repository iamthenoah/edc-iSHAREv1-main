package eu.ishare.oauth2.client.assertion;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jwt.SignedJWT;
import eu.ishare.oauth2.client.spi.ClientAssertionException;
import eu.ishare.oauth2.client.utils.TestHelper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.interfaces.RSAPublicKey;
import java.text.ParseException;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Integration test to verify JWT creation matches iShare requirements. This test validates that our
 * JWT creation produces tokens compatible with the iShare authentication flow as demonstrated in
 * the scripts.
 */
class IshareJwtCreationTest {

    private PrivateKey privateKey;
    private PublicKey publicKey;
    private String clientId;
    private String audience;
    private String issuer;

    @BeforeEach
    void setUp() {
        var testHelper = new TestHelper();
        var keyPair = testHelper.generateTestKeyPair();
        this.privateKey = keyPair.getPrivate();
        this.publicKey = keyPair.getPublic();

        this.clientId = "EU.EORI.ATNEXYOTESTPA0";
        this.audience = "EU.EORI.NLTESTPIRSAT1";
        this.issuer = "EU.EORI.ATNEXYOTESTPA0";
    }

    @Test
    void should_create_jwt_with_ishare_required_claims()
            throws ClientAssertionException, ParseException {
        var jwt =
                ClientAssertionBuilder.create()
                        .createClientAssertion(clientId, audience, issuer, privateKey, "RS256", 30);

        var signedJwt = SignedJWT.parse(jwt);

        var parts = jwt.split("\\.");
        assertThat(parts).hasSize(3);

        assertThat(signedJwt.getHeader())
                .satisfies(
                        header -> {
                            assertThat(header.getAlgorithm().getName()).isEqualTo("RS256");
                            assertThat(header.getType()).isEqualTo(JOSEObjectType.JWT);
                        });

        assertThat(signedJwt.getJWTClaimsSet())
                .satisfies(
                        claims -> {
                            assertThat(claims.getIssuer()).isEqualTo(issuer);
                            assertThat(claims.getSubject()).isEqualTo(clientId);
                            assertThat(claims.getAudience()).contains(audience);
                            assertThat(claims.getIssueTime()).isNotNull();
                            assertThat(claims.getExpirationTime()).isNotNull();
                            assertThat(claims.getJWTID()).isNotNull();
                        });

        var issuedAt = signedJwt.getJWTClaimsSet().getIssueTime().toInstant();
        var expiresAt = signedJwt.getJWTClaimsSet().getExpirationTime().toInstant();
        long ttlSeconds = expiresAt.getEpochSecond() - issuedAt.getEpochSecond();
        assertThat(ttlSeconds).isEqualTo(30);

        assertThat(signedJwt.getSignature()).isNotNull();
    }

    @Test
    void should_create_jwt_compatible_with_ishare_scripts_format()
            throws ClientAssertionException, ParseException, JOSEException {
        var jwt =
                ClientAssertionBuilder.create()
                        .createClientAssertion(clientId, audience, issuer, privateKey, "RS256", 30);

        var parts = jwt.split("\\.");
        assertThat(parts).hasSize(3);

        for (String part : parts) {
            assertThat(part).doesNotContain("=")
                    .doesNotContain("+")
                    .doesNotContain("/")
                    .matches("[A-Za-z0-9_-]+");
        }

        var signedJwt = SignedJWT.parse(jwt);
        assertThat(signedJwt).isNotNull();

        boolean signatureValid =
                signedJwt.verify(
                        new com.nimbusds.jose.crypto.RSASSAVerifier((RSAPublicKey) publicKey));
        assertThat(signatureValid).isTrue();
    }

    @Test
    void should_create_jwt_with_x5c_certificate_header()
            throws ClientAssertionException, ParseException {
        var certPem = new eu.ishare.oauth2.client.utils.TestHelper().loadCertificateFromResources("certificates/test-certificate.crt");
        var cert = parseCert(certPem);

        var config = OauthConfig.builder()
                .clientId(clientId)
                .tokenEndpoint("https://example.com/token")
                .audience(audience)
                .issuer(issuer)
                .privateKey(privateKey)
                .algorithm("RS256")
                .ttlSeconds(30)
                .certificateChain(java.util.List.of(cert))
                .build();

        var jwt = ClientAssertionBuilder.create().createClientAssertion(config);
        var signedJwt = SignedJWT.parse(jwt);

        var parts = jwt.split("\\.");
        assertThat(parts).hasSize(3);

        // Verify x5c header is present
        assertThat(signedJwt.getHeader().getX509CertChain()).isNotNull().hasSize(1);

        assertThat(signedJwt.getHeader())
                .satisfies(
                        header -> {
                            assertThat(header.getAlgorithm().getName()).isEqualTo("RS256");
                            assertThat(header.getType()).isEqualTo(JOSEObjectType.JWT);
                        });

        assertThat(signedJwt.getJWTClaimsSet())
                .satisfies(
                        claims -> {
                            assertThat(claims.getIssuer()).isEqualTo(issuer);
                            assertThat(claims.getSubject()).isEqualTo(clientId);
                            assertThat(claims.getAudience()).contains(audience);
                            assertThat(claims.getIssueTime()).isNotNull();
                            assertThat(claims.getExpirationTime()).isNotNull();
                            assertThat(claims.getJWTID()).isNotNull();
                        });

        assertThat(signedJwt.getSignature()).isNotNull();
    }

    @Test
    void should_create_jwt_without_x5c_when_certificate_not_provided()
            throws ClientAssertionException, ParseException {
        var config = OauthConfig.builder()
                .clientId(clientId)
                .tokenEndpoint("https://example.com/token")
                .audience(audience)
                .issuer(issuer)
                .privateKey(privateKey)
                .algorithm("RS256")
                .ttlSeconds(30)
                // No certificate content provided
                .build();

        var jwt = ClientAssertionBuilder.create().createClientAssertion(config);
        var signedJwt = SignedJWT.parse(jwt);

        assertThat(signedJwt.getHeader().getX509CertChain()).isNull();

        assertThat(signedJwt.getHeader())
                .satisfies(
                        header -> {
                            assertThat(header.getAlgorithm().getName()).isEqualTo("RS256");
                            assertThat(header.getType()).isEqualTo(JOSEObjectType.JWT);
                        });
    }

    @Test
    void should_create_jwt_with_x5c_using_factory_method_with_custom_claims()
            throws ClientAssertionException, ParseException {
        var certPem = new eu.ishare.oauth2.client.utils.TestHelper().loadCertificateFromResources("certificates/test-certificate.crt");
        var cert = parseCert(certPem);

        java.util.Map<String, Object> customClaims = new java.util.HashMap<>();
        customClaims.put("custom_claim", "custom_value");
        customClaims.put("another_claim", 123);

        var jwt = ClientAssertionBuilder.create()
                .createClientAssertion(
                        clientId,
                        audience,
                        issuer,
                        privateKey,
                        "RS256",
                        30,
                        customClaims,
                        java.util.List.of(cert));

        var signedJwt = SignedJWT.parse(jwt);

        var parts = jwt.split("\\.");
        assertThat(parts).hasSize(3);

        assertThat(signedJwt.getHeader().getX509CertChain()).isNotNull().hasSize(1);

        assertThat(signedJwt.getJWTClaimsSet())
                .satisfies(
                        claims -> {
                            assertThat(claims.getClaim("custom_claim")).isEqualTo("custom_value");
                            assertThat(claims.getClaim("another_claim")).isEqualTo(123L);
                            assertThat(claims.getIssuer()).isEqualTo(issuer);
                            assertThat(claims.getSubject()).isEqualTo(clientId);
                            assertThat(claims.getAudience()).contains(audience);
                        });
    }

    @Test
    void should_validate_certificate_content_not_empty_when_provided() {
        assertThatThrownBy(() -> {
            ClientAssertionBuilder.create()
                    .createClientAssertion(
                            clientId,
                            audience,
                            issuer,
                            privateKey,
                            "RS256",
                            30,
                            new java.util.HashMap<>(),
                            List.of()); // Empty certificate content list
        }).isInstanceOf(ClientAssertionException.class)
                .hasMessageContaining("Certificate chain cannot be empty if provided");

    }

    private java.security.cert.X509Certificate parseCert(String pem) {
        try {
            String normalized = pem
                    .replace("-----BEGIN CERTIFICATE-----", "")
                    .replace("-----END CERTIFICATE-----", "")
                    .replaceAll("\\s", "");
            byte[] der = java.util.Base64.getDecoder().decode(normalized);
            var cf = java.security.cert.CertificateFactory.getInstance("X.509");
            try (var in = new java.io.ByteArrayInputStream(der)) {
                return (java.security.cert.X509Certificate) cf.generateCertificate(in);
            }
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }


}
