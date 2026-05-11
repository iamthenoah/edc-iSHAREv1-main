package eu.ishare.edc.registry.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;
import java.util.Map;

/**
 * DTO representing a party entry returned by the iSHARE Participant Registry.
 * Fields mirror the registry JSON structure to enable direct ObjectMapper binding.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record RegistryParty(
        @JsonProperty("id") String id,
        @JsonProperty("alsoKnownAs") List<String> alsoKnownAs,
        @JsonProperty("schemaVersion") String schemaVersion,
        @JsonProperty("party_id") String partyId,
        @JsonProperty("party_name") String partyName,
        @JsonProperty("status") String status,
        @JsonProperty("adherence") Map<String, Object> adherence,
        @JsonProperty("additional_info") Map<String, Object> additionalInfo,
        @JsonProperty("capability_url") String capabilityUrl,
        @JsonProperty("registrar_id") String registrarId,
        @JsonProperty("roles") List<ParticipantInfo.Role> roles,
        @JsonProperty("agreements") List<ParticipantInfo.Agreement> agreements
) {
    @JsonCreator
    public RegistryParty {
        // No-op: record canonical constructor
    }
}
