package eu.ishare.edc.authorization.api;

import eu.ishare.edc.authorization.dto.request.CreateDelegationPolicyRequest;
import eu.ishare.edc.authorization.dto.request.DelegationEvidenceRequest;
import eu.ishare.edc.authorization.dto.response.CreateDelegationPolicyResponse;
import eu.ishare.edc.authorization.dto.response.DelegationEvidenceInfo;
import eu.ishare.edc.authorization.spi.IshareAuthorizationService;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.eclipse.edc.spi.monitor.Monitor;
import org.eclipse.edc.web.spi.exception.BadGatewayException;
import org.eclipse.edc.web.spi.exception.InvalidRequestException;

import java.util.Objects;

/**
 * REST API controller for iSHARE Authorization Registry operations.
 * Provides endpoints for retrieving delegation evidence.
 */
@Path("/v1/ishare/delegation")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class IshareAuthorizationRegistryApiController implements IshareAuthorizationRegistryApi {

    private final IshareAuthorizationService authorizationService;
    private final Monitor monitor;
    private final String defaultPartyId;

    /**
     * Constructs the API controller.
     *
     * @param authorizationService the authorization registry service
     * @param monitor the monitoring service
     * @param defaultPartyId the default party ID (used when accessSubject is not provided)
     */
    public IshareAuthorizationRegistryApiController(
            IshareAuthorizationService authorizationService,
            Monitor monitor,
            String defaultPartyId) {
        this.authorizationService = Objects.requireNonNull(authorizationService, "authorizationService");
        this.monitor = Objects.requireNonNull(monitor, "monitor");
        this.defaultPartyId = defaultPartyId;
    }

    @POST
    @Override
    public DelegationEvidenceInfo getDelegationEvidence(DelegationEvidenceRequest request) {
        monitor.debug("Received delegation evidence request");

        if (request.policyIssuer() == null || request.policyIssuer().isBlank()) {
            throw new InvalidRequestException("policyIssuer is required");
        }
        if (request.resourceType() == null || request.resourceType().isBlank()) {
            throw new InvalidRequestException("resourceType is required");
        }
        if (request.resourceIdentifier() == null || request.resourceIdentifier().isBlank()) {
            throw new InvalidRequestException("resourceIdentifier is required");
        }

        var accessSubject = request.accessSubject();
        
        if (accessSubject == null || accessSubject.isBlank()) {
            if (defaultPartyId == null || defaultPartyId.isBlank()) {
                throw new InvalidRequestException("accessSubject is required when no default party ID is configured");
            }
            
            accessSubject = defaultPartyId;
            monitor.debug(String.format("No accessSubject provided, using default party ID: %s", accessSubject));
        }

        monitor.debug(String.format("Querying delegation evidence for policy issuer '%s', access subject '%s', resource '%s:%s'",
                request.policyIssuer(), accessSubject, request.resourceType(), request.resourceIdentifier()));
        
        var delegationResult = authorizationService.getDelegationEvidence(
                request.policyIssuer(),
                accessSubject,
                request.resourceType(),
                request.resourceIdentifier()
        );

        if (delegationResult.failed()) {
            monitor.warning(String.format("Failed to retrieve delegation evidence: %s",
                    delegationResult.getFailureDetail()));
            throw new BadGatewayException("Failed to retrieve delegation evidence from authorization registry: " +
                    delegationResult.getFailureDetail());
        }

        monitor.debug(String.format("Successfully retrieved delegation evidence for access subject: %s", accessSubject));
        return delegationResult.getContent();
    }

    @POST
    @Path("/create")
    @Override
    public CreateDelegationPolicyResponse createDelegationPolicy(CreateDelegationPolicyRequest request) {
        monitor.debug("Received create delegation policy request");

        if (request.policyIssuer() == null || request.policyIssuer().isBlank()) {
            throw new InvalidRequestException("policyIssuer is required");
        }
        if (request.accessSubject() == null || request.accessSubject().isBlank()) {
            throw new InvalidRequestException("accessSubject is required");
        }
        if (request.resourceType() == null || request.resourceType().isBlank()) {
            throw new InvalidRequestException("resourceType is required");
        }
        if (request.resourceIdentifier() == null || request.resourceIdentifier().isBlank()) {
            throw new InvalidRequestException("resourceIdentifier is required");
        }
        if (request.actions() == null || request.actions().isEmpty()) {
            throw new InvalidRequestException("actions list is required and cannot be empty");
        }
        if (request.licences() == null || request.licences().isEmpty()) {
            throw new InvalidRequestException("licences list is required and cannot be empty");
        }

        if (request.notBefore() != null && request.notOnOrAfter() != null) {
            if (request.notBefore() >= request.notOnOrAfter()) {
                throw new InvalidRequestException("notBefore must be less than notOnOrAfter");
            }
        }

        monitor.debug(String.format("Creating delegation policy for issuer '%s', subject '%s', resource '%s:%s'",
                request.policyIssuer(), request.accessSubject(), request.resourceType(), request.resourceIdentifier()));

        var policyResult = authorizationService.createDelegationPolicy(
                request.policyIssuer(),
                request.accessSubject(),
                request.resourceType(),
                request.resourceIdentifier(),
                request.actions(),
                request.notBefore(),
                request.notOnOrAfter(),
                request.maxDelegationDepth(),
                request.licences()
        );

        if (policyResult.failed()) {
            monitor.warning(String.format("Failed to create delegation policy: %s",
                    policyResult.getFailureDetail()));
            throw new BadGatewayException("Failed to create delegation policy in authorization registry: " +
                    policyResult.getFailureDetail());
        }

        monitor.info(String.format("Successfully created delegation policy for access subject: %s", request.accessSubject()));
        return CreateDelegationPolicyResponse.success(policyResult.getContent());
    }
}
