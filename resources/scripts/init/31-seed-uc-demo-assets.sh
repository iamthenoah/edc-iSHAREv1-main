#!/usr/bin/env bash
# Seed the UC (Use-Case) offers for PA0
# - 1 UC offer visible with membership
# - 3 UC offers visible only when UC agreement is fulfilled
# Policies added:
#   - access-uc-members-agreement  (membership + agreement for visibility)
# Policies reused (should already exist from previous seed):
#   - access-ds-members
#   - contract-uc-mem-agreement-role

set -euo pipefail

MGMT_API_KEY="${MGMT_API_KEY:-password}"
PA0_BASE_URL="${PA0_BASE_URL:-https://pa0.test}/api/management"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🧩 SEED: UC Offers (PA0)"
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

create_uc_asset () {
  # usage: id name desc fhir_type fhir_id useCaseId ucVisibility
  local id="$1" name="$2" desc="$3" fhir_type="$4" fhir_id="$5" usecase="$6" ucvis="$7"
  local code
  code=$(post_json "$PA0_BASE_URL/v3/assets" "$(cat <<JSON
{
  "@context": { "@vocab": "https://w3id.org/edc/v0.0.1/ns/" },
  "@id": "$id",
  "properties": {
    "name": "$name",
    "description": "$desc",
    "dataspaceId": "DSP.EU.iSHAREEDCDEV",
    "offerType": "uc",
    "useCaseId": "$usecase",
    "ucVisibility": "$ucvis",
    "requiredRole": "ServiceConsumer",
    "requiredAgreement": "DSP.EU.iSHAREEDCDEV:Health Data Processing Agreement",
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

create_contract_definition () {
  # usage: id accessPolicy contractPolicy extraSelectorKey extraSelectorValue
  local id="$1" access_policy="$2" contract_policy="$3" key="$4" val="$5"
  local code
  code=$(post_json "$PA0_BASE_URL/v3/contractdefinitions" "$(cat <<JSON
{
  "@context": { "@vocab": "https://w3id.org/edc/v0.0.1/ns/" },
  "@id": "$id",
  "accessPolicyId": "$access_policy",
  "contractPolicyId": "$contract_policy",
  "assetsSelector": [
    { "operandLeft": "https://w3id.org/edc/v0.0.1/ns/offerType", "operator": "=", "operandRight": "uc" },
    { "operandLeft": "$key", "operator": "=", "operandRight": "$val" }
  ]
}
JSON
)")
  require_2xx "$code" "ContractDefinition: $id"
}

# -----------------------------------------------------------------------------
# 1) Policies (only the UC-specific access policy is new here)
# -----------------------------------------------------------------------------
echo "📋 Creating UC policies..."

# Access policy: membership + agreement → controls VISIBILITY for the 3 strict UC offers
create_policy "access-uc-members-agreement" "$(cat <<'JSON'
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "access-uc-members-agreement",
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
          "odrl:leftOperand": "ishare:hasDataspaceAgreement",
          "odrl:operator": { "@id": "odrl:eq" },
          "odrl:rightOperand": {
            "@value": "DSP.EU.iSHAREEDCDEV:Health Data Processing Agreement",
            "@type": "ishare:DataspaceAgreementId"
          }
        }
      ]
    }
  }
}
JSON
)"

# Ensure the contract policy for UC exists (membership + agreement + role)
create_policy "contract-uc-mem-agreement-role" "$(cat <<'JSON'
{
  "@context": {
    "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
    "odrl": "http://www.w3.org/ns/odrl/2/",
    "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
  },
  "@id": "contract-uc-mem-agreement-role",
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
          "odrl:leftOperand": "ishare:hasDataspaceAgreement",
          "odrl:operator": { "@id": "odrl:eq" },
          "odrl:rightOperand": {
            "@value": "DSP.EU.iSHAREEDCDEV:Health Data Processing Agreement",
            "@type": "ishare:DataspaceAgreementId"
          }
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
# 2) UC Assets (4)
# -----------------------------------------------------------------------------
echo "📦 Creating UC assets..."

# (A) Membership-visible UC offer (no UC agreement needed for visibility)
create_uc_asset "fhir-uc-sandbox-demographics" \
  "Sandbox Patient Demographics (UC Demo)" \
  "Mock patient demographics for UC integration testing; visible to dataspace members." \
  "fhir:Patient" "PAT-UC-SANDBOX-0001" \
  "UC-SANDBOX-DEMOS" "member"

# (B) Agreement-visible UC offers (require membership + agreement for visibility)
create_uc_asset "fhir-uc-ehr-summary" \
  "Electronic Health Record Summary Access for Mobile Applications" \
  "Retrieve patient summaries (allergies, medications, vitals) for authorized consumer apps." \
  "fhir:Bundle" "BND-UC-0012" \
  "UC-EHR-APPS" "agreement"

create_uc_asset "fhir-uc-appointment-booking" \
  "Patient Appointment Booking API for Authorized Apps" \
  "REST API for scheduling and canceling appointments under the UC agreement." \
  "fhir:Appointment" "APT-UC-BOOK-2025-0173" \
  "UC-BOOKING" "agreement"

create_uc_asset "fhir-uc-telemonitoring-vitals" \
  "Telemonitoring Vitals Stream (Wearables)" \
  "Near real-time wearable vitals (e.g., BP, HR) for care plans under the UC agreement." \
  "fhir:Observation" "OBS-UC-TELE-0077" \
  "UC-TELEMON" "agreement"

echo

# -----------------------------------------------------------------------------
# 3) Contract Definitions
# -----------------------------------------------------------------------------
echo "📜 Creating contract definitions..."

# (A) membership-visible UC asset → visible with membership; contract needs membership (role not required)
create_contract_definition "cd-uc-member" \
  "access-ds-members" \
  "contract-uc-mem-agreement-role" \
  "https://w3id.org/edc/v0.0.1/ns/ucVisibility" "member"

# (B) agreement-visible UC assets → visible with membership+agreement; contract enforces membership+agreement+role
create_contract_definition "cd-uc-agreement" \
  "access-uc-members-agreement" \
  "contract-uc-mem-agreement-role" \
  "https://w3id.org/edc/v0.0.1/ns/ucVisibility" "agreement"

echo
echo "✅ UC seed complete."
echo "   • New policy: access-uc-members-agreement"
echo "   • Assets: fhir-uc-sandbox-demographics (member-visible),"
echo "             fhir-uc-ehr-summary, fhir-uc-appointment-booking, fhir-uc-telemonitoring-vitals (agreement-visible)"
echo "   • ContractDefinitions: cd-uc-member, cd-uc-agreement"
