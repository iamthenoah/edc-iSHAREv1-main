package eu.ishare.oauth2.client.token;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

/** Unit tests for TokenCache class. */
class TokenCacheTest {

    private TokenCache tokenCache;
    private TokenResponse validToken;
    private TokenResponse expiredToken;

    @BeforeEach
    void setUp() {
        tokenCache = new TokenCache();

        // Create a valid token (expires in 1 hour)
        validToken = new TokenResponse("valid-token", "Bearer", 3600L);
        validToken.setIssuedAt(Instant.now());

        // Create an expired token
        expiredToken = new TokenResponse("expired-token", "Bearer", 3600L);
        expiredToken.setIssuedAt(Instant.now().minusSeconds(7200)); // Issued 2 hours ago
    }

    @Test
    void should_store_and_retrieve_token() {
        String key = "test-key";

        tokenCache.put(key, validToken);
        TokenResponse retrieved = tokenCache.get(key);

        assertThat(retrieved).isNotNull();
        assertThat(retrieved.getAccessToken()).isEqualTo("valid-token");
        assertThat(retrieved.getTokenType()).isEqualTo("Bearer");
    }

    @Test
    void should_return_null_for_missing_key() {
        TokenResponse retrieved = tokenCache.get("non-existent-key");
        assertThat(retrieved).isNull();
    }

    @Test
    void should_return_null_for_null_key() {
        TokenResponse retrieved = tokenCache.get(null);
        assertThat(retrieved).isNull();
    }

    @Test
    void should_not_store_null_key() {
        tokenCache.put(null, validToken);
        assertThat(tokenCache.size()).isEqualTo(0);
    }

    @Test
    void should_not_store_null_token() {
        tokenCache.put("test-key", null);
        assertThat(tokenCache.size()).isEqualTo(0);
    }

    @Test
    void should_remove_expired_tokens() {
        String key = "expired-key";

        tokenCache.put(key, expiredToken);
        assertThat(tokenCache.size()).isEqualTo(1);

        TokenResponse retrieved = tokenCache.get(key);
        assertThat(retrieved).isNull();
        assertThat(tokenCache.size()).isEqualTo(0);
    }

    @Test
    void should_remove_tokens_that_will_expire_soon() {
        String key = "soon-expired-key";

        // Create a token that expires in 10 seconds
        TokenResponse soonExpiredToken = new TokenResponse("soon-expired", "Bearer", 10L);
        soonExpiredToken.setIssuedAt(Instant.now());

        tokenCache.put(key, soonExpiredToken);
        assertThat(tokenCache.size()).isEqualTo(1);

        // Request with 30 seconds before expiry threshold
        TokenResponse retrieved = tokenCache.get(key, 30);
        assertThat(retrieved).isNull();
        assertThat(tokenCache.size()).isEqualTo(0);
    }

    @Test
    void should_keep_tokens_that_will_not_expire_soon() {
        String key = "valid-key";

        tokenCache.put(key, validToken);
        assertThat(tokenCache.size()).isEqualTo(1);

        // Request with 30 seconds before expiry threshold
        TokenResponse retrieved = tokenCache.get(key, 30);
        assertThat(retrieved).isNotNull();
        assertThat(tokenCache.size()).isEqualTo(1);
    }

    @Test
    void should_remove_token_by_key() {
        String key = "test-key";

        tokenCache.put(key, validToken);
        assertThat(tokenCache.size()).isEqualTo(1);

        TokenResponse removed = tokenCache.remove(key);
        assertThat(removed).isNotNull();
        assertThat(removed.getAccessToken()).isEqualTo("valid-token");
        assertThat(tokenCache.size()).isEqualTo(0);
    }

    @Test
    void should_return_null_when_removing_non_existent_key() {
        TokenResponse removed = tokenCache.remove("non-existent-key");
        assertThat(removed).isNull();
    }

    @Test
    void should_check_if_token_exists() {
        String key = "test-key";

        assertThat(tokenCache.contains(key)).isFalse();

        tokenCache.put(key, validToken);
        assertThat(tokenCache.contains(key)).isTrue();

        tokenCache.remove(key);
        assertThat(tokenCache.contains(key)).isFalse();
    }

