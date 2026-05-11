#!/usr/bin/env bash
# Seed the Compliance Credential (CC) offers for PA0
# - Assets requiring IshareFrameworkComplianceCredential for CONTRACT (not access)
# - Compliance credential checks are ONLY in contract policies
# 
# NOTE: Access policies do NOT check compliance credentials (not supported)
# Policies added:
#   - contract-compliance-only (requires ONLY compliance credential)
#   - contract-compliance-full (requires membership + compliance + role)

set -euo pipefail

MGMT_API_KEY="${MGMT_API_KEY:-password}"
PA0_BASE_URL="${PA0_BASE_URL:-https://pa0.test}/api/management"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎫 SEED: Compliance Credential Protected Offers (PA0)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
post_json () {
  local url="$1"
  local body="$2"
  curl -k -s -o /dev/null -w "%{http_code}" \
    -H "x-api-key: $MGMT_API_KEY" \
    -H "content-type: application/json" \
    "$url" -d "$body"
}

require_2xx () {
  local code="$1"
  local what="$2"
  if [[ "$code" != "200" && "$code" != "204" ]]; then
    echo "   ❌ $what (HTTP $code)"; exit 1
  else
    echo "   ✅ $what"
  fi
}

create_policy () {
  local id="$1"; shift
  local body="$1"; shift
  local code
  code=$(post_json "$PA0_BASE_URL/v3/policydefinitions" "$body")
  require_2xx "$code" "Policy: $id"
}

create_compliance_asset () {
  # usage: id name desc fhir_type fhir_id contract_type
  local id="$1" name="$2" desc="$3" fhir_type="$4" fhir_id="$5" contract_type="$6"
  local code
  code=$(post_json "$PA0_BASE_URL/v3/assets" "$(cat <<JSON
{
  "@context": { "@vocab": "https://w3id.org/edc/v0.0.1/ns/" },
  "@id": "$id",
  "properties": {
    "name": "$name",
    "description": "$desc",
    "dataspaceId": "DSP.EU.iSHAREEDCDEV",
    "offerType": "compliance",
    "complianceContractType": "$contract_type",
    "requiredCredential": "IshareFrameworkComplianceCredential",
    "domain": "health",
    "fhirResourceType": "$fhir_type",
    "fhirResourceId": "$fhir_id",
    "dataSensitivity": "high"
  },
  "dataAddress": {
    "type": "HttpData",
    "name": "$name",
    "baseUrl": "https://httpbin.org/json"
  }
}
JSON
)")
  require_2xx "$code" "Asset: $id"
}

create_contract_definition () {
  local id="$1" access_policy="$2" contract_policy="$3" key="$4" val="$5"
  local code
  code=$(post_json "$PA0_BASE_URL/v3/contractdefinitions" "$(cat <<JSON
{
  "@context": { "@vocab": "https://w3id.org/edc/v0.0.1/ns/" },
  "@id": "$id",
  "accessPolicyId": "$access_policy",
  "contractPolicyId": "$contract_policy",
  "assetsSelector": [
    { "operandLeft": "https://w3id.org/edc/v0.0.1/ns/offerType", "operator": "=", "operandRight": "compliance" },
    { "operandLeft": "$key", "operator": "=", "operandRight": "$val" }
  ]
}
JSON
)")
  require_2xx "$code" "ContractDefinition: $id"
}

# -----------------------------------------------------------------------------
# 1) Policies (CONTRACT policies only - no compliance in access policies)
# -----------------------------------------------------------------------------
echo "📋 Creating Compliance Credential contract policies..."

# Contract Policy: Compliance credential ONLY (no membership, no role)
# This allows contracting with just the compliance credential
create_policy "contract-compliance-only" "$(cat <<'JSON'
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
      "odrl:action": { "@id": "odrl:use" },
      "odrl:constraint": {
        "odrl:leftOperand": "IshareFrameworkComplianceCredential",
        "odrl:operator": { "@id": "odrl:eq" },
        "odrl:rightOperand": "active"
      }
    }
  }
}
JSON
)"

# Contract Policy: Full compliance check (membership + compliance credential + role)
create_policy "contract-compliance-full" "$(cat <<'JSON'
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
      "odrl:action": { "@id": "odrl:use" },
      "odrl:constraint": [
        {
          "odrl:leftOperand": "ishare:hasDataspaceMembership",
          "odrl:operator": { "@id": "odrl:eq" },
          "odrl:rightOperand": {
            "@value": "DSP.EU.iSHAREEDCDEV",
            "@type": "ishare:DataspaceId"
          }
        },
        {
          "odrl:leftOperand": "IshareFrameworkComplianceCredential",
          "odrl:operator": { "@id": "odrl:eq" },
          "odrl:rightOperand": "active"
        },
        {
          "odrl:leftOperand": "ishare:hasRole",
          "odrl:operator": { "@id": "odrl:eq" },
          "odrl:rightOperand": {
            "@value": "ServiceConsumer",
            "@type": "ishare:RoleId"
          }
        }
      ]
    }
  }
}
JSON
)"

echo

