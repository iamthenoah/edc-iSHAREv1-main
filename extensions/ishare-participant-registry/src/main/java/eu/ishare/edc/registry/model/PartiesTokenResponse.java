package eu.ishare.edc.registry.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * DTO representing the decoded JWT payload of the parties_token envelope.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record PartiesTokenResponse(
        @JsonProperty("parties_info") PartiesInfo partiesInfo
) {
    @JsonCreator
    public PartiesTokenResponse {
        // Default constructor needed for Jackson deserialization
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record PartiesInfo(
            @JsonProperty("data") List<RegistryParty> data,
            @JsonProperty("count") Integer count,
            @JsonProperty("total_count") Integer totalCount,
            @JsonProperty("pageCount") Integer pageCount
    ) {
        @JsonCreator
        public PartiesInfo {
            // Default constructor needed for Jackson deserialization
        }
    }
}