    @Test
    void should_not_contain_expired_tokens() {
        String key = "expired-key";

        tokenCache.put(key, expiredToken);
        assertThat(tokenCache.contains(key)).isFalse();
    }

    @Test
    void should_clear_all_tokens() {
        tokenCache.put("key1", validToken);
        tokenCache.put("key2", validToken);
        assertThat(tokenCache.size()).isEqualTo(2);

        tokenCache.clear();
        assertThat(tokenCache.size()).isEqualTo(0);
        assertThat(tokenCache.isEmpty()).isTrue();
    }

    @Test
    void should_manually_remove_expired_tokens() {
        tokenCache.put("valid-key", validToken);
        tokenCache.put("expired-key", expiredToken);
        assertThat(tokenCache.size()).isEqualTo(2);

        int removed = tokenCache.removeExpired();
        assertThat(removed).isEqualTo(1);
        assertThat(tokenCache.size()).isEqualTo(1);
    }

    @Test
    void should_track_cache_statistics() {
        // Initial state
        assertThat(tokenCache.getHits()).isEqualTo(0);
        assertThat(tokenCache.getMisses()).isEqualTo(0);
        assertThat(tokenCache.getEvictions()).isEqualTo(0);
        assertThat(tokenCache.calculateHitRate()).isEqualTo(0.0);

        // Miss
        tokenCache.get("non-existent");
        assertThat(tokenCache.getMisses()).isEqualTo(1);
        assertThat(tokenCache.calculateHitRate()).isEqualTo(0.0);

        // Hit
        tokenCache.put("test-key", validToken);
        tokenCache.get("test-key");
        assertThat(tokenCache.getHits()).isEqualTo(1);
        assertThat(tokenCache.getMisses()).isEqualTo(1);
        assertThat(tokenCache.calculateHitRate()).isEqualTo(50.0);

        // Eviction
        tokenCache.put("expired-key", expiredToken);
        tokenCache.get("expired-key");
        assertThat(tokenCache.getEvictions()).isEqualTo(1);
    }

    @Test
    void should_provide_cache_stats_string() {
        String stats = tokenCache.getStats();
        assertThat(stats).contains("TokenCache");
        assertThat(stats).contains("size=0");
        assertThat(stats).contains("hits=0");
        assertThat(stats).contains("misses=0");
        assertThat(stats).contains("evictions=0");
        assertThat(stats).contains("hitRate=0,00%");
    }

    @Test
    void should_be_thread_safe() throws InterruptedException {
        int numThreads = 10;
        int operationsPerThread = 100;
        Thread[] threads = new Thread[numThreads];

        for (int i = 0; i < numThreads; i++) {
            final int threadId = i;
            threads[i] =
                    new Thread(
                            () -> {
                                for (int j = 0; j < operationsPerThread; j++) {
                                    String key = "key-" + threadId + "-" + j;
                                    tokenCache.put(key, validToken);
                                    tokenCache.get(key);
                                }
                            });
        }

        // Start all threads
        for (Thread thread : threads) {
            thread.start();
        }

        // Wait for all threads to complete
        for (Thread thread : threads) {
            thread.join();
        }

        // Verify cache is in consistent state
        assertThat(tokenCache.size()).isEqualTo(numThreads * operationsPerThread);
        assertThat(tokenCache.getHits()).isEqualTo(numThreads * operationsPerThread);
    }

    @Test
    void should_handle_concurrent_expired_token_removal() throws InterruptedException {
        // Add some expired tokens
        for (int i = 0; i < 10; i++) {
            tokenCache.put("expired-" + i, expiredToken);
        }

        // Add some valid tokens
        for (int i = 0; i < 10; i++) {
            tokenCache.put("valid-" + i, validToken);
        }

        assertThat(tokenCache.size()).isEqualTo(20);

        // Remove expired tokens concurrently
        Thread thread1 = new Thread(() -> tokenCache.removeExpired());
        Thread thread2 = new Thread(() -> tokenCache.removeExpired());

        thread1.start();
        thread2.start();

        thread1.join();
        thread2.join();

        // Should have only valid tokens left
        assertThat(tokenCache.size()).isEqualTo(10);
    }
}
