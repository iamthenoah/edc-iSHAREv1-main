package eu.ishare.edc.authorization.dto.response;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Response containing the delegation token from the authorization registry.
 */
public record DelegationTokenResponse(
        @JsonProperty("delegation_token") String delegationToken) {

    @JsonCreator
    public DelegationTokenResponse(@JsonProperty("delegation_token") String delegationToken) {
        this.delegationToken = delegationToken;
    }
}
