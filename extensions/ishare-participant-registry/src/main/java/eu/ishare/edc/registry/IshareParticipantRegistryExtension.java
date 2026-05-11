package eu.ishare.edc.registry;

import eu.ishare.edc.common.security.VaultUtils;
import eu.ishare.edc.registry.api.IshareParticipantRegistryApiController;
import eu.ishare.edc.registry.config.IshareParticipantRegistryConfig;
import eu.ishare.edc.registry.policy.DataspaceAgreementFunctionForCatalog;
import eu.ishare.edc.registry.policy.DataspaceAgreementFunctionForNegotiation;
import eu.ishare.edc.registry.policy.DataspaceMembershipFunctionForCatalog;
import eu.ishare.edc.registry.policy.DataspaceMembershipFunctionForNegotiation;
import eu.ishare.edc.registry.policy.RoleFunctionForCatalog;
import eu.ishare.edc.registry.policy.RoleFunctionForNegotiation;
import eu.ishare.edc.registry.policy.util.IshareOperandParser;
import eu.ishare.edc.registry.policy.util.ParticipantAgentValidator;
import eu.ishare.edc.registry.spi.IshareParticipantRegistryConfigurationException;
import eu.ishare.edc.registry.spi.IshareParticipantRegistryService;
import eu.ishare.oauth2.client.token.TokenService;
import org.eclipse.edc.connector.controlplane.catalog.spi.policy.CatalogPolicyContext;
import org.eclipse.edc.connector.controlplane.contract.spi.policy.ContractNegotiationPolicyContext;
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
import org.eclipse.edc.web.spi.configuration.PortMapping;
import org.eclipse.edc.web.spi.configuration.PortMappingRegistry;

import static org.eclipse.edc.policy.model.OdrlNamespace.ODRL_SCHEMA;

/**
 * EDC extension for iSHARE Participant Registry integration.
 * Provides services for participant membership verification and information retrieval.
 */
@Extension(value = IshareParticipantRegistryExtension.NAME)
public class IshareParticipantRegistryExtension implements ServiceExtension {

    public static final String NAME = "iSHARE Participant Registry Extension";
    public static final String ISHARE_API_CONTEXT = "ishare";
    
    private static final String ISHARE_NAMESPACE = "https://w3id.org/iSHAREScheme/v2.0.1/policy#";
    private static final String ISHARE_PREFIX = "ishare:";
    
    // Constraint key local names (for leftOperand binding)
    private static final String CONSTRAINT_DATASPACE_MEMBERSHIP = "hasDataspaceMembership";
    private static final String CONSTRAINT_DATASPACE_AGREEMENT = "hasDataspaceAgreement";
    private static final String CONSTRAINT_ROLE = "hasRole";

    @Setting(key = "ishare.registry.token.endpoint")
    private String tokenEndpoint;

    @Setting(key = "ishare.registry.parties.endpoint")
    private String partiesEndpoint;

    @Setting(key = "ishare.registry.client.id")
    private String clientId;

    @Setting(key = "ishare.registry.audience")
    private String audience;

    @Setting(key = "ishare.registry.private.key.alias")
    private String privateKeyAlias;

    @Setting(key = "ishare.registry.certificate.alias")
    private String certificateAlias;

    @Setting(key = "ishare.registry.token.ttl.seconds", defaultValue = "30")
    private int tokenTtlSeconds;

    @Setting(key = "ishare.registry.timeout.seconds", defaultValue = "30")
    private int timeoutSeconds;

    @Setting(key = "ishare.registry.participant.id")
    private String registryParticipantId;

    @Inject
    private Monitor monitor;

    @Inject
    private Vault vault;

    @Inject
    private PolicyEngine policyEngine;

    @Inject
    private RuleBindingRegistry ruleBindingRegistry;

    @Inject
    private WebService webService;

    @Inject
    private PortMappingRegistry portMappingRegistry;

    @Setting(key = "web.http.ishare.port", defaultValue = "8100")
    private int ishareApiPort;

