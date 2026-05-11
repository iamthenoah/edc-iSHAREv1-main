#!/bin/bash
# Initialize Issuer with Framework Compliance Credential definitions
# NOTE: This does NOT issue credentials - that happens by the participants on demand

set -e

ISSUER_URL="${ISSUER_BASE_URL:-https://issuer.test}"
# API key format: base64("{participantId}.super-secret-key\n")
# Participant ID "issuer" base64 encoded is "aXNzdWVy"
ISSUER_API_KEY="${ISSUER_API_KEY:-aXNzdWVy.c3VwZXItc2VjcmV0LWtleQo=}"

ATTESTATION_ID="framework-compliance-attestation"
CREDENTIAL_DEF_ID="ishare-framework-compliance-def"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎫 STEP 2.5: Issuer Infrastructure Setup"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check if already configured using query endpoint
echo "🔍 Checking if issuer is already configured..."
ATTESTATION_CHECK=$(curl -k -s -w "\n%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${ISSUER_API_KEY}" \
  -X POST \
  "${ISSUER_URL}/api/issueradmin/v1alpha/participants/aXNzdWVy/attestations/query" \
  -d '{"filterExpression": [{"operandLeft": "id", "operandRight": "'${ATTESTATION_ID}'", "operator": "="}]}' 2>/dev/null || echo "error\n000")
ATTESTATION_CODE=$(echo "$ATTESTATION_CHECK" | tail -n1)

if [ "$ATTESTATION_CODE" = "200" ]; then
    # Check if attestation was found in response
    ATTESTATION_BODY=$(echo "$ATTESTATION_CHECK" | head -n -1)
    if echo "$ATTESTATION_BODY" | grep -q "\"id\".*\"${ATTESTATION_ID}\""; then
        echo "✅ Issuer already configured, skipping..."
        echo ""
        exit 0
    fi
fi

# Create attestation definition for framework compliance
echo "📝 Creating framework compliance attestation definition..."
HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${ISSUER_API_KEY}" \
  -X POST \
  "${ISSUER_URL}/api/issueradmin/v1alpha/participants/aXNzdWVy/attestations" \
  -d '{
    "attestationType": "ishare-framework-compliance",
    "configuration": {},
    "id": "'${ATTESTATION_ID}'"
  }')

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "204" ]; then
    echo "   ✅ Attestation definition created: $ATTESTATION_ID"
elif [ "$HTTP_CODE" = "409" ]; then
    echo "   ✅ Attestation definition already exists: $ATTESTATION_ID"
else
    echo "   ❌ Failed to create attestation (HTTP $HTTP_CODE)"
    exit 1
fi

# Create credential definition
echo "📋 Creating IshareFrameworkComplianceCredential definition..."
HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${ISSUER_API_KEY}" \
  -X POST \
  "${ISSUER_URL}/api/issueradmin/v1alpha/participants/aXNzdWVy/credentialdefinitions" \
  -d '{
    "id": "'${CREDENTIAL_DEF_ID}'",
    "attestations": ["'${ATTESTATION_ID}'"],
    "credentialType": "IshareFrameworkComplianceCredential",
    "jsonSchema": "{}",
    "jsonSchemaUrl": "https://ishare.eu/schema/framework-compliance.json",
    "validity": 31536000000,
    "format": "VC1_0_JWT",
    "mappings": [
      {"input": "status", "output": "credentialSubject.status", "required": "true"},
      {"input": "partyId", "output": "credentialSubject.partyId", "required": "true"},
      {"input": "partyName", "output": "credentialSubject.partyName", "required": "false"}
    ],
    "rules": []
  }')

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "204" ]; then
    echo "   ✅ Credential definition created: $CREDENTIAL_DEF_ID"
elif [ "$HTTP_CODE" = "409" ]; then
    echo "   ✅ Credential definition already exists: $CREDENTIAL_DEF_ID"
else
    echo "   ❌ Failed to create credential definition (HTTP $HTTP_CODE)"
    exit 1
fi

# Create holders for PA0 and PA1
echo "👥 Creating participant holders..."

# Create PA0 holder
echo "   Creating PA0 holder..."
HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${ISSUER_API_KEY}" \
  -X POST \
  "${ISSUER_URL}/api/issueradmin/v1alpha/participants/aXNzdWVy/holders" \
  -d '{
    "did": "did:web:pa0.test",
    "holderId": "did:web:pa0.test",
    "name": "PA0 Participant"
  }')

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "204" ] || [ "$HTTP_CODE" = "409" ]; then
    echo "   ✅ Holder pa0 ready"
else
    echo "   ⚠️  Holder pa0 creation returned HTTP $HTTP_CODE"
fi

# Create PA1 holder
echo "   Creating PA1 holder..."
HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${ISSUER_API_KEY}" \
  -X POST \
  "${ISSUER_URL}/api/issueradmin/v1alpha/participants/aXNzdWVy/holders" \
  -d '{
    "did": "did:web:pa1.test",
    "holderId": "did:web:pa1.test",
    "name": "PA1 Participant"
  }')

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "204" ] || [ "$HTTP_CODE" = "409" ]; then
    echo "   ✅ Holder pa1 ready"
else
    echo "   ⚠️  Holder pa1 creation returned HTTP $HTTP_CODE"
fi

echo ""
echo "✅ Issuer infrastructure setup complete"
echo ""
echo "   Created:"
echo "   • Attestation definition: $ATTESTATION_ID"
echo "   • Credential definition: $CREDENTIAL_DEF_ID"
echo "   • Holders: pa0, pa1"
echo ""

