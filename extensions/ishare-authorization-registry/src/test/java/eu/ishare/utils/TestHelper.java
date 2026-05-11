package eu.ishare.utils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

public class TestHelper {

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
