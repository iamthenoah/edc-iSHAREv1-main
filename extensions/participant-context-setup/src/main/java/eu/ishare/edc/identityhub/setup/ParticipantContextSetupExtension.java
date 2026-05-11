package eu.ishare.edc.identityhub.setup;

import org.eclipse.edc.iam.did.spi.document.Service;
import org.eclipse.edc.identityhub.spi.authentication.ServicePrincipal;
import org.eclipse.edc.identityhub.spi.did.DidDocumentService;
import org.eclipse.edc.identityhub.spi.participantcontext.ParticipantContextService;
import org.eclipse.edc.identityhub.spi.participantcontext.model.KeyDescriptor;
import org.eclipse.edc.identityhub.spi.participantcontext.model.ParticipantManifest;
import org.eclipse.edc.runtime.metamodel.annotation.Extension;
import org.eclipse.edc.runtime.metamodel.annotation.Inject;
import org.eclipse.edc.runtime.metamodel.annotation.Setting;
import org.eclipse.edc.spi.EdcException;
import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.spi.security.Vault;
import org.eclipse.edc.spi.system.ServiceExtension;
import org.eclipse.edc.spi.system.ServiceExtensionContext;

import java.util.Base64;
import java.util.List;
import java.util.Map;

import static eu.ishare.edc.identityhub.setup.ParticipantContextSetupExtension.NAME;

/**
 * This extension provides automatic setup of participant contexts in the
 * Eclipse Dataspace Connector (EDC) Identity Hub. It creates a root user
 * participant context with administrative privileges during the EDC startup
 * process, enabling immediate access to the system with predefined credentials.
 */
@Extension(value = NAME)
public class ParticipantContextSetupExtension implements ServiceExtension {
    public static final String NAME = "ParticipantContext Setup Extension";

    private static final String ROOT_USER_API_KEY_SETTING = "edc.ih.participantcontext.rootuser.apikey";

    @Setting(description = "Id of the root user", key = "edc.ih.participantcontext.rootuser.id")
    private String rootUserParticipantId;

    @Setting(description = "API key of the root user", key = ROOT_USER_API_KEY_SETTING)
    private String rootUserApiKey;

    @Setting(description = "DID of the root user", key = "edc.ih.participantcontext.rootuser.did")
    private String rootUserDid;

    @Setting(description = "Private key alias of the root user", key = "edc.ih.participantcontext.rootuser.privatekey.alias")
    private String rootUserPrivateKeyAlias;

    @Setting(description = "Base URL for issuance service", key = "edc.ih.participantcontext.issuance.baseurl")
    private String issuanceBaseUrl;

    @Setting(description = "Base URL for credentials service", key = "edc.ih.participantcontext.credentials.baseurl")
    private String credentialsBaseUrl;

    @Setting(description = "DSP callback address", key = "edc.dsp.callback.address")
    private String dspCallbackAddress;

    private Monitor monitor;

    @Inject
    private ParticipantContextService participantContextService;

    @Inject
    private DidDocumentService didDocumentService;

    @Inject
    private Vault vault;

    @Override
    public String name() {
        return NAME;
    }

    @Override
    public void initialize(ServiceExtensionContext context) {
        monitor = context.getMonitor();
    }

    @Override
    public void start() {
        // Validate API key upfront
        if (rootUserApiKey == null || rootUserApiKey.trim().isEmpty()) {
            throw new EdcException("Root user API key must be configured via '" + ROOT_USER_API_KEY_SETTING + "'");
        }

        if (!rootUserApiKey.contains(".")) {
            throw new EdcException("Root user API key has an invalid format. It should follow the structure:" +
                    " 'base64(<participantId>).<random-string>'");
        }

        // create root users participant context
        if (participantContextService.getParticipantContext(rootUserParticipantId).succeeded()) { // already exists
            monitor.debug("root user already exists with ID '%s', will not re-create".formatted(rootUserParticipantId));
            return;
        }
        participantContextService.createParticipantContext(ParticipantManifest.Builder.newInstance()
                .participantId(rootUserParticipantId).did(rootUserDid).active(true)
                .key(KeyDescriptor.Builder.newInstance()
                        .keyGeneratorParams(Map.of("algorithm", "EdDSA", "curve", "Ed25519"))
                        .keyId("%s#key-1".formatted(rootUserDid)).privateKeyAlias(rootUserPrivateKeyAlias).build())
                .roles(List.of(ServicePrincipal.ROLE_ADMIN))
                .serviceEndpoint(
                        new Service("%s-credentialservice".formatted(rootUserParticipantId), "CredentialService",
                                "%s/v1/participants/%s".formatted(credentialsBaseUrl,
                                        Base64.getEncoder().encodeToString(rootUserParticipantId.getBytes()))))
                .serviceEndpoint(new Service("%s-issuerservice".formatted(rootUserParticipantId), "IssuerService",
                        "%s/v1alpha/participants/%s".formatted(issuanceBaseUrl,
                                Base64.getEncoder().encodeToString(rootUserParticipantId.getBytes()))))
                .serviceEndpoint(
                        new Service("%s-dsp".formatted(rootUserParticipantId), "ProtocolEndpoint", dspCallbackAddress))
                .build())
                .onSuccess(generatedKey -> {
                    participantContextService.getParticipantContext(rootUserParticipantId)
                            .onSuccess(pc -> vault.storeSecret(pc.getApiTokenAlias(), rootUserApiKey)
                                    .onSuccess(u -> monitor.debug("Root user API key override successful"))
                                    .onFailure(f -> monitor.warning(
                                            "Error storing API key in vault: %s".formatted(f.getFailureDetail()))))
                            .onFailure(f -> monitor.warning("Error overriding API key for '%s': %s"
                                    .formatted(rootUserParticipantId, f.getFailureDetail())));

                    monitor.info("Created root user with configured API key.");
                })
                .orElseThrow(f -> new EdcException("Error creating root user: " + f.getFailureDetail()));
    }
}
