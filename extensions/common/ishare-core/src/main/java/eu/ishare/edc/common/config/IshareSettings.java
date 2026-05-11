package eu.ishare.edc.common.config;

public final class IshareSettings {

    private IshareSettings() {
    }

    public static final class Authorization {
        public static final String TOKEN_ENDPOINT = "ishare.authorization.token.endpoint";
        public static final String DELEGATION_ENDPOINT = "ishare.authorization.delegation.endpoint";
        public static final String CLIENT_ID = "ishare.authorization.client.id";
        public static final String AUDIENCE = "ishare.authorization.audience";
        public static final String PRIVATE_KEY_ALIAS = "ishare.authorization.private.key.alias";
        public static final String CERTIFICATE_ALIAS = "ishare.authorization.certificate.alias";
        public static final String TOKEN_TTL_SECONDS = "ishare.authorization.token.ttl.seconds";
        public static final String TIMEOUT_SECONDS = "ishare.authorization.timeout.seconds";
        public static final String SCOPE = "ishare.authorization.scope";
        public static final String POLICY_ISSUER = "ishare.authorization.policy.issuer";
        public static final String POLICY_RESOURCE_TYPE = "ishare.authorization.policy.resource.type";
        public static final String POLICY_RESOURCE_IDENTIFIERS = "ishare.authorization.policy.resource.identifiers";
        public static final String POLICY_RESOURCE_ATTRIBUTES = "ishare.authorization.policy.resource.attributes";
        public static final String POLICY_ACTIONS = "ishare.authorization.policy.actions";
        public static final String POLICY_EFFECT = "ishare.authorization.policy.effect";

        private Authorization() {
        }
    }

    public static final class Registry {
        public static final String TOKEN_ENDPOINT = "ishare.registry.token.endpoint";
        public static final String PARTIES_ENDPOINT = "ishare.registry.parties.endpoint";
        public static final String CLIENT_ID = "ishare.registry.client.id";
        public static final String AUDIENCE = "ishare.registry.audience";
        public static final String PRIVATE_KEY_ALIAS = "ishare.registry.private.key.alias";
        public static final String CERTIFICATE_ALIAS = "ishare.registry.certificate.alias";
        public static final String TOKEN_TTL_SECONDS = "ishare.registry.token.ttl.seconds";
        public static final String TIMEOUT_SECONDS = "ishare.registry.timeout.seconds";
        public static final String PARTICIPANT_ID = "ishare.registry.participant.id";

        private Registry() {
        }
    }
}
