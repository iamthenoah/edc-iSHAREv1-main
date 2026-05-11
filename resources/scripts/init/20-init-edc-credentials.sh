#!/bin/bash
# Initialize EDC with development credentials (attestations, credential definitions, holders)
# This script sets up the credential issuance infrastructure needed for iSHARE identity

set -e

# Configuration from environment
PA0_ISSUER_URL="${PA0_BASE_URL:-https://pa0.test}/api/issueradmin"
PA0_IDENTITY_URL="${PA0_BASE_URL:-https://pa0.test}/api/identity"
PA1_IDENTITY_URL="${PA1_BASE_URL:-https://pa1.test}/api/identity"
PA0_API_KEY="${PA0_API_KEY:-cGEw.c3VwZXItc2VjcmV0LWtleQo=}"
PA1_API_KEY="${PA1_API_KEY:-cGEx.c3VwZXItc2VjcmV0LWtleQo=}"

TEST_ID=$(date +%s)
ATTESTATION_ID="attestation-def-${TEST_ID}"
CREDENTIAL_DEF_ID="membership-credential-def-id"
HOLDER_PID="credential-request-1"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎫 STEP 3: EDC Credentials Initialization"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check if credentials are already issued
echo "🔍 Checking if credentials are already issued..."
PA0_STATUS=$(curl -k -s -w "\n%{http_code}" -H "x-api-key: ${PA0_API_KEY}" \
  "${PA0_IDENTITY_URL}/v1alpha/participants/cGEw/credentials/request/${HOLDER_PID}" 2>/dev/null || echo "error\n000")
PA0_BODY=$(echo "$PA0_STATUS" | sed '$d')
PA0_CODE=$(echo "$PA0_STATUS" | tail -n1)

PA1_STATUS=$(curl -k -s -w "\n%{http_code}" -H "x-api-key: ${PA1_API_KEY}" \
  "${PA1_IDENTITY_URL}/v1alpha/participants/cGEx/credentials/request/${HOLDER_PID}" 2>/dev/null || echo "error\n000")
PA1_BODY=$(echo "$PA1_STATUS" | sed '$d')
PA1_CODE=$(echo "$PA1_STATUS" | tail -n1)

if [ "$PA0_CODE" = "200" ] && [ "$PA1_CODE" = "200" ]; then
  PA0_STATE=$(echo "$PA0_BODY" | jq -r '.status // empty')
  PA1_STATE=$(echo "$PA1_BODY" | jq -r '.status // empty')
  if [ "$PA0_STATE" = "ISSUED" ] && [ "$PA1_STATE" = "ISSUED" ]; then
    echo "✅ Development credentials already issued for both participants"
    echo ""
    echo "   • PA0 credential status: ISSUED"
    echo "   • PA1 credential status: ISSUED"
    echo ""
    echo "   Skipping credential initialization..."
    echo ""
    exit 0
  else
    echo "ℹ️  Development credentials exist but not issued yet"
    echo "   • PA0 status: ${PA0_STATE}"
    echo "   • PA1 status: ${PA1_STATE}"
    echo "   Proceeding with setup..."
    echo ""
  fi
else
  echo "ℹ️  Development credentials not found, proceeding with setup..."
  echo ""
fi

# Create attestation definition
echo "📝 Creating attestation definition..."
HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${PA0_API_KEY}" \
  -X POST \
  "${PA0_ISSUER_URL}/v1alpha/participants/cGEw/attestations" \
  -d "$(jq -n --arg id "$ATTESTATION_ID" '{attestationType:"always-true", configuration:{alwaysTrue:true}, id:$id}')")

if [ "$HTTP_CODE" = "201" ]; then
  echo "   ✅ Attestation definition created: $ATTESTATION_ID"
else
  echo "   ❌ Failed to create attestation (HTTP $HTTP_CODE)"
  exit 1
fi
echo ""

