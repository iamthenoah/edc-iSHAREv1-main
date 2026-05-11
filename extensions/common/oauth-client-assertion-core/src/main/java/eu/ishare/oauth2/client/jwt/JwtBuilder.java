package eu.ishare.oauth2.client.jwt;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.JWSSigner;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.util.Base64;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import eu.ishare.oauth2.client.spi.SignatureException;

import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Builder class for creating JWT tokens with various claims and signatures. This class provides a
 * fluent API for constructing JWT tokens for OAuth 2.0 client assertions and other authentication
 * purposes.
 */
public class JwtBuilder {

    private final JWTClaimsSet.Builder claimsBuilder;
    private JWSAlgorithm algorithm;
    private PrivateKey privateKey;
    private List<X509Certificate> certificateChain;

    /** Creates a new JWT builder instance. */
    public JwtBuilder() {
        this.claimsBuilder = new JWTClaimsSet.Builder();
    }

    /**
     * Sets the issuer claim.
     *
     * @param issuer The issuer identifier
     * @return This builder instance
     */
    public JwtBuilder issuer(String issuer) {
        claimsBuilder.issuer(issuer);
        return this;
    }

    /**
     * Sets the subject claim.
     *
     * @param subject The subject identifier
     * @return This builder instance
     */
    public JwtBuilder subject(String subject) {
        claimsBuilder.subject(subject);
        return this;
    }

    /**
     * Sets the audience claim.
     *
     * @param audience The audience identifier
     * @return This builder instance
     */
    public JwtBuilder audience(String audience) {
        claimsBuilder.audience(audience);
        return this;
    }

    /**
     * Sets the issued at time.
     *
     * @param issuedAt The issued at time
     * @return This builder instance
     */
    public JwtBuilder issuedAt(Instant issuedAt) {
        claimsBuilder.issueTime(Date.from(issuedAt));
        return this;
    }

    /**
     * Sets the issued at time to now.
     *
     * @return This builder instance
     */
    public JwtBuilder issuedAtNow() {
        return issuedAt(Instant.now());
    }

    /**
     * Sets the not before time to now.
     *
     * @return This builder instance
     */
    public JwtBuilder notBeforeNow() {
        return notBefore(Instant.now());
    }

    /**
     * Sets the expiration time.
     *
     * @param expiresAt The expiration time
     * @return This builder instance
     */
    public JwtBuilder expiresAt(Instant expiresAt) {
        claimsBuilder.expirationTime(Date.from(expiresAt));
        return this;
    }

    /**
     * Sets the expiration time relative to now.
     *
     * @param ttlSeconds Time-to-live in seconds from now
     * @return This builder instance
     */
    public JwtBuilder expiresIn(int ttlSeconds) {
        return expiresAt(Instant.now().plusSeconds(ttlSeconds));
    }

    /**
     * Sets the not before time.
     *
     * @param notBefore The not before time
     * @return This builder instance
     */
    public JwtBuilder notBefore(Instant notBefore) {
        claimsBuilder.notBeforeTime(Date.from(notBefore));
        return this;
    }

    /**
     * Sets the JWT ID claim.
     *
     * @param jwtId The JWT ID
     * @return This builder instance
     */
    public JwtBuilder jwtId(String jwtId) {
        claimsBuilder.jwtID(jwtId);
        return this;
    }

    /**
     * Adds a custom claim.
     *
     * @param name The claim name
     * @param value The claim value
     * @return This builder instance
     */
    public JwtBuilder claim(String name, Object value) {
        claimsBuilder.claim(name, value);
        return this;
    }

    /**
     * Adds multiple custom claims.
     *
     * @param claims Map of claim names to values
     * @return This builder instance
     */
    public JwtBuilder claims(Map<String, Object> claims) {
        claims.forEach(claimsBuilder::claim);
        return this;
    }

    /**
     * Sets the signing algorithm.
     *
     * @param algorithm The JWS algorithm (e.g., "RS256", "RS384", "RS512")
     * @return This builder instance
     */
    public JwtBuilder algorithm(String algorithm) {
        this.algorithm = JWSAlgorithm.parse(algorithm);
        return this;
    }

    /**
     * Sets the private key for signing.
     *
     * @param privateKey The private key
     * @return This builder instance
     */
    public JwtBuilder privateKey(PrivateKey privateKey) {
        this.privateKey = privateKey;
        return this;
    }

    /**
     * Sets the certificate chain for the JWT header x5c parameter. Certificates will be
     * DER-encoded and base64-encoded internally according to JWS requirements.
     *
     * @param certificateChain The list of X509 certificates
     * @return This builder instance
     */
    public JwtBuilder certificateChain(List<X509Certificate> certificateChain) {
        this.certificateChain = certificateChain;
        return this;
    }

    /**
     * Builds and signs the JWT token.
     *
     * @return The signed JWT token as a string
     * @throws SignatureException if signing fails
     */
    public String build() throws SignatureException {
        if (algorithm == null) {
            throw new SignatureException("Algorithm is required");
        }
        if (privateKey == null) {
            throw new SignatureException("Private key is required");
        }

        try {
            JWTClaimsSet claimsSet = claimsBuilder.build();
            JWSHeader.Builder headerBuilder = new JWSHeader.Builder(algorithm)
                    .type(com.nimbusds.jose.JOSEObjectType.JWT);

            if (certificateChain != null && !certificateChain.isEmpty()) {
                List<Base64> base64Certs = certificateChain.stream()
                        .map(cert -> {
                            try {
                                String b64 = java.util.Base64.getEncoder().encodeToString(cert.getEncoded());
                                return new Base64(b64);
                            } catch (Exception e) {
                                throw new CertificateEncodingException("Failed to encode certificate for x5c header", e);
                            }
                        })
                        .collect(Collectors.toList());
                headerBuilder.x509CertChain(base64Certs);
            }

            JWSHeader header = headerBuilder.build();
            SignedJWT signedJwt = new SignedJWT(header, claimsSet);

            JWSSigner signer = new RSASSASigner(privateKey);
            signedJwt.sign(signer);

            return signedJwt.serialize();
        } catch (JOSEException e) {
            throw new SignatureException("Failed to sign JWT: " + e.getMessage(), e);
        }
    }

    /**
     * Builds the JWT claims set without signing.
     *
     * @return The JWT claims set
     */
    public JWTClaimsSet buildClaims() {
        return claimsBuilder.build();
    }

    /**
     * Creates a new JWT builder instance.
     *
     * @return A new JWT builder instance
     */
    public static JwtBuilder create() {
        return new JwtBuilder();
    }
}