    @Setting(key = "web.http.ishare.path", defaultValue = "/api/ishare")
    private String ishareApiPath;

    private VaultUtils vaultUtils;

    private TokenService tokenService;

    private IshareParticipantRegistryService registryService;

    @Override
    public String name() {
        return NAME;
    }

    @Override
    public void initialize(ServiceExtensionContext context) {
        monitor.info("Initializing " + NAME);

        try {
            // Register the ISHARE API context with port mapping
            var portMapping = new PortMapping(ISHARE_API_CONTEXT, ishareApiPort, ishareApiPath);
            portMappingRegistry.register(portMapping);
            monitor.info(String.format("Registered iSHARE API context at port %d with path %s",
                    ishareApiPort, ishareApiPath));

            vaultUtils = new VaultUtils(vault, monitor);
            tokenService = new TokenService();
            monitor.info(NAME + " initialized successfully");
        } catch (Exception e) {
            monitor.warning(String.format("%s initialization failed: %s", NAME, e.getMessage()));
        }
    }

    @Provider
    public IshareParticipantRegistryService createRegistryService() {
        try {
            var config = createConfigFromSettings();
            registryService = new IshareParticipantRegistryServiceImpl(
                    config,
                    tokenService,
                    monitor
            );

            registerParticipantPolicies(registryService, config.getParticipantId());
            registerApiEndpoints();
            
            return registryService;

        } catch (IshareParticipantRegistryConfigurationException e) {
            monitor.severe("Failed to create iSHARE registry service: " + e.getMessage(), e);
            throw e;
        }
    }

    private void registerApiEndpoints() {
        if (registryService == null) {
            monitor.warning("Cannot register API endpoints: registry service is null");
            return;
        }

        try {
            // Pass the participant's own ID to the controller as the default
            var apiController = new IshareParticipantRegistryApiController(
                    registryService, 
                    monitor, 
                    registryParticipantId);
            
            // Register the controller in the ISHARE context
            webService.registerResource(ISHARE_API_CONTEXT, apiController);
            
            monitor.info(String.format(
                    "iSHARE Participant Registry API endpoints registered at http://localhost:%d%s/v1/ishare/participants",
                    ishareApiPort, ishareApiPath));
        } catch (Exception e) {
            monitor.severe("Failed to register iSHARE Participant Registry API endpoints", e);
        }
    }

    private void registerParticipantPolicies(
            IshareParticipantRegistryService registryService,
            String participantId) {

        monitor.info("Registering iSHARE participant registry policy constraints");

        var operandParser = new IshareOperandParser();
        var agentValidator = new ParticipantAgentValidator();

        // Functions for ContractNegotiationPolicyContext
        var membershipFunctionForNegotiation = new DataspaceMembershipFunctionForNegotiation(
                registryService, operandParser, agentValidator, monitor);
        var agreementFunctionForNegotiation = new DataspaceAgreementFunctionForNegotiation(
                registryService, operandParser, agentValidator, monitor);
        var roleFunctionForNegotiation = new RoleFunctionForNegotiation(
                registryService, operandParser, agentValidator, monitor);

        // Functions for CatalogPolicyContext
        var membershipFunctionForCatalog = new DataspaceMembershipFunctionForCatalog(
                registryService, operandParser, agentValidator, monitor);
        var agreementFunctionForCatalog = new DataspaceAgreementFunctionForCatalog(
                registryService, operandParser, agentValidator, monitor);
        var roleFunctionForCatalog = new RoleFunctionForCatalog(
                registryService, operandParser, agentValidator, monitor);

        registerNegotiationConstraint(
                DataspaceMembershipFunctionForNegotiation.CONSTRAINT_KEY, 
                CONSTRAINT_DATASPACE_MEMBERSHIP,
                membershipFunctionForNegotiation);
        registerNegotiationConstraint(
                DataspaceAgreementFunctionForNegotiation.CONSTRAINT_KEY, 
                CONSTRAINT_DATASPACE_AGREEMENT,
                agreementFunctionForNegotiation);
        registerNegotiationConstraint(
                RoleFunctionForNegotiation.CONSTRAINT_KEY, 
                CONSTRAINT_ROLE,
                roleFunctionForNegotiation);

        registerCatalogConstraint(
                DataspaceMembershipFunctionForCatalog.CONSTRAINT_KEY, 
                CONSTRAINT_DATASPACE_MEMBERSHIP,
                membershipFunctionForCatalog);
        registerCatalogConstraint(
                DataspaceAgreementFunctionForCatalog.CONSTRAINT_KEY, 
                CONSTRAINT_DATASPACE_AGREEMENT,
                agreementFunctionForCatalog);
        registerCatalogConstraint(
                RoleFunctionForCatalog.CONSTRAINT_KEY, 
                CONSTRAINT_ROLE,
                roleFunctionForCatalog);

        monitor.info("Participant registry policy constraints registered successfully");
    }

