package eu.ishare.edc.authorization;

import eu.ishare.edc.authorization.api.IshareAuthorizationRegistryApiController;
import eu.ishare.edc.authorization.config.IshareAuthorizationRegistryConfig;
import eu.ishare.edc.authorization.policy.LicenceCheckFunction;
import eu.ishare.edc.authorization.policy.RegistryCheckFunction;
import eu.ishare.edc.authorization.policy.util.ParticipantAgentValidator;
import eu.ishare.edc.authorization.spi.IshareAuthorizationService;
import eu.ishare.edc.common.exception.IshareRegistryConfigurationException;
import eu.ishare.edc.common.security.VaultUtils;
import eu.ishare.edc.registry.IshareParticipantRegistryExtension;
import eu.ishare.edc.registry.spi.IshareParticipantRegistryService;
import eu.ishare.oauth2.client.token.TokenService;
import org.eclipse.edc.connector.controlplane.asset.spi.index.AssetIndex;
import org.eclipse.edc.connector.controlplane.contract.spi.policy.TransferProcessPolicyContext;
import org.eclipse.edc.policy.engine.spi.PolicyEngine;
import org.eclipse.edc.policy.engine.spi.RuleBindingRegistry;
import org.eclipse.edc.policy.model.Permission;
import org.eclipse.edc.runtime.metamodel.annotation.Extension;
import org.eclipse.edc.runtime.metamodel.annotation.Inject;
import org.eclipse.edc.runtime.metamodel.annotation.Provider;
import org.eclipse.edc.runtime.metamodel.annotation.Setting;
import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.spi.security.Vault;
import org.eclipse.edc.spi.system.ServiceExtension;
import org.eclipse.edc.spi.system.ServiceExtensionContext;
import org.eclipse.edc.web.spi.WebService;

import static org.eclipse.edc.policy.model.OdrlNamespace.ODRL_SCHEMA;

/**
 * EDC extension for iSHARE Authorization Registry integration.
 * Provides services for delegation evidence verification during transfer process.
 */
@Extension(value = IshareAuthorizationRegistryExtension.NAME)
public class IshareAuthorizationRegistryExtension implements ServiceExtension {

    public static final String NAME = "iSHARE Authorization Registry Extension";

    private static final String ISHARE_NAMESPACE = "https://w3id.org/iSHAREScheme/v2.0.1/policy#";
    private static final String ISHARE_PREFIX = "ishare:";

    // Constraint key local names (for leftOperand binding)
    private static final String CONSTRAINT_DELEGATION_WITH_LICENCE = "hasDelegationWithLicence";
    private static final String CONSTRAINT_DELEGATION_FROM_REGISTRY = "hasDelegationFromRegistry";

    @Setting(key = "ishare.authorization.token.endpoint")
    private String authorizationTokenEndpoint;

    @Setting(key = "ishare.authorization.base.url", defaultValue = "https://ar.isharetest.net")
    private String authorizationBaseUrl;

    @Setting(key = "ishare.authorization.client.id")
    private String clientId;

    @Setting(key = "ishare.authorization.oauth.audience")
    private String authorizationOauthAudience;

    @Setting(key = "ishare.authorization.private.key.alias")
    private String privateKeyAlias;

    @Setting(key = "ishare.authorization.certificate.alias")
    private String certificateAlias;

    @Setting(key = "ishare.authorization.token.ttl.seconds", defaultValue = "30")
    private int tokenTtlSeconds;

    @Setting(key = "ishare.authorization.timeout.seconds", defaultValue = "30")
    private int timeoutSeconds;

    @Inject
    private Monitor monitor;

    @Inject
    private Vault vault;

    @Inject
    private PolicyEngine policyEngine;

    @Inject
    private RuleBindingRegistry ruleBindingRegistry;

    @Inject
    private AssetIndex assetIndex;

    @Inject
    private IshareParticipantRegistryService participantRegistryService;

    @Inject
    private WebService webService;

    private VaultUtils vaultUtils;
    private TokenService tokenService;
    private IshareAuthorizationService authorizationService;

    @Override
    public String name() {
        return NAME;
    }

    @Override
    public void initialize(ServiceExtensionContext context) {
        monitor.info("Initializing " + NAME);

        try {
            vaultUtils = new VaultUtils(vault, monitor);
            tokenService = new TokenService();
            monitor.info(NAME + " initialized successfully");
        } catch (Exception e) {
            monitor.warning(String.format("%s initialization failed: %s", NAME, e.getMessage()));
        }
    }

    @Provider
    public IshareAuthorizationService createAuthorizationService() {
        try {
            var config = createConfigFromSettings();
            config.validate();

            authorizationService = new IshareAuthorizationServiceImpl(
                    config,
                    tokenService,
                    monitor
            );

            registerAuthorizationPolicies(authorizationService);
            registerApiEndpoints();
            return authorizationService;

        } catch (IshareRegistryConfigurationException e) {
            monitor.severe("Failed to create iSHARE Authorization Registry service: " + e.getMessage(), e);
            throw e;
        }
    }

