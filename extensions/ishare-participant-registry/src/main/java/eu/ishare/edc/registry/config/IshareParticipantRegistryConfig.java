package eu.ishare.edc.registry.config;

import eu.ishare.edc.common.config.IshareBaseRegistryConfig;

/**
 * Configuration class for the iSHARE Participant Registry extension.
 */
public class IshareParticipantRegistryConfig extends IshareBaseRegistryConfig {

    private String partiesEndpoint;
    private String participantId;

    public IshareParticipantRegistryConfig() {
        super();
    }

    private IshareParticipantRegistryConfig(Builder builder) {
        super(builder);
        this.partiesEndpoint = builder.partiesEndpoint;
        this.participantId = builder.participantId;
    }

    public static Builder builder() {
        return new Builder();
    }

    public String getPartiesEndpoint() {
        return partiesEndpoint;
    }

    public void setPartiesEndpoint(String partiesEndpoint) {
        this.partiesEndpoint = partiesEndpoint;
    }

    public String getParticipantId() {
        return participantId;
    }

    public void setParticipantId(String participantId) {
        this.participantId = participantId;
    }

    @Override
    public void validate() {
        validateOauthConfig();
        if (partiesEndpoint == null || partiesEndpoint.trim().isEmpty()) {
            throw new IllegalArgumentException("ishare.registry.parties.endpoint must be configured");
        }
        if (participantId == null || participantId.trim().isEmpty()) {
            throw new IllegalArgumentException("ishare.registry.participant.id must be configured");
        }
    }

    public static class Builder extends IshareBaseRegistryConfig.Builder<Builder> {
        private String partiesEndpoint;
        private String participantId;

        @Override
        protected Builder self() {
            return this;
        }

        public Builder partiesEndpoint(String partiesEndpoint) {
            this.partiesEndpoint = partiesEndpoint;
            return this;
        }

        public Builder participantId(String participantId) {
            this.participantId = participantId;
            return this;
        }

        @Override
        public IshareParticipantRegistryConfig build() {
            return new IshareParticipantRegistryConfig(this);
        }
    }
}