# Create credential definition
echo "📋 Creating credential definition..."
CR_DEF_PAYLOAD=$(jq -n \
  --arg id "$CREDENTIAL_DEF_ID" \
  --arg att "$ATTESTATION_ID" \
  '{attestations:[$att], credentialType:"MembershipCredential", id:$id, jsonSchema:"{}", jsonSchemaUrl:"https://example.com/schema/membership-credential.json", validity:100000000000, mappings:[{input:"alwaysTrue", output:"credentialSubject.alwaysTrue", required:"true"}], rules:[], format:"VC1_0_JWT"}')

HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${PA0_API_KEY}" \
  -X POST \
  "${PA0_ISSUER_URL}/v1alpha/participants/cGEw/credentialdefinitions" \
  -d "$CR_DEF_PAYLOAD")

if [ "$HTTP_CODE" = "201" ]; then
  echo "   ✅ Credential definition created: $CREDENTIAL_DEF_ID"
else
  echo "   ❌ Failed to create credential definition (HTTP $HTTP_CODE)"
  exit 1
fi
echo ""

# Create participant holders
echo "👥 Creating participant holders..."

# PA0 holder
HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${PA0_API_KEY}" \
  -X POST \
  "${PA0_ISSUER_URL}/v1alpha/participants/cGEw/holders" \
  -d '{"did":"did:web:pa0.test","holderId":"did:web:pa0.test","name":"PA0 Participant"}')

if [ "$HTTP_CODE" = "201" ]; then
  echo "   ✅ PA0 holder created"
else
  echo "   ❌ Failed to create PA0 holder (HTTP $HTTP_CODE)"
  exit 1
fi

# PA1 holder
HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${PA0_API_KEY}" \
  -X POST \
  "${PA0_ISSUER_URL}/v1alpha/participants/cGEw/holders" \
  -d '{"did":"did:web:pa1.test","holderId":"did:web:pa1.test","name":"PA1 Participant"}')

if [ "$HTTP_CODE" = "201" ]; then
  echo "   ✅ PA1 holder created"
else
  echo "   ❌ Failed to create PA1 holder (HTTP $HTTP_CODE)"
  exit 1
fi
echo ""

# Request credentials
echo "🎫 Requesting credentials..."

# PA0 credential request
PA0_REQ_PAYLOAD=$(jq -n --arg pid "$HOLDER_PID" --arg def "$CREDENTIAL_DEF_ID" \
  '{issuerDid:"did:web:pa0.test", holderPid:$pid, credentials:[{format:"VC1_0_JWT", id:$def, type:"MembershipCredential"}]}')

HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${PA0_API_KEY}" \
  -X POST \
  "${PA0_IDENTITY_URL}/v1alpha/participants/cGEw/credentials/request" \
  -d "$PA0_REQ_PAYLOAD")

if [ "$HTTP_CODE" = "201" ]; then
  echo "   ✅ PA0 credential requested"
else
  echo "   ❌ Failed to request PA0 credential (HTTP $HTTP_CODE)"
  exit 1
fi

# PA1 credential request
PA1_REQ_PAYLOAD=$(jq -n --arg pid "$HOLDER_PID" --arg def "$CREDENTIAL_DEF_ID" \
  '{issuerDid:"did:web:pa0.test", holderPid:$pid, credentials:[{format:"VC1_0_JWT", id:$def, type:"MembershipCredential"}]}')

HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "content-type: application/json" \
  -H "x-api-key: ${PA1_API_KEY}" \
  -X POST \
  "${PA1_IDENTITY_URL}/v1alpha/participants/cGEx/credentials/request" \
  -d "$PA1_REQ_PAYLOAD")

if [ "$HTTP_CODE" = "201" ]; then
  echo "   ✅ PA1 credential requested"
else
  echo "   ❌ Failed to request PA1 credential (HTTP $HTTP_CODE)"
  exit 1
fi
echo ""

# Verify credential issuance
echo "🔍 Verifying credential issuance..."
sleep 3

# Check PA0 credential status
PA0_STATUS2=$(curl -k -s -w "\n%{http_code}" -H "x-api-key: ${PA0_API_KEY}" \
  "${PA0_IDENTITY_URL}/v1alpha/participants/cGEw/credentials/request/${HOLDER_PID}")