# -----------------------------------------------------------------------------
# 2) Compliance Credential Protected Assets
# -----------------------------------------------------------------------------
echo "📦 Creating Compliance Credential protected assets..."

# All assets are PUBLICLY VISIBLE (use access-public-open from 30-seed-demo-assets.sh)
# Compliance credential is checked ONLY during contract negotiation

# (A) COMPLIANCE-ONLY: Requires ONLY compliance credential (no membership, no role)
# These are the demo assets for the credential-only scenario
create_compliance_asset "fhir-cc-compliance-only-demo" \
  "Compliance Credential Only Demo Asset" \
  "Demo asset that requires ONLY the iSHARE Framework Compliance Credential for contract negotiation. No dataspace membership or role required. Publicly visible in catalog." \
  "fhir:DocumentReference" "DOC-COMPLIANCE-ONLY-2025-0001" \
  "credential-only"

create_compliance_asset "fhir-cc-premium-analytics" \
  "Premium Health Analytics API" \
  "Advanced analytics and AI-powered insights for patient health data. Requires iSHARE Framework Compliance Credential for contract negotiation." \
  "fhir:Bundle" "BND-ANALYTICS-2025-0001" \
  "credential-only"

create_compliance_asset "fhir-cc-certified-providers" \
  "Certified Healthcare Provider Directory" \
  "Verified and certified practitioner information with compliance attestation. Requires compliance credential to contract." \
  "fhir:PractitionerRole" "PR-CERTIFIED-2025-0042" \
  "credential-only"

# (B) COMPLIANCE-FULL: Requires membership + compliance credential + role
# More restrictive assets requiring full credentials
create_compliance_asset "fhir-cc-research-cohorts" \
  "Clinical Research Cohort Data" \
  "De-identified patient cohort data for clinical research. Contract negotiation requires membership, compliance credential, and ServiceConsumer role." \
  "fhir:ResearchStudy" "RS-COHORT-2025-0007" \
  "credential-full"

create_compliance_asset "fhir-cc-genomic-variants" \
  "Genomic Variant Analysis Results" \
  "Curated genomic variant data for precision medicine. Requires full compliance verification for contract." \
  "fhir:MolecularSequence" "MS-GENOMIC-2025-0003" \
  "credential-full"

create_compliance_asset "fhir-cc-clinical-trials" \
  "Active Clinical Trial Enrollment API" \
  "Real-time clinical trial matching and enrollment endpoints. Requires membership, compliance credential, and role for patient data protection." \
  "fhir:ResearchSubject" "RSUB-TRIAL-2025-0089" \
  "credential-full"

echo

# -----------------------------------------------------------------------------
# 3) Contract Definitions
# -----------------------------------------------------------------------------
echo "📜 Creating contract definitions..."

# (A) Compliance-only: Publicly visible, requires ONLY compliance credential for contract
# Uses access-public-open from 30-seed-demo-assets.sh
create_contract_definition "cd-compliance-only" \
  "access-public-open" \
  "contract-compliance-only" \
  "https://w3id.org/edc/v0.0.1/ns/complianceContractType" "credential-only"

# (B) Compliance-full: Publicly visible, requires membership + compliance + role for contract
# Uses access-public-open from 30-seed-demo-assets.sh
create_contract_definition "cd-compliance-full" \
  "access-public-open" \
  "contract-compliance-full" \
  "https://w3id.org/edc/v0.0.1/ns/complianceContractType" "credential-full"

echo
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Compliance Credential demo assets seeded successfully!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📋 Policies created (CONTRACT only - no compliance in access policies):"
echo "   • contract-compliance-only    (requires ONLY compliance credential)"
echo "   • contract-compliance-full    (requires membership + credential + role)"
echo ""
echo "📦 Assets created (6 total) - ALL publicly visible in catalog:"
echo ""
echo "   🎯 Credential-only contract (requires ONLY compliance credential):"
echo "   • fhir-cc-compliance-only-demo - Compliance Credential Only Demo Asset"
echo "   • fhir-cc-premium-analytics    - Premium Health Analytics API"
echo "   • fhir-cc-certified-providers  - Certified Healthcare Provider Directory"
echo ""
echo "   🔐 Credential-full contract (requires membership + credential + role):"
echo "   • fhir-cc-research-cohorts     - Clinical Research Cohort Data"
echo "   • fhir-cc-genomic-variants     - Genomic Variant Analysis Results"
echo "   • fhir-cc-clinical-trials      - Active Clinical Trial Enrollment API"
echo ""
echo "📜 Contract Definitions:"
echo "   • cd-compliance-only  (access-public-open + contract-compliance-only)"
echo "   • cd-compliance-full  (access-public-open + contract-compliance-full)"
echo ""
echo "🧪 Test scenarios:"
echo "   1. Without credentials: All compliance assets visible in catalog"
echo "   2. Without credential: Contract negotiation fails for all compliance assets"
echo "   3. Request IshareFrameworkComplianceCredential via UI"
echo "   4. With credential ONLY: Can contract 'credential-only' assets"
echo "   5. With credential + membership + role: Can contract 'credential-full' assets"
echo ""

