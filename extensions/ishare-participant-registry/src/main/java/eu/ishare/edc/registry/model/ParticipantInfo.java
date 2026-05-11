package eu.ishare.edc.registry.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;
import java.util.Map;

/**
 * Represents detailed information about an iSHARE participant.
 * Contains participant metadata, capabilities, roles, and agreements.
 */
public record ParticipantInfo(
        @JsonProperty("id") String id,
        @JsonProperty("alsoKnownAs") List<String> alsoKnownAs,
        @JsonProperty("partyId") String partyId,
        @JsonProperty("participantId") String participantId,
        @JsonProperty("name") String name,
        @JsonProperty("status") String status,
        @JsonProperty("capabilities") List<String> capabilities,
        @JsonProperty("roles") List<Role> roles,
        @JsonProperty("agreements") List<Agreement> agreements,
        @JsonProperty("additionalInfo") Map<String, Object> additionalInfo) {

    @JsonCreator
    public ParticipantInfo(
            @JsonProperty("id") String id,
            @JsonProperty("alsoKnownAs") List<String> alsoKnownAs,
            @JsonProperty("partyId") String partyId,
            @JsonProperty("participantId") String participantId,
            @JsonProperty("name") String name,
            @JsonProperty("status") String status,
            @JsonProperty("capabilities") List<String> capabilities,
            @JsonProperty("roles") List<Role> roles,
            @JsonProperty("agreements") List<Agreement> agreements,
            @JsonProperty("additionalInfo") Map<String, Object> additionalInfo) {
        this.id = id;
        this.alsoKnownAs = alsoKnownAs != null ? List.copyOf(alsoKnownAs) : List.of();
        this.partyId = partyId;
        this.participantId = participantId;
        this.name = name;
        this.status = status;
        this.capabilities = capabilities != null ? List.copyOf(capabilities) : List.of();
        this.roles = roles != null ? List.copyOf(roles) : List.of();
        this.agreements = agreements != null ? List.copyOf(agreements) : List.of();
        this.additionalInfo = additionalInfo != null ? Map.copyOf(additionalInfo) : Map.of();
    }

    /**
     * Represents a role assigned to a participant in the dataspace.
     */
    public record Role(
            @JsonProperty("role") String role,
            @JsonProperty("start_date") String startDate,
            @JsonProperty("end_date") String endDate,
            @JsonProperty("loa") String loa,
            @JsonProperty("complaiancy_verified") String compliancyVerified,
            @JsonProperty("legal_adherence") String legalAdherence) {

        @JsonCreator
        public Role(
                @JsonProperty("role") String role,
                @JsonProperty("start_date") String startDate,
                @JsonProperty("end_date") String endDate,
                @JsonProperty("loa") String loa,
                @JsonProperty("complaiancy_verified") String compliancyVerified,
                @JsonProperty("legal_adherence") String legalAdherence) {
            this.role = role;
            this.startDate = startDate;
            this.endDate = endDate;
            this.loa = loa;
            this.compliancyVerified = compliancyVerified;
            this.legalAdherence = legalAdherence;
        }
    }

    /**
     * Represents an agreement signed by a participant.
     */
    public record Agreement(
            @JsonProperty("type") String type,
            @JsonProperty("title") String title,
            @JsonProperty("status") String status,
            @JsonProperty("sign_date") String signDate,
            @JsonProperty("expiry_date") String expiryDate,
            @JsonProperty("hash_file") String hashFile,
            @JsonProperty("framework") String framework,
            @JsonProperty("dataspace_id") String dataspaceId,
            @JsonProperty("dataspace_title") String dataspaceTitle,
            @JsonProperty("complaiancy_verified") String compliancyVerified) {

        @JsonCreator
        public Agreement(
                @JsonProperty("type") String type,
                @JsonProperty("title") String title,
                @JsonProperty("status") String status,
                @JsonProperty("sign_date") String signDate,
                @JsonProperty("expiry_date") String expiryDate,
                @JsonProperty("hash_file") String hashFile,
                @JsonProperty("framework") String framework,
                @JsonProperty("dataspace_id") String dataspaceId,
                @JsonProperty("dataspace_title") String dataspaceTitle,
                @JsonProperty("complaiancy_verified") String compliancyVerified) {
            this.type = type;
            this.title = title;
            this.status = status;
            this.signDate = signDate;
            this.expiryDate = expiryDate;
            this.hashFile = hashFile;
            this.framework = framework;
            this.dataspaceId = dataspaceId;
            this.dataspaceTitle = dataspaceTitle;
            this.compliancyVerified = compliancyVerified;
        }
    }

    @Override
    public String toString() {
        return "ParticipantInfo{" +
                "id='" + id + '\'' +
                ", alsoKnownAs=" + alsoKnownAs +
                ", partyId='" + partyId + '\'' +
                ", participantId='" + participantId + '\'' +
                ", name='" + name + '\'' +
                ", status='" + status + '\'' +
                ", capabilities=" + capabilities +
                ", roles=" + roles +
                ", agreements=" + agreements +
                ", additionalInfo=" + additionalInfo +
                '}';
    }
}