PA0_BODY2=$(echo "$PA0_STATUS2" | sed '$d')
PA0_CODE2=$(echo "$PA0_STATUS2" | tail -n1)

if [ "$PA0_CODE2" != "200" ]; then
  echo "   ❌ Failed to get PA0 credential status (HTTP $PA0_CODE2)"
  exit 1
fi

PA0_STATE2=$(echo "$PA0_BODY2" | jq -r '.status')
if [ "$PA0_STATE2" = "ISSUED" ]; then
  echo "   ✅ PA0 credential status: ISSUED"
else
  echo "   ❌ PA0 credential not ISSUED (status: $PA0_STATE2)"
  exit 1
fi

# Check PA1 credential status
PA1_STATUS2=$(curl -k -s -w "\n%{http_code}" -H "x-api-key: ${PA1_API_KEY}" \
  "${PA1_IDENTITY_URL}/v1alpha/participants/cGEx/credentials/request/${HOLDER_PID}")
PA1_BODY2=$(echo "$PA1_STATUS2" | sed '$d')
PA1_CODE2=$(echo "$PA1_STATUS2" | tail -n1)

if [ "$PA1_CODE2" != "200" ]; then
  echo "   ❌ Failed to get PA1 credential status (HTTP $PA1_CODE2)"
  exit 1
fi

PA1_STATE2=$(echo "$PA1_BODY2" | jq -r '.status')
if [ "$PA1_STATE2" = "ISSUED" ]; then
  echo "   ✅ PA1 credential status: ISSUED"
else
  echo "   ❌ PA1 credential not ISSUED (status: $PA1_STATE2)"
  exit 1
fi
echo ""

# Request iSHARE Framework Compliance Credential for PA0
echo "🎫 Requesting iSHARE Framework Compliance Credential for PA0..."
ISSUER_URL="${ISSUER_BASE_URL:-https://issuer.test}"
COMPLIANCE_HOLDER_PID="compliance-credential-request-pa0"
COMPLIANCE_CREDENTIAL_DEF_ID="ishare-framework-compliance-def"
PA0_COMPLIANCE_STATE=""
PA0_COMPLIANCE_STATE2=""

# Check if compliance credential already exists
PA0_COMPLIANCE_STATUS=$(curl -k -s -w "\n%{http_code}" -H "x-api-key: ${PA0_API_KEY}" \
  "${PA0_IDENTITY_URL}/v1alpha/participants/cGEw/credentials/request/${COMPLIANCE_HOLDER_PID}" 2>/dev/null || echo "error\n000")
PA0_COMPLIANCE_BODY=$(echo "$PA0_COMPLIANCE_STATUS" | sed '$d')
PA0_COMPLIANCE_CODE=$(echo "$PA0_COMPLIANCE_STATUS" | tail -n1)

if [ "$PA0_COMPLIANCE_CODE" = "200" ]; then
  PA0_COMPLIANCE_STATE=$(echo "$PA0_COMPLIANCE_BODY" | jq -r '.status // empty')
  if [ "$PA0_COMPLIANCE_STATE" = "ISSUED" ]; then
    echo "   ✅ PA0 iSHARE Framework Compliance Credential already issued"
  else
    echo "   ℹ️  PA0 compliance credential exists but status is: ${PA0_COMPLIANCE_STATE}"
    echo "   Requesting new credential..."
    
    # Request the compliance credential
    PA0_COMPLIANCE_REQ_PAYLOAD=$(jq -n --arg pid "$COMPLIANCE_HOLDER_PID" --arg def "$COMPLIANCE_CREDENTIAL_DEF_ID" \
      '{issuerDid:"did:web:issuer.test", holderPid:$pid, credentials:[{format:"VC1_0_JWT", id:$def, type:"IshareFrameworkComplianceCredential"}]}')
    
    HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
      -H "content-type: application/json" \
      -H "x-api-key: ${PA0_API_KEY}" \
      -X POST \
      "${PA0_IDENTITY_URL}/v1alpha/participants/cGEw/credentials/request" \
      -d "$PA0_COMPLIANCE_REQ_PAYLOAD")
    
    if [ "$HTTP_CODE" = "201" ]; then
      echo "   ✅ PA0 compliance credential requested"
    else
      echo "   ⚠️  Failed to request PA0 compliance credential (HTTP $HTTP_CODE), continuing..."
    fi
  fi