    private void registerNegotiationConstraint(
            String constraintKey,
            String constraintKeyLocalName,
            org.eclipse.edc.policy.engine.spi.AtomicConstraintRuleFunction<Permission, ContractNegotiationPolicyContext> function) {

        var negotiationScope = ContractNegotiationPolicyContext.NEGOTIATION_SCOPE;

        monitor.debug(String.format("Registering constraint '%s' for scope '%s'", constraintKey, negotiationScope));

        bindConstraintAllForms(negotiationScope, constraintKey, constraintKeyLocalName);
        bindUseAction(negotiationScope);

        policyEngine.registerFunction(
                ContractNegotiationPolicyContext.class,
                Permission.class,
                constraintKey,
                function);
        policyEngine.registerFunction(
                ContractNegotiationPolicyContext.class,
                Permission.class,
                ISHARE_PREFIX + constraintKeyLocalName,
                function);
        policyEngine.registerFunction(
                ContractNegotiationPolicyContext.class,
                Permission.class,
                constraintKeyLocalName,
                function);
    }

    private void registerCatalogConstraint(
            String constraintKey,
            String constraintKeyLocalName,
            org.eclipse.edc.policy.engine.spi.AtomicConstraintRuleFunction<Permission, CatalogPolicyContext> function) {

        var catalogScope = CatalogPolicyContext.CATALOG_SCOPE;

        monitor.debug(String.format("Registering constraint '%s' for scope '%s'", constraintKey, catalogScope));

        bindConstraintAllForms(catalogScope, constraintKey, constraintKeyLocalName);
        bindUseAction(catalogScope);

        policyEngine.registerFunction(
                CatalogPolicyContext.class,
                Permission.class,
                constraintKey,
                function);
        policyEngine.registerFunction(
                CatalogPolicyContext.class,
                Permission.class,
                ISHARE_PREFIX + constraintKeyLocalName,
                function);
        policyEngine.registerFunction(
                CatalogPolicyContext.class,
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

    private IshareParticipantRegistryConfig createConfigFromSettings() {
        var config = IshareParticipantRegistryConfig.builder()
                .tokenEndpoint(tokenEndpoint)
                .clientId(clientId)
                .audience(audience)
                .ttlSeconds(tokenTtlSeconds)
                .partiesEndpoint(partiesEndpoint)
                .timeoutSeconds(timeoutSeconds)
                .privateKeyAlias(privateKeyAlias)
                .certificateAlias(certificateAlias)
                .participantId(registryParticipantId)
                .build();

        try {
            var privateKey = vaultUtils.loadPrivateKey(privateKeyAlias);
            var certificateChain = vaultUtils.loadCertificateChain(certificateAlias);
            config.setPrivateKey(privateKey);
            config.setCertificateChain(certificateChain);
            monitor.info("Successfully loaded keys from Vault for iSHARE registry");
        } catch (VaultUtils.VaultKeyLoadingException e) {
            monitor.severe("Failed to load keys from Vault: " + e.getMessage(), e);
            throw new IshareParticipantRegistryConfigurationException(
                    "Cannot initialize iSHARE registry - key loading failed", e);
        }

        return config;
    }
}
