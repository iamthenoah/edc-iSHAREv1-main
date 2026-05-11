# Using iSHARE Policies in EDC

This guide explains how to create policies that enforce iSHARE requirements when making data offers in Eclipse Dataspace Connector (EDC).

## Overview

iSHARE policies are evaluated at different stages:

1. **Contract Negotiation Policies** - Check participant membership, agreements, roles, and credentials before a contract is finalized
2. **Transfer Process Policies** - Verify authorization and delegation rights when data transfer begins

> **Note**: Credential policies (e.g., `IshareFrameworkComplianceCredential`) are only evaluated during contract negotiation, not in access/catalog policies.

## Contract Negotiation Policies

These policies are checked when a consumer requests to negotiate a contract. They verify that the participant has the required membership, agreements, or roles.

### Available Constraints

- **`ishare:hasDataspaceMembership`** - Requires active membership in a specific dataspace
- **`ishare:hasDataspaceAgreement`** - Requires acceptance of a dataspace agreement
- **`ishare:hasRole`** - Requires a specific role (e.g., ServiceProvider, ServiceConsumer)
- **`IshareFrameworkComplianceCredential`** - Requires a valid iSHARE Framework Compliance Credential

### Example: Require Dataspace Membership

```json
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "membership-policy-001",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": {
      "odrl:action": {
        "@id": "odrl:use"
      },
      "odrl:constraint": {
        "odrl:leftOperand": "ishare:hasDataspaceMembership",
        "odrl:operator": {
          "@id": "odrl:eq"
        },
        "odrl:rightOperand": {
          "@value": "DSP.EU.iSHAREEDCDEV",
          "@type": "ishare:DataspaceId"
        }
      }
    }
  }
}
```

### Example: Require Multiple Conditions

You can combine multiple constraints to require membership, agreement, and role:

```json
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "combined-membership-policy",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": {
      "odrl:action": {
        "@id": "odrl:use"
      },
      "odrl:constraint": [
        {
          "odrl:leftOperand": "ishare:hasDataspaceMembership",
          "odrl:operator": {
            "@id": "odrl:eq"
          },
          "odrl:rightOperand": {
            "@value": "DSP.EU.iSHAREEDCDEV",
            "@type": "ishare:DataspaceId"
          }
        },
        {
          "odrl:leftOperand": "ishare:hasDataspaceAgreement",
          "odrl:operator": {
            "@id": "odrl:eq"
          },
          "odrl:rightOperand": {
            "@value": "DSP.EU.iSHAREEDCDEV:TermsOfUse",
            "@type": "ishare:DataspaceAgreementId"
          }
        },
        {
          "odrl:leftOperand": "ishare:hasRole",
          "odrl:operator": {
            "@id": "odrl:eq"
          },
          "odrl:rightOperand": {
            "@value": "ServiceConsumer",
            "@type": "ishare:RoleId"
          }
        }
      ]
    }
  }
}
```

## Credential Policies

Credential policies verify that a participant holds specific Verifiable Credentials before allowing contract negotiation. The `IshareFrameworkComplianceCredential` is issued by a trusted issuer after verifying the participant's status in the iSHARE Participant Registry.

> **Important**: Credential policies are only supported in **contract policies**, not in access/catalog policies. This is by design due to credential scope limitations.

### Example: Require Compliance Credential Only

This policy requires only the compliance credential, without membership or role requirements:

```json
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/"
  },
  "@id": "contract-compliance-only",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": {
      "odrl:action": {
        "@id": "odrl:use"
      },
      "odrl:constraint": {
        "odrl:leftOperand": "IshareFrameworkComplianceCredential",
        "odrl:operator": {
          "@id": "odrl:eq"
        },
        "odrl:rightOperand": "active"
      }
    }
  }
}
```

### Example: Full Compliance Check (Membership + Credential + Role)

This policy combines membership, compliance credential, and role requirements:

```json
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "contract-compliance-full",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": {
      "odrl:action": {
        "@id": "odrl:use"
      },
      "odrl:constraint": [
        {
          "odrl:leftOperand": "ishare:hasDataspaceMembership",
          "odrl:operator": {
            "@id": "odrl:eq"
          },
          "odrl:rightOperand": {
            "@value": "DSP.EU.iSHAREEDCDEV",
            "@type": "ishare:DataspaceId"
          }
        },
        {
          "odrl:leftOperand": "IshareFrameworkComplianceCredential",
          "odrl:operator": {
            "@id": "odrl:eq"
          },
          "odrl:rightOperand": "active"
        },
        {
          "odrl:leftOperand": "ishare:hasRole",
          "odrl:operator": {
            "@id": "odrl:eq"
          },
          "odrl:rightOperand": {
            "@value": "ServiceConsumer",
            "@type": "ishare:RoleId"
          }
        }
      ]
    }
  }
}
```

### Using Credential Policies in Contract Definitions

Credential policies must be assigned to `contractPolicyId`. Use a public access policy to make assets visible in the catalog:

```json
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/"
  },
  "@id": "cd-compliance-only",
  "accessPolicyId": "access-public-open",
  "contractPolicyId": "contract-compliance-only",
  "assetsSelector": [
    {
      "operandLeft": "https://w3id.org/edc/v0.0.1/ns/offerType",
      "operator": "=",
      "operandRight": "compliance"
    }
  ]
}
```

### Obtaining the Compliance Credential

Participants can request the `IshareFrameworkComplianceCredential` through:

1. **Management Console**: Navigate to Credentials section and request the credential
2. **API**: Use the credentials API to request issuance from the trusted issuer

The issuer verifies the participant's status in the iSHARE Participant Registry before issuing the credential.

### Demo Assets

Demo assets with compliance credential requirements are seeded automatically on startup. See `resources/scripts/init/33-seed-compliance-demo-assets.sh` for examples.

**Test Scenarios:**
1. Without credentials: All compliance assets visible in catalog
2. Without credential: Contract negotiation fails
3. Request `IshareFrameworkComplianceCredential` via console
4. With credential: Contract negotiation succeeds for "credential-only" assets
5. With credential + membership + role: Contract negotiation succeeds for "credential-full" assets

## Transfer Process Policies

These policies are checked when a data transfer is initiated. They verify that the consumer has proper authorization and delegation rights for the specific resource.

### Available Constraints

- **`ishare:hasDelegationWithLicence`** - Requires a specific licence in the delegation evidence
- **`ishare:hasDelegationFromRegistry`** - Requires delegation evidence from a specific authorization registry

### Example: Require Specific Licence

```json
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "licence-authorization-policy",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": {
      "odrl:action": {
        "@id": "odrl:use"
      },
      "odrl:constraint": {
        "odrl:leftOperand": "ishare:hasDelegationWithLicence",
        "odrl:operator": {
          "@id": "odrl:eq"
        },
        "odrl:rightOperand": {
          "@value": "https://licenses.ishare.eu/general/internal-use/1.0",
          "@type": "ishare:LicenceId"
        }
      }
    }
  }
}
```

### Example: Require Registry and Licence

```json
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "combined-authorization-policy",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": {
      "odrl:action": {
        "@id": "odrl:use"
      },
      "odrl:constraint": [
        {
          "odrl:leftOperand": "ishare:hasDelegationWithLicence",
          "odrl:operator": {
            "@id": "odrl:eq"
          },
          "odrl:rightOperand": {
            "@value": "https://licenses.ishare.eu/general/internal-use/1.0",
            "@type": "ishare:LicenceId"
          }
        },
        {
          "odrl:leftOperand": "ishare:hasDelegationFromRegistry",
          "odrl:operator": {
            "@id": "odrl:eq"
          },
          "odrl:rightOperand": {
            "@value": "EU.EORI.NL000000004",
            "@type": "ishare:RegistryId"
          }
        }
      ]
    }
  }
}
```

## Using Policies in Contract Definitions

When creating a contract definition, you assign policies to control access:

- **`accessPolicyId`** - Used for catalog requests (typically a simple public policy)
- **`contractPolicyId`** - Used during contract negotiation (use membership/role policies here)

### Example Contract Definition

```json
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/"
  },
  "@id": "my-contract-definition",
  "accessPolicyId": "public-catalog-access-policy",
  "contractPolicyId": "membership-policy-001",
  "assetsSelector": []
}
```

## Common Values

### Dataspace IDs
- `DSP.EU.iSHAREEDCDEV` - iSHARE EDC Development dataspace
- `DSP.EU.NL.DutchMobility` - Dutch Mobility dataspace

### Agreement IDs
- `DSP.EU.iSHAREEDCDEV:TermsOfUse` - Terms of Use agreement
- `DSP.EU.iSHAREEDCDEV:AccessionAgreement` - Accession Agreement

### Roles
- `ServiceProvider` - Provider role
- `ServiceConsumer` - Consumer role

### Licence IDs
- `https://licenses.ishare.eu/general/internal-use/1.0` - Internal use licence

### Registry IDs
- `EU.EORI.NL000000004` - Example authorization registry identifier

## Important Notes

1. **Policy Evaluation Timing**: Membership and credential policies are checked during contract negotiation. Authorization policies are checked when the transfer starts.

2. **Credential Policies Are Contract-Only**: The `IshareFrameworkComplianceCredential` constraint can only be used in contract policies, not in access/catalog policies. This is by design.

3. **Typed Operands**: Always use the typed format with `@value` and `@type` for clarity, even though EDC currently extracts only the `@value`.

4. **Context Required**: Always include the `@context` with all three namespaces (`@vocab`, `odrl`, and `ishare`) in your policy definitions.

5. **Operator**: Currently only the `odrl:eq` (equals) operator is supported for all iSHARE constraints.

6. **Multiple Constraints**: When using multiple constraints in an array, all must be satisfied (AND logic).

7. **Credential Issuance**: The `IshareFrameworkComplianceCredential` is issued by a trusted issuer after verifying the participant's active status in the iSHARE Participant Registry.
