# iSHARE API Documentation

REST API endpoints for querying iSHARE participant information and delegation evidence. Both APIs are exposed through a shared custom EDC web context.

## API Context Configuration

Both APIs run in the shared `"ishare"` web context:

- **Port:** `8100`
- **Path:** `/api/ishare`
- **Base URL:** `http://localhost:8100/api/ishare` or `https://pa0.test/api/ishare`
- **Authentication:** Token-based authentication using `x-api-key` header

### Configuration Properties

```properties
# Port and path for iSHARE API context
web.http.ishare.port=8100
web.http.ishare.path=/api/ishare

# Authentication
web.http.ishare.auth.type=tokenbased
web.http.ishare.auth.key=password

# Participant Registry
ishare.registry.participant.id=did:web:pa0.test
ishare.registry.client.id=EU.EORI.ATNEXYOTESTPA0

# Authorization Registry
ishare.authorization.client.id=EU.EORI.ATNEXYOTESTPA0
```

---

## Participant Registry API

Retrieves participant information from the iSHARE Participant Registry.

### Endpoint

```
GET /v1/ishare/participants?participantId={id}
```

### Parameters

- `participantId` (optional): The participant ID to query. Defaults to the requesting participant's own ID if not provided.

### Example Request

```bash
# Query specific participant
curl -X GET "https://pa0.test/api/ishare/v1/ishare/participants?participantId=did:web:pa1.test" \
  -H "x-api-key: password"

# Query own participant info
curl -X GET "https://pa0.test/api/ishare/v1/ishare/participants" \
  -H "x-api-key: password"
```

### Example Response

```json
{
  "partyId": "EU.EORI.ATNEXYOTESTPA0",
  "participantId": "did:web:pa0.test",
  "name": "AlpineCare Medical Center",
  "status": "Active",
  "capabilities": [],
  "roles": [
    {
      "role": "ServiceProvider",
      "start_date": "2025-09-05T00:00:00.000Z",
      "end_date": "2026-09-05T00:00:00.000Z",
      "loa": "",
      "complaiancy_verified": "yes",
      "legal_adherence": "yes"
    }
  ],
  "agreements": [
    {
      "type": "AccessionAgreement",
      "title": "Data Space Agreement",
      "status": "Accepted",
      "sign_date": "2025-11-09T00:00:00.000Z",
      "expiry_date": "2026-11-10T00:00:00.000Z",
      "hash_file": "827f38ec9e9bff6be29b9b744966ee8c",
      "framework": "iSHARE",
      "dataspace_id": "DSP.EU.iSHAREEDCDEV",
      "dataspace_title": "iSHARE EDC Dev",
      "complaiancy_verified": "yes"
    },
    {
      "type": "TermsOfUse",
      "title": "General Terms of Use",
      "status": "Accepted",
      "sign_date": "2025-11-09T00:00:00.000Z",
      "expiry_date": "2026-11-10T00:00:00.000Z",
      "hash_file": "16c397dd2104b3504c317301492924c9",
      "framework": "iSHARE",
      "dataspace_id": "DSP.EU.iSHAREEDCDEV",
      "dataspace_title": "iSHARE EDC Dev",
      "complaiancy_verified": "yes"
    }
  ],
  "additionalInfo": {}
}
```

### Response Codes

- `200`: Success
- `400`: Missing participant ID when no default configured
- `401`: Unauthorized (missing or invalid API key)
- `404`: Participant not found
- `502`: Registry service error

---

## Authorization Registry API

The Authorization Registry API provides two endpoints for managing delegation evidence in the iSHARE Authorization Registry:
1. Retrieve existing delegation evidence
2. Create new delegation policies

### Get Delegation Evidence

Retrieves delegation evidence from the iSHARE Authorization Registry.

#### Endpoint

```
POST /v1/ishare/delegation
```

#### Request Body