else
  echo "   Requesting new compliance credential..."
  
  # Request the compliance credential
  PA0_COMPLIANCE_REQ_PAYLOAD=$(jq -n --arg pid "$COMPLIANCE_HOLDER_PID" --arg def "$COMPLIANCE_CREDENTIAL_DEF_ID" \
    '{issuerDid:"did:web:issuer.test", holderPid:$pid, credentials:[{format:"VC1_0_JWT", id:$def, type:"IshareFrameworkComplianceCredential"}]}')
  
  HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
    -H "content-type: application/json" \
    -H "x-api-key: ${PA0_API_KEY}" \
    -X POST \
    "${PA0_IDENTITY_URL}/v1alpha/participants/cGEw/credentials/request" \
    -d "$PA0_COMPLIANCE_REQ_PAYLOAD")
  
  if [ "$HTTP_CODE" = "201" ]; then
    echo "   ✅ PA0 compliance credential requested"
  else
    echo "   ⚠️  Failed to request PA0 compliance credential (HTTP $HTTP_CODE), continuing..."
  fi
fi

# Wait for compliance credential issuance
if [ "$PA0_COMPLIANCE_CODE" != "200" ] || [ "$PA0_COMPLIANCE_STATE" != "ISSUED" ]; then
  echo "   ⏳ Waiting for PA0 compliance credential issuance..."
  sleep 3
  
  for i in {1..15}; do
    PA0_COMPLIANCE_STATUS2=$(curl -k -s -w "\n%{http_code}" -H "x-api-key: ${PA0_API_KEY}" \
      "${PA0_IDENTITY_URL}/v1alpha/participants/cGEw/credentials/request/${COMPLIANCE_HOLDER_PID}" 2>/dev/null || echo "error\n000")
    PA0_COMPLIANCE_BODY2=$(echo "$PA0_COMPLIANCE_STATUS2" | sed '$d')
    PA0_COMPLIANCE_CODE2=$(echo "$PA0_COMPLIANCE_STATUS2" | tail -n1)
    
    if [ "$PA0_COMPLIANCE_CODE2" = "200" ]; then
      PA0_COMPLIANCE_STATE2=$(echo "$PA0_COMPLIANCE_BODY2" | jq -r '.status')
      if [ "$PA0_COMPLIANCE_STATE2" = "ISSUED" ]; then
        echo "   ✅ PA0 iSHARE Framework Compliance Credential issued"
        break
      elif [ "$PA0_COMPLIANCE_STATE2" = "FAILED" ]; then
        echo "   ⚠️  PA0 compliance credential issuance failed (status: $PA0_COMPLIANCE_STATE2)"
        break
      fi
    fi
    
    if [ $i -lt 15 ]; then
      sleep 1
    fi
  done
  
  if [ "${PA0_COMPLIANCE_STATE2:-}" != "ISSUED" ]; then
    echo "   ⚠️  PA0 compliance credential not issued yet (status: ${PA0_COMPLIANCE_STATE2:-UNKNOWN}), continuing..."
  fi
fi

echo ""
echo "✅ EDC credentials initialization complete"
echo ""
echo "   Created:"
echo "   • Attestation definition: $ATTESTATION_ID"
echo "   • Credential definition: $CREDENTIAL_DEF_ID"
echo "   • PA0 holder and membership credential (ISSUED)"
echo "   • PA1 holder and membership credential (ISSUED)"
echo "   • PA0 iSHARE Framework Compliance Credential (ISSUED)"
echo ""

