#!/usr/bin/env bash
# Seed only the PUBLIC and DS offers (policies, assets, contract defs)
# Provider = PA0 (AlpineCare Medical Center)
# Catalog grouping via asset.properties.offerType: public | ds

set -euo pipefail

MGMT_API_KEY="${MGMT_API_KEY:-password}"
PA0_BASE_URL="${PA0_BASE_URL:-https://pa0.test}/api/management"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🧩 SEED: Public & DS Offers (PA0)"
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

create_asset_public () {
  local id="$1" name="$2" desc="$3" fhir_type="$4" fhir_id="$5"
  local code
  code=$(post_json "$PA0_BASE_URL/v3/assets" "$(cat <<JSON
{
  "@context": { "@vocab": "https://w3id.org/edc/v0.0.1/ns/" },
  "@id": "$id",
  "properties": {
    "name": "$name",
    "description": "$desc",
    "dataspaceId": "DSP.EU.iSHAREEDCDEV",
    "offerType": "public",
    "domain": "health",
    "fhirResourceType": "$fhir_type",
    "fhirResourceId": "$fhir_id"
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

create_asset_ds () {
  local id="$1" name="$2" desc="$3" fhir_type="$4" fhir_id="$5"
  local code
  code=$(post_json "$PA0_BASE_URL/v3/assets" "$(cat <<JSON
{
  "@context": { "@vocab": "https://w3id.org/edc/v0.0.1/ns/" },
  "@id": "$id",
  "properties": {
    "name": "$name",
    "description": "$desc",
    "dataspaceId": "DSP.EU.iSHAREEDCDEV",
    "offerType": "ds",
    "domain": "health",
    "fhirResourceType": "$fhir_type",
    "fhirResourceId": "$fhir_id",
    "dataSensitivity": "low"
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
  local id="$1" access_policy="$2" contract_policy="$3" selector_key="$4" selector_value="$5"
  local code
  code=$(post_json "$PA0_BASE_URL/v3/contractdefinitions" "$(cat <<JSON
{
  "@context": { "@vocab": "https://w3id.org/edc/v0.0.1/ns/" },
  "@id": "$id",
  "accessPolicyId": "$access_policy",
  "contractPolicyId": "$contract_policy",
  "assetsSelector": [
    { "operandLeft": "$selector_key", "operator": "=", "operandRight": "$selector_value" }
  ]
}
JSON
)")
  require_2xx "$code" "ContractDefinition: $id"
}

# -----------------------------------------------------------------------------
# 1) Policies (Access + Contract)
# -----------------------------------------------------------------------------
echo "📋 Creating policies..."

# access-public-open
create_policy "access-public-open" "$(cat <<'JSON'
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/"
  },
  "@id": "access-public-open",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": { "odrl:action": { "@id": "odrl:use" } }
  }
}
JSON
)"

# access-ds-members (visibility requires membership)
create_policy "access-ds-members" "$(cat <<'JSON'
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "access-ds-members",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": {
      "odrl:action": { "@id": "odrl:use" },
      "odrl:constraint": {
        "odrl:leftOperand": "ishare:hasDataspaceMembership",
        "odrl:operator": { "@id": "odrl:eq" },
        "odrl:rightOperand": {
          "@value": "DSP.EU.iSHAREEDCDEV",
          "@type": "ishare:DataspaceId"
        }
      }
    }
  }
}
JSON
)"

# contract-public-open
create_policy "contract-public-open" "$(cat <<'JSON'
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/"
  },
  "@id": "contract-public-open",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": { "odrl:action": { "@id": "odrl:use" } }
  }
}
JSON
)"

# contract-ds-member (optional but keeps the story explicit at contract-time too)
create_policy "contract-ds-member" "$(cat <<'JSON'
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "contract-ds-member",
  "@type": "PolicyDefinition",
  "policy": {
    "@type": "odrl:Set",
    "odrl:permission": {
      "odrl:action": { "@id": "odrl:use" },
      "odrl:constraint": {
        "odrl:leftOperand": "ishare:hasDataspaceMembership",
        "odrl:operator": { "@id": "odrl:eq" },
        "odrl:rightOperand": {
          "@value": "DSP.EU.iSHAREEDCDEV",
          "@type": "ishare:DataspaceId"
        }
      }
    }
  }
}
JSON
)"

echo

# -----------------------------------------------------------------------------
# 2) Assets (Public + DS)
# -----------------------------------------------------------------------------
echo "📦 Creating assets (Public & DS)..."

# Public
create_asset_public "fhir-public-availability" \
  "Clinic Availability and Appointment Slots" \
  "Public schedule showing open hours, departments, and available appointment slots for AlpineCare clinics." \
  "fhir:Schedule" "SCH-PUBLIC-0001"

create_asset_public "fhir-hospital-directory" \
  "Hospital Location and Department Directory" \
  "Public directory of AlpineCare locations, departments, contact information, and emergency numbers." \
  "fhir:Organization" "ORG-PUBLIC-0021"

# DS-only
create_asset_ds "fhir-ds-roster" \
  "Verified Practitioner Roster for Dataspace Members" \
  "Directory of licensed practitioners and their dataspace roles for verification and referral integration." \
  "fhir:PractitionerRole" "PR-DS-2025-0007"

echo

# -----------------------------------------------------------------------------
# 3) Contract Definitions (Selectors)
# -----------------------------------------------------------------------------
echo "📜 Creating contract definitions..."

# cd-public → offerType=public
create_contract_definition "cd-public" \
  "access-public-open" \
  "contract-public-open" \
  "https://w3id.org/edc/v0.0.1/ns/offerType" "public"

# cd-ds → offerType=ds
create_contract_definition "cd-ds" \
  "access-ds-members" \
  "contract-ds-member" \
  "https://w3id.org/edc/v0.0.1/ns/offerType" "ds"

echo
echo "✅ Seed complete: Public & DS offers are ready."
echo "   • Policies: access-public-open, access-ds-members, contract-public-open, contract-ds-member"
echo "   • Assets: fhir-public-availability, fhir-hospital-directory, fhir-ds-roster"
echo "   • ContractDefinitions: cd-public, cd-ds"