```json
{
  "policyIssuer": "EU.EORI.ATNEXYOTESTPA2",
  "accessSubject": "EU.EORI.ATNEXYOTESTPA1",
  "resourceType": "fhir:DiagnosticReport",
  "resourceIdentifier": "RAD-2025-0042"
}
```

#### Parameters

- `policyIssuer` (required): The policy issuer's iSHARE party ID (EORI)
- `accessSubject` (optional): The access subject's party ID. Defaults to the requesting participant's party ID if not provided.
- `resourceType` (required): The type of resource being accessed
- `resourceIdentifier` (required): The identifier of the resource

#### Example Request

```bash
curl -k -X POST "https://pa0.test/api/ishare/v1/ishare/delegation" \
  -H "Content-Type: application/json" \
  -H "x-api-key: password" \
  -d '{
    "policyIssuer": "EU.EORI.ATNEXYOTESTPA2",
    "accessSubject": "EU.EORI.ATNEXYOTESTPA1",
    "resourceType": "fhir:DiagnosticReport",
    "resourceIdentifier": "RAD-2025-0042"
  }' | jq .

# Request with default access subject
curl -X POST "https://pa0.test/api/ishare/v1/ishare/delegation" \
  -H "Content-Type: application/json" \
  -H "x-api-key: password" \
  -d '{
    "policyIssuer": "EU.EORI.ATNEXYOTESTPA2",
    "resourceType": "fhir:DiagnosticReport",
    "resourceIdentifier": "RAD-2025-0042"
  }'
```

#### Example Response

```json
{
  "issuer": "EU.EORI.NL000000004",
  "subject": "EU.EORI.ATNEXYOTESTPA1",
  "jwtId": "19eb3a91cdde44f9beb143c8b5f9758f",
  "issuedAt": 1762714106,
  "expiresAt": 1762714136,
  "audience": "EU.EORI.ATNEXYOTESTPA1",
  "delegationEvidence": {
    "notBefore": 1757925883,
    "notOnOrAfter": 1767925883,
    "policyIssuer": "EU.EORI.ATNEXYOTESTPA2",
    "target": {
      "accessSubject": "EU.EORI.ATNEXYOTESTPA1"
    },
    "policySets": [
      {
        "maxDelegationDepth": 0,
        "target": {
          "environment": {
            "licenses": [
              "https://licenses.ishare.eu/general/internal-use/1.0"
            ]
          }
        },
        "policies": [
          {
            "target": {
              "resource": {
                "type": "fhir:DiagnosticReport",
                "identifiers": [
                  "RAD-2025-0042"
                ],
                "attributes": [
                  "*"
                ]
              },
              "actions": [
                "odrl:use"
              ]
            },
            "rules": [
              {
                "effect": "Permit",
                "permit": true,
                "deny": false
              }
            ]
          }
        ]
      }
    ],
    "timeValid": true
  }
}
```

#### Response Codes

- `200`: Success
- `400`: Missing required parameters
- `401`: Unauthorized (missing or invalid API key)
- `404`: Access subject not found
- `502`: Authorization registry error
- `500`: Internal server error

---

### Create Delegation Policy

Creates a new delegation policy in the iSHARE Authorization Registry, granting the specified access subject permission to access a resource.

#### Endpoint

```
POST /v1/ishare/delegation/create
```

#### Request Body

```json
{
  "policyIssuer": "EU.EORI.ATNEXYOTESTPA0",
  "accessSubject": "EU.EORI.ATNEXYOTESTPA1",
  "resourceType": "fhir:Observation",
  "resourceIdentifier": "GEN-2025-0001",
  "actions": ["odrl:use"],
  "notBefore": 1757925883,
  "notOnOrAfter": 1789461883,
  "maxDelegationDepth": 1,
  "licences": ["ISHARE.0001"]
}
```

#### Parameters

