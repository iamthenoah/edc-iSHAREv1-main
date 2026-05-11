package eu.ishare.edc.authorization.policy;

import eu.ishare.edc.authorization.policy.util.ParticipantAgentValidator;
import eu.ishare.edc.authorization.spi.IshareAuthorizationService;
import eu.ishare.edc.registry.spi.IshareParticipantRegistryService;
import org.eclipse.edc.connector.controlplane.asset.spi.index.AssetIndex;
import org.eclipse.edc.connector.controlplane.contract.spi.policy.TransferProcessPolicyContext;
import org.eclipse.edc.policy.engine.spi.AtomicConstraintRuleFunction;
import org.eclipse.edc.policy.model.Operator;
import org.eclipse.edc.policy.model.Permission;
import org.eclipse.edc.spi.monitor.Monitor;

import java.util.Objects;

/**
 * Policy function that validates delegation evidence is from required registry.
 * Evaluates the {@code ishare:hasDelegationFromRegistry} constraint by verifying
 * that the delegation evidence was issued by the specified authorization registry.
 */
public class RegistryCheckFunction
        implements AtomicConstraintRuleFunction<Permission, TransferProcessPolicyContext> {

    public static final String CONSTRAINT_KEY = "https://w3id.org/iSHAREScheme/v2.0.1/policy#hasDelegationFromRegistry";
    
    // Asset property keys for delegation request parameters (full IRIs as stored in EDC)
    private static final String PROPERTY_ENTITLED_PARTY = "https://w3id.org/iSHAREScheme/v2.0.1/policy#entitledParty";
    private static final String PROPERTY_RESOURCE_TYPE = "https://w3id.org/iSHAREScheme/v2.0.1/policy#resourceType";
    private static final String PROPERTY_RESOURCE_IDENTIFIER = "https://w3id.org/iSHAREScheme/v2.0.1/policy#resourceIdentifier";

    private final IshareAuthorizationService authorizationService;
    private final ParticipantAgentValidator agentValidator;
    private final AssetIndex assetIndex;
    private final IshareParticipantRegistryService participantRegistryService;
    private final Monitor monitor;

    public RegistryCheckFunction(
            IshareAuthorizationService authorizationService,
            ParticipantAgentValidator agentValidator,
            AssetIndex assetIndex,
            IshareParticipantRegistryService participantRegistryService,
            Monitor monitor) {
        this.authorizationService = Objects.requireNonNull(authorizationService, "authorizationService");
        this.agentValidator = Objects.requireNonNull(agentValidator, "agentValidator");
        this.assetIndex = Objects.requireNonNull(assetIndex, "assetIndex");
        this.participantRegistryService = Objects.requireNonNull(participantRegistryService, "participantRegistryService");
        this.monitor = Objects.requireNonNull(monitor, "monitor");
    }

    @Override
    public boolean evaluate(
            Operator operator,
            Object rightValue,
            Permission permission,
            TransferProcessPolicyContext context) {

        monitor.debug("Evaluating ishare:hasDelegationFromRegistry constraint");

        if (operator != Operator.EQ) {
            var message = String.format("Unsupported operator '%s' for hasDelegationFromRegistry constraint (only 'eq' supported)", operator);
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var registryId = String.valueOf(rightValue);
        if (registryId == null || registryId.isBlank()) {
            var message = "Registry ID cannot be blank";
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        monitor.debug(String.format("Required authorization registry ID: %s", registryId));

        var validationResult = agentValidator.validateAndExtract(context);
        if (validationResult.failed()) {
            context.reportProblem(validationResult.getFailureDetail());
            monitor.warning(validationResult.getFailureDetail());
            return false;
        }

        var agentContext = validationResult.getContent();
        var accessSubjectId = agentContext.agentId();

        // Resolve participant ID (DID) to iSHARE party ID (EORI) via registry
        monitor.debug(String.format("Resolving participant ID '%s' to party ID via registry", accessSubjectId));
        var participantResult = participantRegistryService.getParticipantInfo(accessSubjectId);
        
        if (participantResult.failed()) {
            var message = String.format("Failed to resolve participant ID '%s' to party ID: %s", 
                    accessSubjectId, participantResult.getFailureDetail());
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var accessSubject = participantResult.getContent().partyId();
        monitor.debug(String.format("Resolved participant ID '%s' to party ID '%s'", accessSubjectId, accessSubject));

        // Retrieve asset to get delegation request parameters
        var assetId = context.contractAgreement().getAssetId();
        var asset = assetIndex.findById(assetId);
        
        if (asset == null) {
            var message = String.format("Asset not found: %s", assetId);
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var policyIssuer = asset.getProperty(PROPERTY_ENTITLED_PARTY);
        if (policyIssuer == null || policyIssuer.toString().isBlank()) {
            var message = String.format("Asset '%s' missing required property '%s'", assetId, PROPERTY_ENTITLED_PARTY);
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var resourceType = asset.getProperty(PROPERTY_RESOURCE_TYPE);
        if (resourceType == null || resourceType.toString().isBlank()) {
            var message = String.format("Asset '%s' missing required property '%s'", assetId, PROPERTY_RESOURCE_TYPE);
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var resourceIdentifier = asset.getProperty(PROPERTY_RESOURCE_IDENTIFIER);
        if (resourceIdentifier == null || resourceIdentifier.toString().isBlank()) {
            var message = String.format("Asset '%s' missing required property '%s'", assetId, PROPERTY_RESOURCE_IDENTIFIER);
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        monitor.debug(String.format(
                "Retrieved delegation parameters from asset '%s': policyIssuer=%s, resourceType=%s, resourceIdentifier=%s",
                assetId, policyIssuer, resourceType, resourceIdentifier));

        var verificationResult = authorizationService.verifyDelegationEvidenceRegistry(
                policyIssuer.toString(), accessSubject, resourceType.toString(), resourceIdentifier.toString(), registryId);
        if (verificationResult.failed()) {
            var message = String.format(
                    "Delegation evidence registry verification failed for participant '%s': %s",
                    accessSubjectId, verificationResult.getFailureDetail());
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        var verification = verificationResult.getContent();

        if (!verification.isValid()) {
            var message = String.format(
                    "Participant '%s' delegation evidence not from required registry '%s' (reason: %s)",
                    accessSubjectId, registryId, verification.message());
            context.reportProblem(message);
            monitor.warning(message);
            return false;
        }

        monitor.info(String.format(
                "Delegation evidence registry verified for participant '%s' with registry '%s'",
                accessSubjectId, registryId));
        return true;
    }
}