    private void registerAuthorizationPolicies(IshareAuthorizationService authorizationService) {
        monitor.info("Registering iSHARE authorization registry policy constraints");

        var agentValidator = new ParticipantAgentValidator();

        var licenceCheckFunction = new LicenceCheckFunction(
                authorizationService, agentValidator, assetIndex, participantRegistryService, monitor);
        var registryCheckFunction = new RegistryCheckFunction(
                authorizationService, agentValidator, assetIndex, participantRegistryService, monitor);

        registerTransferConstraint(
                LicenceCheckFunction.CONSTRAINT_KEY,
                CONSTRAINT_DELEGATION_WITH_LICENCE,
                licenceCheckFunction);
        registerTransferConstraint(
                RegistryCheckFunction.CONSTRAINT_KEY,
                CONSTRAINT_DELEGATION_FROM_REGISTRY,
                registryCheckFunction);

        monitor.info("Authorization registry policy constraints registered successfully");
    }

    private void registerApiEndpoints() {
        if (authorizationService == null) {
            monitor.warning("Cannot register API endpoints: authorization service is null");
            return;
        }

        try {
            var apiController = new IshareAuthorizationRegistryApiController(
                    authorizationService,
                    monitor,
                    clientId);

            webService.registerResource(IshareParticipantRegistryExtension.ISHARE_API_CONTEXT, apiController);

            monitor.info("iSHARE Authorization Registry API endpoints registered in context: " +
                    IshareParticipantRegistryExtension.ISHARE_API_CONTEXT);
        } catch (Exception e) {
            monitor.severe("Failed to register iSHARE Authorization Registry API endpoints", e);
        }
    }

    private void registerTransferConstraint(
            String constraintKey,
            String constraintKeyLocalName,
            org.eclipse.edc.policy.engine.spi.AtomicConstraintRuleFunction<Permission, TransferProcessPolicyContext> function) {

        var transferScope = TransferProcessPolicyContext.TRANSFER_SCOPE;

        monitor.debug(String.format("Registering constraint '%s' for scope '%s'", constraintKey, transferScope));

        bindConstraintAllForms(transferScope, constraintKey, constraintKeyLocalName);
        bindUseAction(transferScope);

        policyEngine.registerFunction(
                TransferProcessPolicyContext.class,
                Permission.class,
                constraintKey,
                function);
        policyEngine.registerFunction(
                TransferProcessPolicyContext.class,
                Permission.class,
                ISHARE_PREFIX + constraintKeyLocalName,
                function);
        policyEngine.registerFunction(
                TransferProcessPolicyContext.class,
                Permission.class,
                constraintKeyLocalName,
                function);
    }

    private void bindConstraintAllForms(String scope, String fullIri, String constraintKey) {
        ruleBindingRegistry.bind(fullIri, scope);
        ruleBindingRegistry.bind(ISHARE_PREFIX + constraintKey, scope);
        if (constraintKey != null && !constraintKey.isBlank()) {
            ruleBindingRegistry.bind(constraintKey, scope);
        }
        monitor.debug(String.format("Bound constraint variants: %s, %s%s, %s to scope %s",
                fullIri, ISHARE_PREFIX, constraintKey, constraintKey, scope));
    }

    private void bindUseAction(String scope) {
        ruleBindingRegistry.bind("odrl:use", scope);
        ruleBindingRegistry.bind("use", scope);
        ruleBindingRegistry.bind(ODRL_SCHEMA + "use", scope);
    }

    private IshareAuthorizationRegistryConfig createConfigFromSettings() {
        var config = IshareAuthorizationRegistryConfig.builder()
                .tokenEndpoint(authorizationTokenEndpoint)
                .clientId(clientId)
                .audience(authorizationOauthAudience)
                .ttlSeconds(tokenTtlSeconds)
                .baseUrl(authorizationBaseUrl)
                .timeoutSeconds(timeoutSeconds)
                .privateKeyAlias(privateKeyAlias)
                .certificateAlias(certificateAlias)
                .build();

        try {
            var privateKey = vaultUtils.loadPrivateKey(privateKeyAlias);
            var certificateChain = vaultUtils.loadCertificateChain(certificateAlias);
            config.setPrivateKey(privateKey);
            config.setCertificateChain(certificateChain);
            monitor.info("Successfully loaded keys from Vault for iSHARE authorization registry");
            return config;
        } catch (VaultUtils.VaultKeyLoadingException e) {
            throw new IshareRegistryConfigurationException("Failed to load keys from Vault", e);
        }
    }
}