- `policyIssuer` (required): The policy issuer's iSHARE party ID (EORI identifier) - the party creating the delegation
- `accessSubject` (required): The access subject's iSHARE party ID (EORI identifier) - the party being granted access
- `resourceType` (required): The type of resource being accessed (e.g., "fhir:Observation")
- `resourceIdentifier` (required): The identifier of the resource being accessed
- `actions` (required): List of actions to permit (e.g., ["odrl:use", "odrl:read"])
- `notBefore` (optional): Unix timestamp (seconds) for when the delegation becomes valid (defaults to current time)
- `notOnOrAfter` (optional): Unix timestamp (seconds) for when the delegation expires (defaults to 1 year from now)
- `maxDelegationDepth` (optional): Maximum delegation chain depth (defaults to 1)
- `licences` (optional): List of license identifiers that apply to this delegation (defaults to ["ISHARE.0001"])

#### Example Request

```bash
curl -X POST "https://pa0.test/api/ishare/v1/ishare/delegation/create" \
  -H "Content-Type: application/json" \
  -H "x-api-key: password" \
  -d '{
    "policyIssuer": "EU.EORI.ATNEXYOTESTPA0",
    "accessSubject": "EU.EORI.ATNEXYOTESTPA1",
    "resourceType": "fhir:Observation",
    "resourceIdentifier": "GEN-2025-0001",
    "actions": ["odrl:use"]
  }'

# With optional parameters
curl -X POST "https://pa0.test/api/ishare/v1/ishare/delegation/create" \
  -H "Content-Type: application/json" \
  -H "x-api-key: password" \
  -d '{
    "policyIssuer": "EU.EORI.ATNEXYOTESTPA0",
    "accessSubject": "EU.EORI.ATNEXYOTESTPA1",
    "resourceType": "fhir:Observation",
    "resourceIdentifier": "GEN-2025-0001",
    "actions": ["odrl:use"],
    "notBefore": 1757925883,
    "notOnOrAfter": 1789461883,
    "maxDelegationDepth": 1,
    "licences": ["ISHARE.0001"]
  }'
```

#### Example Response

```json
{
  "policyToken": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsIng1YyI6WyJNSUlGNHpDQ0E4dWdBd0lCQWdJVU...",
  "status": "success",
  "message": "Policy created successfully"
}
```

#### Response Codes

- `200`: Success - delegation policy created
- `400`: Missing required parameters or invalid time constraints
- `401`: Unauthorized (missing or invalid API key)
- `403`: Not authorized to create delegation policy
- `409`: Delegation policy already exists
- `502`: Authorization registry error
- `500`: Internal server error

---

## Common Use Cases

### 1. Verify Participant Membership

Check if a participant is active in the dataspace:

```bash
curl -X GET "https://pa0.test/api/ishare/v1/ishare/participants?participantId=did:web:pa1.test" \
  -H "x-api-key: password"
```

Check the `status` field in the response.

### 2. Check Delegation Rights

Verify if a participant has delegation rights for a specific resource:

```bash
curl -X POST "https://pa0.test/api/ishare/v1/ishare/delegation" \
  -H "Content-Type: application/json" \
  -H "x-api-key: password" \
  -d '{
    "policyIssuer": "EU.EORI.ATNEXYOTESTPA2",
    "accessSubject": "EU.EORI.ATNEXYOTESTPA1",
    "resourceType": "fhir:DiagnosticReport",
    "resourceIdentifier": "RAD-2025-0042"
  }'
```

Check the `delegationEvidence.policySets[].policies[].rules[].effect` field for `"Permit"`.

### 3. Create Delegation Policy

Grant a participant access to a specific resource by creating a delegation policy:

```bash
curl -X POST "https://pa0.test/api/ishare/v1/ishare/delegation/create" \
  -H "Content-Type: application/json" \
  -H "x-api-key: password" \
  -d '{
    "policyIssuer": "EU.EORI.ATNEXYOTESTPA0",
    "accessSubject": "EU.EORI.ATNEXYOTESTPA1",
    "resourceType": "fhir:Observation",
    "resourceIdentifier": "GEN-2025-0001",
    "actions": ["odrl:use"]
  }'
```

