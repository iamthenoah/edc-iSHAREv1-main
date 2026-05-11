package eu.ishare.oauth2.client.token;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Thread-safe cache for OAuth 2.0 access tokens. This cache stores tokens with their expiration
 * times and provides automatic cleanup of expired tokens.
 */
public class TokenCache {

    private final ConcurrentHashMap<String, CacheEntry> cache = new ConcurrentHashMap<>();
    private final AtomicLong hits = new AtomicLong(0);
    private final AtomicLong misses = new AtomicLong(0);
    private final AtomicLong evictions = new AtomicLong(0);

    /** Cache entry that stores a token with its metadata. */
    private static class CacheEntry {
        private final TokenResponse token;
        private final Instant cachedAt;
        private final String key;

        CacheEntry(String key, TokenResponse token) {
            this.key = key;
            this.token = token;
            this.cachedAt = Instant.now();
        }

        public TokenResponse getToken() {
            return token;
        }

        public Instant getCachedAt() {
            return cachedAt;
        }

        public String getKey() {
            return key;
        }

        public boolean isExpired() {
            return token.isExpired();
        }

        public boolean willExpireWithin(int secondsBeforeExpiry) {
            return token.willExpireWithin(secondsBeforeExpiry);
        }
    }

    /**
     * Puts a token into the cache.
     *
     * @param key The cache key
     * @param token The token to cache
     */
    public void put(String key, TokenResponse token) {
        if (key == null || token == null) {
            return;
        }
        cache.put(key, new CacheEntry(key, token));
    }

    /**
     * Gets a token from the cache.
     *
     * @param key The cache key
     * @return The cached token, or null if not found or expired
     */
    public TokenResponse get(String key) {
        if (key == null) {
            misses.incrementAndGet();
            return null;
        }

        CacheEntry entry = cache.get(key);
        if (entry == null) {
            misses.incrementAndGet();
            return null;
        }

        if (entry.isExpired()) {
            cache.remove(key);
            evictions.incrementAndGet();
            misses.incrementAndGet();
            return null;
        }

        hits.incrementAndGet();
        return entry.getToken();
    }

    /**
     * Gets a token from the cache if it's not expired and won't expire within the specified time.
     *
     * @param key The cache key
     * @param secondsBeforeExpiry The number of seconds before expiry to consider the token stale
     * @return The cached token, or null if not found, expired, or will expire soon
     */
    public TokenResponse get(String key, int secondsBeforeExpiry) {
        if (key == null) {
            misses.incrementAndGet();
            return null;
        }

        CacheEntry entry = cache.get(key);
        if (entry == null) {
            misses.incrementAndGet();
            return null;
        }

        if (entry.isExpired() || entry.willExpireWithin(secondsBeforeExpiry)) {
            cache.remove(key);
            evictions.incrementAndGet();
            misses.incrementAndGet();
            return null;
        }

        hits.incrementAndGet();
        return entry.getToken();
    }

    /**
     * Removes a token from the cache.
     *
     * @param key The cache key
     * @return The removed token, or null if not found
     */
    public TokenResponse remove(String key) {
        if (key == null) {
            return null;
        }
        CacheEntry entry = cache.remove(key);
        return entry != null ? entry.getToken() : null;
    }

    /**
     * Checks if a token exists in the cache and is not expired.
     *
     * @param key The cache key
     * @return true if the token exists and is not expired, false otherwise
     */
    public boolean contains(String key) {
        if (key == null) {
            return false;
        }
        CacheEntry entry = cache.get(key);
        return entry != null && !entry.isExpired();
    }

    /** Clears all tokens from the cache. */
    public void clear() {
        cache.clear();
    }

    /**
     * Removes all expired tokens from the cache.
     *
     * @return The number of expired tokens removed
     */
    public int removeExpired() {
        int removed = 0;
        var iterator = cache.entrySet().iterator();
        while (iterator.hasNext()) {
            var entry = iterator.next();
            if (entry.getValue().isExpired()) {
                iterator.remove();
                evictions.incrementAndGet();
                removed++;
            }
        }
        return removed;
    }

    /**
     * Gets the current size of the cache.
     *
     * @return The number of tokens in the cache
     */
    public int size() {
        return cache.size();
    }

    /**
     * Checks if the cache is empty.
     *
     * @return true if the cache is empty, false otherwise
     */
    public boolean isEmpty() {
        return cache.isEmpty();
    }

    /**
     * Gets cache statistics.
     *
     * @return Cache statistics as a string
     */
    public String getStats() {
        return String.format(
                "TokenCache{size=%d, hits=%d, misses=%d, evictions=%d, hitRate=%.2f%%}",
                size(), hits.get(), misses.get(), evictions.get(), calculateHitRate());
    }

    /**
     * Calculates the cache hit rate.
     *
     * @return The hit rate as a percentage
     */
    public double calculateHitRate() {
        long totalRequests = hits.get() + misses.get();
        if (totalRequests == 0) {
            return 0.0;
        }
        return (double) hits.get() / totalRequests * 100.0;
    }

    /**
     * Gets the number of cache hits.
     *
     * @return The number of hits
     */
    public long getHits() {
        return hits.get();
    }

    /**
     * Gets the number of cache misses.
     *
     * @return The number of misses
     */
    public long getMisses() {
        return misses.get();
    }

    /**
     * Gets the number of cache evictions.
     *
     * @return The number of evictions
     */
    public long getEvictions() {
        return evictions.get();
    }
}
