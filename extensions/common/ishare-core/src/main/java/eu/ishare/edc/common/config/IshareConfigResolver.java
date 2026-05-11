package eu.ishare.edc.common.config;

import org.eclipse.edc.spi.system.ServiceExtensionContext;

public final class IshareConfigResolver {

    private IshareConfigResolver() {
    }

    public static String resolveString(ServiceExtensionContext context, String primaryKey, String fallbackKey, String defaultValue) {
        var value = trimToNull(context.getSetting(primaryKey, null));
        if (value == null && fallbackKey != null) {
            value = trimToNull(context.getSetting(fallbackKey, null));
        }
        return value != null ? value : defaultValue;
    }

    public static int resolveInt(ServiceExtensionContext context, String primaryKey, String fallbackKey, int defaultValue) {
        var raw = trimToNull(context.getSetting(primaryKey, null));
        if (raw == null && fallbackKey != null) {
            raw = trimToNull(context.getSetting(fallbackKey, null));
        }
        if (raw == null) {
            return defaultValue;
        }
        try {
            return Integer.parseInt(raw);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid numeric value for " + primaryKey + ": " + raw, e);
        }
    }

    public static boolean resolveBoolean(ServiceExtensionContext context, String primaryKey, String fallbackKey, boolean defaultValue) {
        var raw = trimToNull(context.getSetting(primaryKey, null));
        if (raw == null && fallbackKey != null) {
            raw = trimToNull(context.getSetting(fallbackKey, null));
        }
        if (raw == null) {
            return defaultValue;
        }
        return Boolean.parseBoolean(raw);
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        var trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
