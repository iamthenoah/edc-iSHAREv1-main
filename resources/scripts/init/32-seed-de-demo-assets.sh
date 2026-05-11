#!/usr/bin/env bash
# Seed the Delegation Evidence (DE) offers for PA0
# - 2 DE offers with existing delegation
# - 1 DE offer requiring new delegation (random resourceIdentifier suffix)
# Policies reused:
#   - access-ds-members
# Adds/ensures:
#   - contract-de-full

set -euo pipefail

MGMT_API_KEY="${MGMT_API_KEY:-password}"
PA0_BASE_URL="${PA0_BASE_URL:-https://pa0.test}/api/management"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🧩 SEED: Delegation Evidence (DE) Offers (PA0)"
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

create_de_asset () {
  # usage: id name desc fhir_type fhir_id offerType ishare_resource_id
  local id="$1" name="$2" desc="$3" fhir_type="$4" fhir_id="$5" offer_type="$6" ishare_res_id="$7"
  local code
  code=$(post_json "$PA0_BASE_URL/v3/assets" "$(cat <<JSON
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "$id",
  "properties": {
    "name": "$name",
    "description": "$desc",
    "dataspaceId": "DSP.EU.iSHAREEDCDEV",
    "offerType": "$offer_type",
    "domain": "health",
    "fhirResourceType": "$fhir_type",
    "fhirResourceId": "$fhir_id",
    "delegationRequired": "true",
    "ishare:entitledParty": "EU.EORI.ATNEXYOTESTPA1",
    "ishare:resourceType": "$fhir_type",
    "ishare:resourceIdentifier": "$ishare_res_id"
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
  local id="$1" access_policy="$2" contract_policy="$3" selector_val="$4"
  local code
  code=$(post_json "$PA0_BASE_URL/v3/contractdefinitions" "$(cat <<JSON
{
  "@context": { "@vocab": "https://w3id.org/edc/v0.0.1/ns/" },
  "@id": "$id",
  "accessPolicyId": "$access_policy",
  "contractPolicyId": "$contract_policy",
  "assetsSelector": [
    { "operandLeft": "https://w3id.org/edc/v0.0.1/ns/offerType", "operator": "=", "operandRight": "$selector_val" }
  ]
}
JSON
)")
  require_2xx "$code" "ContractDefinition: $id"
}

# -----------------------------------------------------------------------------
# 1) Policies (ensure contract-de-full exists)
# -----------------------------------------------------------------------------
echo "📋 Creating DE policies..."

create_policy "contract-de-full" "$(cat <<'JSON'
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "contract-de-full",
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
          "odrl:leftOperand": "ishare:hasRole",
          "odrl:operator": { "@id": "odrl:eq" },
          "odrl:rightOperand": {
            "@value": "ServiceConsumer",
            "@type": "ishare:RoleId"
          }
        },
        {
          "odrl:leftOperand": "ishare:hasDelegationWithLicence",
          "odrl:operator": { "@id": "odrl:eq" },
          "odrl:rightOperand": {
            "@value": "https://licenses.ishare.eu/general/internal-use/1.0",
            "@type": "ishare:LicenceId"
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
# 2) DE Assets
# -----------------------------------------------------------------------------
echo "📦 Creating DE assets..."

# (A) Existing delegation — Medication Summary
create_de_asset "fhir-de-medication-summary" \
  "Medication Summary Shared via Delegation Evidence" \
  "Active medication lists for patients where PA2 → PA1 delegation exists in the Authorization Registry." \
  "fhir:MedicationStatement" "MS-2025-3033" "de-existing" "MS-2025-3033"

# (C) No existing delegation — Genetic Test Results
RAND_SUFFIX=$(printf "%03d" $((RANDOM % 1000)))
RESOURCE_ID="GEN-TEST-2025-${RAND_SUFFIX}"

create_de_asset "fhir-de-genetic-results" \
  "Genetic Test Results Requiring New Delegation Evidence" \
  "Genetic and genomic findings that require explicit new delegation from PA2 to PA1 before access." \
  "fhir:Observation" "OBS-GEN-2025-0021" "de-needed" "$RESOURCE_ID"

echo
echo "   ℹ️  Generated random resourceIdentifier for 'fhir-de-genetic-results': $RESOURCE_ID"
echo

# -----------------------------------------------------------------------------
# 3) Contract Definitions
# -----------------------------------------------------------------------------
echo "📜 Creating contract definitions..."

# (A) DE with existing delegation
create_contract_definition "cd-de-existing" \
  "access-uc-members-agreement" \
  "contract-de-full" \
  "de-existing"

# (B) DE with no delegation (needs new evidence)
create_contract_definition "cd-de-needed" \
  "access-uc-members-agreement" \
  "contract-de-full" \
  "de-needed"

echo
echo "✅ DE seeding complete."
echo "   • Policy ensured: contract-de-full"
echo "   • Assets: Medication Summary, Lab Results (existing), Genetic Results (no DE)"
echo "   • ContractDefinitions: cd-de-existing, cd-de-needed"
echo
