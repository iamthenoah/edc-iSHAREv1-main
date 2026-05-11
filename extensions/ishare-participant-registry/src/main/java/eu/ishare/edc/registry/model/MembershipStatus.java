package eu.ishare.edc.registry.model;

/**
 * Enumeration of membership status values as defined by the iSHARE registry domain.
 */
public enum MembershipStatus {
    ACCEPTED("Accepted"),
    ACTIVE("Active"),
    SIGNED("Signed"),
    UNKNOWN("UNKNOWN");

    private final String wireValue;

    MembershipStatus(String wireValue) {
        this.wireValue = wireValue;
    }

    public String wireValue() {
        return wireValue;
    }

    public static MembershipStatus fromString(String value) {
        if (value == null) {
            return UNKNOWN;
        }
        return switch (value) {
            case "Accepted" -> ACCEPTED;
            case "Active" -> ACTIVE;
            case "Signed" -> SIGNED;
            default -> UNKNOWN;
        };
    }
}