The response will contain a `policyToken` (JWT) that represents the created delegation policy.

### 4. Policy Evaluation During Transfer

The authorization constraints are automatically evaluated during the transfer process:

```json
{
  "odrl:constraint": [
    {
      "odrl:leftOperand": "ishare:hasDelegationWithLicence",
      "odrl:operator": { "@id": "odrl:eq" },
      "odrl:rightOperand": {
        "@value": "https://licenses.ishare.eu/general/internal-use/1.0",
        "@type": "ishare:LicenceId"
      }
    },
    {
      "odrl:leftOperand": "ishare:hasDelegationFromRegistry",
      "odrl:operator": { "@id": "odrl:eq" },
      "odrl:rightOperand": {
        "@value": "EU.EORI.NL000000004",
        "@type": "ishare:RegistryId"
      }
    }
  ]
}
```

---

## Network Configuration

### Caddy Routing

Both APIs share the same routing configuration:

```caddyfile
# iSHARE APIs (participant registry + authorization registry)
handle /api/ishare/* {
    reverse_proxy pa0:8100
}
```

### Docker Compose

```yaml
services:
  pa0:
    ports:
      - "8100:8100"  # iSHARE APIs
```

---

## Architecture

### Request Flow

```
HTTP Request → Caddy (port 443)
    ↓
Jersey (port 8100, context "ishare")
    ↓
API Controller (Participant or Authorization)
    ↓
Service Implementation
    ↓
iSHARE Registry/Authorization API (external)
```

### Components

1. **API Interfaces** - OpenAPI/Swagger annotations
2. **API Controllers** - JAX-RS REST controllers
3. **Extensions** - Register web context and controllers
4. **Services** - Business logic and iSHARE API communication

---

## Dependencies

- `org.eclipse.edc:web-spi` - Web service SPI
- `jakarta.ws.rs:jakarta.ws.rs-api` - JAX-RS annotations
- `io.swagger.core.v3:swagger-annotations-jakarta` - OpenAPI/Swagger


{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "agreement-contract-policy-1762714288920",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": {
      "odrl:action": {
        "@id": "odrl:use"
      },
      "odrl:constraint": {
        "odrl:leftOperand": "ishare:hasDataspaceAgreement",
        "odrl:operator": {
          "@id": "odrl:eq"
        },
        "odrl:rightOperand": {
          "@value": "DSP.EU.iSHAREEDCDEV:TermsOfUse",
          "@type": "ishare:DataspaceAgreementId"
        }
      }
    }
  }
}

{
  "@context": [
    "https://w3id.org/edc/connector/management/v0.0.1"
  ],
  "@type": "ContractRequest",
  "counterPartyAddress": "https://pa0.test/api/dsp",
  "counterPartyId": "did:web:pa0.test",
  "protocol": "dataspace-protocol-http",
  "policy": {
    "@type": "Offer",
    "@id": "Y29tYmluZWQtY29udHJhY3QtMTc2MjcxNDI0NjU3Mw==:YWdyZWVtZW50LXRlc3QtYXNzZXQtMTc2MjcxNDI4ODkyMA==:M2JkM2NhMmYtNmE2ZS00ODgyLTlkNDEtZTIxMmY4NDRhZmUy",
    "assigner": "did:web:pa0.test",
    "permission": [
      {
        "action": "use",
        "constraint": {
          "leftOperand": "ishare:hasDataspaceAgreement",
          "operator": "eq",
          "rightOperand": {
            "@value": "DSP.EU.iSHAREEDCDEV:TermsOfUse",
            "@type": "ishare:DataspaceAgreementId"
          }
        }
      }
    ],
    "prohibition": [],
    "obligation": [],
    "target": "agreement-test-asset-1762714288920"
  },
  "callbackAddresses": []
}