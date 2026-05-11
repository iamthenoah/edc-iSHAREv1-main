import { test, expect } from '@playwright/test';

/**
 * Test suite for iSHARE Framework Compliance Credential policy
 * 
 * Tests the IshareFrameworkComplianceCredential constraint:
 * - leftOperand: IshareFrameworkComplianceCredential
 * - operator: eq
 * - rightOperand: active
 * 
 * Two test scenarios:
 * 
 * 1. ACCESS POLICY: Compliance credential controls catalog visibility
 *    - Asset only visible if consumer has valid compliance credential
 *    - Credential evaluated during catalog request
 * 
 * 2. CONTRACT POLICY: Compliance credential controls negotiation
 *    - Asset visible to all (public access policy)
 *    - Credential evaluated during contract negotiation
 * 
 * Flow:
 * 1. PA1 requests compliance credential from issuer
 * 2. PA0 creates asset with compliance policy (access or contract)
 * 3. PA1 retrieves catalog → PA1 initiates negotiation → PA0 evaluates credential → accept
 */
test.describe('iSHARE Framework Compliance Credential Policy', () => {
  const pa0BaseUrl = 'https://pa0.test/api/management';
  const pa1BaseUrl = 'https://pa1.test/api/management';
  const issuerUrl = 'https://issuer.test';
  const managementApiKey = 'password';
  
  // API keys for identity/issuance APIs
  const pa0ApiKey = 'cGEw.c3VwZXItc2VjcmV0LWtleQo=';
  const pa1ApiKey = 'cGEx.c3VwZXItc2VjcmV0LWtleQo=';
  const issuerApiKey = 'aXNzdWVy.c3VwZXItc2VjcmV0LWtleQo=';

  const publicAccessPolicyId = 'public-catalog-access-policy';

  test('should show asset in catalog when access policy requires compliance credential and participant has it', async ({ request }) => {
    const testId = Date.now().toString();
    
    // Step 1: Request and obtain compliance credentials for PA1 (consumer)
    console.log('🔐 Setting up compliance credential for PA1...');
    await setupComplianceCredentialForParticipant(
      request,
      'PA1',
      'https://pa1.test/api/identity',
      'cGEx',
      pa1ApiKey,
      'did:web:pa1.test',
      'compliance-access-test-pa1'
    );
    console.log('🔐 Compliance credential setup completed for PA1');
    
    const assetId = `compliance-access-asset-${testId}`;
    const accessPolicyId = `compliance-access-policy-${testId}`;
    const contractPolicyId = `compliance-access-contract-policy-${testId}`;
    const contractDefinitionId = `compliance-access-contract-${testId}`;

    // Step 2: Create test resources on PA0 with compliance credential as ACCESS policy
    console.log('📝 Creating asset with compliance credential access policy...');
    await createTestAsset(request, assetId);
    await createComplianceCredentialPolicy(request, accessPolicyId); // Use as access policy
    await createOpenContractPolicy(request, contractPolicyId); // Simple contract policy
    await createContractDefinitionWithAccessPolicy(request, contractDefinitionId, accessPolicyId, contractPolicyId, assetId);

    // Step 3: Get catalog from PA1 - should see the asset since PA1 has the credential
    console.log('🔍 Requesting catalog from PA0...');
    console.log('   🐛 PA0 will evaluate IshareFrameworkComplianceCredential as ACCESS policy');
    
    const dataset = await getCatalogExpectingAsset(request, pa1BaseUrl, assetId);
    
    // Assert asset is visible
    expect(dataset).toBeDefined();
    expect(dataset['@id']).toBe(assetId);
    console.log(`✅ Asset ${assetId} is visible in catalog (access policy passed)`);

    // Step 4: Verify negotiation also works
    const extractedPolicyId = extractPolicyId(dataset);
    const result = await initiateNegotiationAndWait(request, pa1BaseUrl, dataset, extractedPolicyId);

    expect(result.state).toBe('FINALIZED');
    expect(result.agreementId).toBeDefined();
    
    console.log('🎉 Access policy with IshareFrameworkComplianceCredential validated successfully!');
    console.log(`   ✓ Asset was visible in catalog`);
    console.log(`   ✓ Negotiation finalized with agreement: ${result.agreementId}`);
  });

  test('should hide asset in catalog when access policy requires compliance credential and credential is deleted', async ({ request }) => {
    const testId = Date.now().toString();
    
    // Step 1: Request and obtain compliance credentials for PA1 (consumer)
    console.log('🔐 Setting up compliance credential for PA1...');
    await setupComplianceCredentialForParticipant(
      request,
      'PA1',
      'https://pa1.test/api/identity',
      'cGEx',
      pa1ApiKey,
      'did:web:pa1.test',
      `compliance-delete-test-pa1-${testId}`
    );
    console.log('🔐 Compliance credential setup completed for PA1');
    
    const assetId = `compliance-delete-asset-${testId}`;
    const accessPolicyId = `compliance-delete-access-policy-${testId}`;
    const contractPolicyId = `compliance-delete-contract-policy-${testId}`;
    const contractDefinitionId = `compliance-delete-contract-${testId}`;

    // Step 2: Create test resources on PA0 with compliance credential as ACCESS policy
    console.log('📝 Creating asset with compliance credential access policy...');
    await createTestAsset(request, assetId);
    await createComplianceCredentialPolicy(request, accessPolicyId); // Use as access policy
    await createOpenContractPolicy(request, contractPolicyId); // Simple contract policy
    await createContractDefinitionWithAccessPolicy(request, contractDefinitionId, accessPolicyId, contractPolicyId, assetId);

    // Step 3: Get catalog from PA1 - should see the asset since PA1 has the credential
    console.log('🔍 Requesting catalog from PA0 (before credential deletion)...');
    console.log('   🐛 PA0 will evaluate IshareFrameworkComplianceCredential as ACCESS policy');
    
    const dataset = await getCatalogExpectingAsset(request, pa1BaseUrl, assetId);
    
    // Assert asset is visible
    expect(dataset).toBeDefined();
    expect(dataset['@id']).toBe(assetId);
    console.log(`✅ Asset ${assetId} is visible in catalog (access policy passed)`);

    // Step 4: Delete all compliance credentials from PA1
    console.log('🗑️ Deleting all IshareFrameworkComplianceCredential credentials from PA1...');
    const deletedCount = await deleteAllComplianceCredentials(
      request,
      'https://pa1.test/api/identity',
      'cGEx',
      pa1ApiKey
    );
    console.log(`✅ Deleted ${deletedCount} compliance credential(s) from PA1`);

    // Step 5: Get catalog from PA1 again - asset should NOT be visible anymore
    console.log('🔍 Requesting catalog from PA0 (after credential deletion)...');
    console.log('   🐛 PA0 will evaluate IshareFrameworkComplianceCredential as ACCESS policy');
    console.log('   Expected: Asset should NOT be visible since PA1 no longer has the credential');
    
    const isAssetVisible = await checkAssetVisibilityInCatalog(request, pa1BaseUrl, assetId);
    
    // Assert asset is NOT visible
    expect(isAssetVisible).toBe(false);
    console.log(`✅ Asset ${assetId} is NOT visible in catalog (access policy correctly rejected)`);
    
    console.log('🎉 Credential deletion test validated successfully!');
    console.log(`   ✓ Asset was visible when credential existed`);
    console.log(`   ✓ Asset disappeared after credential deletion`);
  });

  test('should allow negotiation when participant has valid framework compliance credential', async ({ request }) => {
    const testId = Date.now().toString();
    
    // Step 1: Request and obtain compliance credentials for both PA0 and PA1
    console.log('🔐 Setting up compliance credentials for both participants...');
    await setupComplianceCredentialForParticipant(
      request,
      'PA0',
      'https://pa0.test/api/identity',
      'cGEw',
      pa0ApiKey,
      'did:web:pa0.test',
      'compliance-credential-request-pa0'
    );
    await setupComplianceCredentialForParticipant(
      request,
      'PA1',
      'https://pa1.test/api/identity',
      'cGEx',
      pa1ApiKey,
      'did:web:pa1.test',
      'compliance-credential-request-pa1'
    );
    console.log('🔐 Compliance credential setup completed for both participants');
    
    // Verify PA1's credential can be retrieved via API
    await verifyCredentialRetrieval(request);
    
    const assetId = `compliance-test-asset-${testId}`;
    const contractPolicyId = `compliance-contract-policy-${testId}`;
    const contractDefinitionId = `compliance-contract-${testId}`;

    // Step 2: Create test resources on PA0
    await createTestAsset(request, assetId);
    await ensurePublicAccessPolicy(request);
    await createComplianceCredentialPolicy(request, contractPolicyId);
    await createContractDefinition(request, contractDefinitionId, publicAccessPolicyId, contractPolicyId);

    // Step 3: Get catalog and initiate negotiation
    const dataset = await getCatalog(request, pa1BaseUrl, assetId);
    const extractedPolicyId = extractPolicyId(dataset);

    console.log('🔍 Initiating contract negotiation...');
    console.log('   🐛 PA0 will evaluate IshareFrameworkComplianceCredential constraint');
    
    const result = await initiateNegotiationAndWait(request, pa1BaseUrl, dataset, extractedPolicyId);

    // Assert successful negotiation
    expect(result.state).toBe('FINALIZED');
    expect(result.agreementId).toBeDefined();
    console.log(`✅ Contract negotiation finalized with agreement: ${result.agreementId}`);

    // Step 4: Initiate transfer process
    console.log('🚀 Initiating transfer process...');
    
    const transferResult = await initiateTransferAndWait(request, pa1BaseUrl, result.agreementId!, assetId);

    // Assert successful transfer
    expect(transferResult.state).toBe('STARTED');
    
    console.log('🎉 IshareFrameworkComplianceCredential constraint validated successfully!');
    console.log(`   ✓ Agreement ID: ${result.agreementId}`);
    console.log(`   ✓ Transfer ID: ${transferResult.transferId}`);
  });

  // Helper Functions

  /**
   * Sets up the issuer infrastructure and requests an iSHARE Framework Compliance Credential for a participant.
   * Similar to dev-credentials.ts pattern, this creates attestation, credential definition, and holders
   * on the issuer before requesting credentials.
   */
  async function setupComplianceCredentialForParticipant(
    request: any,
    participantName: string,
    identityUrl: string,
    participantId: string,
    apiKey: string,
    did: string,
    holderPid: string
  ) {
    const issuerAdminUrl = 'https://issuer.test/api/issueradmin';
    const attestationId = 'framework-compliance-attestation';
    const credentialDefId = 'ishare-framework-compliance-def';

    console.log(`🔧 Setting up compliance credential for ${participantName}...`);

    // Check if credential already exists
    console.log(`🔍 Checking if compliance credential is already issued for ${participantName}...`);
    try {
      const statusResponse = await request.get(
        `${identityUrl}/v1alpha/participants/${participantId}/credentials/request/${holderPid}`,
        {
          headers: { 'x-api-key': apiKey }
        }
      );

      if (statusResponse.status() === 200) {
        const credentialData = await statusResponse.json();
        if (credentialData.status === 'ISSUED') {
          console.log(`✅ Compliance credential already issued for ${participantName}, skipping setup`);
          return;
        }
        console.log(`ℹ️ Credential exists but status is: ${credentialData.status}`);
      }
    } catch (error) {
      console.log(`ℹ️ Compliance credential not found for ${participantName}, proceeding with setup...`);
    }

    // Step 1: Create attestation definition on issuer (similar to dev-credentials.ts)
    console.log('📝 Creating attestation definition on issuer...');
    const attestationData = {
      attestationType: 'ishare-framework-compliance',
      configuration: {},
      id: attestationId
    };

    const attestationResponse = await request.post(
      `${issuerAdminUrl}/v1alpha/participants/aXNzdWVy/attestations`,
      {
        headers: {
          'content-type': 'application/json',
          'x-api-key': issuerApiKey
        },
        data: attestationData
      }
    );

    // 201 = created, 409 = already exists (both are fine)
    if (attestationResponse.status() !== 201 && attestationResponse.status() !== 409) {
      const errorBody = await attestationResponse.text();
      console.log('❌ Attestation creation failed:', errorBody);
    }
    console.log('✅ Attestation definition ready');

    // Step 2: Create credential definition on issuer
    console.log('📋 Creating credential definition on issuer...');
    const credentialDefData = {
      id: credentialDefId,
      attestations: [attestationId],
      credentialType: 'IshareFrameworkComplianceCredential',
      jsonSchema: '{}',
      jsonSchemaUrl: 'https://ishare.eu/schema/framework-compliance.json',
      validity: 31536000000,
      format: 'VC1_0_JWT',
      mappings: [
        { input: 'status', output: 'credentialSubject.status', required: 'true' },
        { input: 'partyId', output: 'credentialSubject.partyId', required: 'true' },
        { input: 'partyName', output: 'credentialSubject.partyName', required: 'false' }
      ],
      rules: []
    };

    const credDefResponse = await request.post(
      `${issuerAdminUrl}/v1alpha/participants/aXNzdWVy/credentialdefinitions`,
      {
        headers: {
          'content-type': 'application/json',
          'x-api-key': issuerApiKey
        },
        data: credentialDefData
      }
    );

    // 201 = created, 409 = already exists (both are fine)
    if (credDefResponse.status() !== 201 && credDefResponse.status() !== 409) {
      const errorBody = await credDefResponse.text();
      console.log('❌ Credential definition creation failed:', errorBody);
    }
    console.log('✅ Credential definition ready');

    // Step 3: Create holder for participant on issuer
    console.log(`👥 Creating ${participantName} holder on issuer...`);
    const holderData = {
      did: did,
      holderId: did,
      name: `${participantName} Participant`
    };

    const holderResponse = await request.post(
      `${issuerAdminUrl}/v1alpha/participants/aXNzdWVy/holders`,
      {
        headers: {
          'content-type': 'application/json',
          'x-api-key': issuerApiKey
        },
        data: holderData
      }
    );

    // 201 = created, 409 = already exists (both are fine)
    if (holderResponse.status() !== 201 && holderResponse.status() !== 409) {
      const errorBody = await holderResponse.text();
      console.log(`❌ Holder creation failed for ${participantName}:`, errorBody);
    }
    console.log(`✅ ${participantName} holder ready on issuer`);

    // Step 4: Request the compliance credential from the issuer
    console.log(`🎫 Requesting compliance credential from issuer for ${participantName}...`);
    const credentialRequestData = {
      issuerDid: 'did:web:issuer.test',
      holderPid,
      credentials: [
        {
          format: 'VC1_0_JWT',
          id: credentialDefId,
          type: 'IshareFrameworkComplianceCredential'
        }
      ]
    };

    const credentialResponse = await request.post(
      `${identityUrl}/v1alpha/participants/${participantId}/credentials/request`,
      {
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey
        },
        data: credentialRequestData
      }
    );

    if (credentialResponse.status() !== 201) {
      const errorBody = await credentialResponse.text();
      console.log(`❌ Credential request failed for ${participantName}:`, errorBody);
    }
    expect(credentialResponse.status()).toBe(201);
    console.log(`✅ Compliance credential requested from issuer for ${participantName}`);

    // Step 5: Wait for credential to be issued (attestation verification happens async)
    console.log(`⏳ Waiting for credential issuance for ${participantName} (attestation verification)...`);
    
    let credentialData;
    for (let i = 0; i < 15; i++) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const statusResponse = await request.get(
        `${identityUrl}/v1alpha/participants/${participantId}/credentials/request/${holderPid}`,
        {
          headers: { 'x-api-key': apiKey }
        }
      );

      if (statusResponse.status() !== 200) {
        continue;
      }

      credentialData = await statusResponse.json();
      
      if (credentialData.status === 'ISSUED') {
        console.log(`✅ Compliance credential issued successfully for ${participantName}`);
        return;
      } else if (credentialData.status === 'FAILED') {
        console.log(`❌ Credential issuance failed for ${participantName}`);
        console.log('   Full response:', JSON.stringify(credentialData, null, 2));
        break;
      }
      
      console.log(`   Status for ${participantName}: ${credentialData.status} (attempt ${i + 1}/15)`);
    }

    if (credentialData) {
      console.log(`⚠️ Final credential status for ${participantName}:`, credentialData.status);
      console.log('   Full response:', JSON.stringify(credentialData, null, 2));
    }
    
    expect(credentialData?.status).toBe('ISSUED');
  }

  /**
   * Deletes all IshareFrameworkComplianceCredential credentials for a participant.
   * Returns the number of credentials deleted.
   */
  async function deleteAllComplianceCredentials(
    request: any,
    identityUrl: string,
    participantId: string,
    apiKey: string
  ): Promise<number> {
    const credentialType = 'IshareFrameworkComplianceCredential';
    
    // Query all compliance credentials
    console.log(`   Querying ${credentialType} credentials...`);
    const queryResponse = await request.get(
      `${identityUrl}/v1alpha/participants/${participantId}/credentials?type=${credentialType}`,
      {
        headers: { 'x-api-key': apiKey }
      }
    );

    if (queryResponse.status() !== 200) {
      console.log('   ⚠️ Failed to query credentials:', await queryResponse.text());
      return 0;
    }

    const credentials = await queryResponse.json();
    const credentialList = credentials 
      ? (Array.isArray(credentials) ? credentials : [credentials])
      : [];
    
    if (credentialList.length === 0) {
      console.log('   ℹ️ No compliance credentials found to delete');
      return 0;
    }

    console.log(`   Found ${credentialList.length} compliance credential(s) to delete`);
    
    let deletedCount = 0;
    for (const credential of credentialList) {
      const credentialId = credential.id || credential['@id'];
      if (!credentialId) {
        console.log('   ⚠️ Credential has no ID, skipping');
        continue;
      }

      console.log(`   Deleting credential: ${credentialId}`);
      const deleteResponse = await request.delete(
        `${identityUrl}/v1alpha/participants/${participantId}/credentials/${credentialId}`,
        {
          headers: { 'x-api-key': apiKey }
        }
      );

      if (deleteResponse.status() === 204 || deleteResponse.status() === 200) {
        console.log(`   ✅ Deleted credential: ${credentialId}`);
        deletedCount++;
      } else {
        const errorBody = await deleteResponse.text();
        console.log(`   ⚠️ Failed to delete credential ${credentialId}: ${deleteResponse.status()} - ${errorBody}`);
      }
    }

    return deletedCount;
  }

  /**
   * Checks if a specific asset is visible in the catalog.
   * Returns true if the asset is found, false otherwise.
   */
  async function checkAssetVisibilityInCatalog(
    request: any,
    consumerBaseUrl: string,
    assetId: string
  ): Promise<boolean> {
    const catalogRequestData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/"
      },
      "counterPartyAddress": "https://pa0.test/api/dsp",
      "counterPartyId": "did:web:pa0.test",
      "protocol": "dataspace-protocol-http"
    };

    const response = await request.post(`${consumerBaseUrl}/v3/catalog/request`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: catalogRequestData
    });

    if (response.status() !== 200) {
      console.log('   ⚠️ Catalog request failed:', await response.text());
      return false;
    }

    const catalog = await response.json();
    
    // Handle case where no datasets are returned
    if (!catalog['dcat:dataset']) {
      console.log('   ℹ️ No datasets in catalog');
      return false;
    }

    const datasets = Array.isArray(catalog['dcat:dataset'])
      ? catalog['dcat:dataset']
      : [catalog['dcat:dataset']];

    console.log(`   Found ${datasets.length} dataset(s) in catalog`);
    console.log('   Available assets:', datasets.map((ds: any) => ds['@id']).join(', '));

    const matchingDataset = datasets.find((ds: any) => ds['@id'] === assetId);
    return matchingDataset !== undefined;
  }

  /**
   * Verifies that the compliance credential can be retrieved via the credentials API.
   * Tests query all credentials, query by type, and get by ID endpoints.
   */
  async function verifyCredentialRetrieval(request: any) {
    const pa1IdentityUrl = 'https://pa1.test/api/identity';
    const credentialType = 'IshareFrameworkComplianceCredential';

    console.log('🔍 Verifying credential retrieval via API...');

    // Step 1: Query all stored credentials (without type filter)
    console.log('   Querying all stored credentials...');
    const allCredentialsResponse = await request.get(
      `${pa1IdentityUrl}/v1alpha/participants/cGEx/credentials`,
      {
        headers: { 'x-api-key': pa1ApiKey }
      }
    );

    expect(allCredentialsResponse.status()).toBe(200);
    const allCredentials = await allCredentialsResponse.json();
    
    const allCredentialsList = allCredentials 
      ? (Array.isArray(allCredentials) ? allCredentials : [allCredentials])
      : [];
    console.log(`   ✅ Found ${allCredentialsList.length} total credential(s)`);
    
    // Verify that the compliance credential is in the list
    const hasComplianceCredential = allCredentialsList.some((cred: any) => {
      const vc = cred.verifiableCredential;
      if (vc) {
        const types = Array.isArray(vc.credential?.type) ? vc.credential.type : [vc.credential?.type];
        return types.some((t: string) => t && t.includes(credentialType));
      }
      return false;
    });
    
    if (hasComplianceCredential) {
      console.log('   ✅ Compliance credential found in all credentials list');
    } else {
      console.log('   ⚠️ Compliance credential not found in all credentials list');
    }

    // Step 2: Query credentials by type
    console.log(`   Querying credentials by type: ${credentialType}`);
    const queryResponse = await request.get(
      `${pa1IdentityUrl}/v1alpha/participants/cGEx/credentials?type=${credentialType}`,
      {
        headers: { 'x-api-key': pa1ApiKey }
      }
    );

    expect(queryResponse.status()).toBe(200);
    const credentials = await queryResponse.json();
    
    // Credentials should be returned as an array or single object
    const credentialList = credentials 
      ? (Array.isArray(credentials) ? credentials : [credentials])
      : [];
    expect(credentialList.length).toBeGreaterThan(0);
    console.log(`   ✅ Found ${credentialList.length} compliance credential(s)`);

    // Step 3: Get a specific credential by ID
    const firstCredential = credentialList[0];
    const credentialId = firstCredential.id || firstCredential['@id'];
    
    if (credentialId) {
      console.log(`   Retrieving credential by ID: ${credentialId}`);
      const getResponse = await request.get(
        `${pa1IdentityUrl}/v1alpha/participants/cGEx/credentials/${credentialId}`,
        {
          headers: { 'x-api-key': pa1ApiKey }
        }
      );

      expect(getResponse.status()).toBe(200);
      const credential = await getResponse.json();
      expect(credential.id || credential['@id']).toBe(credentialId);
      console.log('   ✅ Credential retrieved successfully by ID');
      
      // Verify credential contains expected type
      const vc = credential.verifiableCredential;
      if (vc) {
        const types = Array.isArray(vc.credential?.type) ? vc.credential.type : [vc.credential?.type];
        const hasComplianceType = types.some((t: string) => t && t.includes(credentialType));
        if (hasComplianceType) {
          console.log('   ✅ Credential type verified');
        } else {
          console.log('   ⚠️ Credential type structure:', JSON.stringify(vc.credential?.type, null, 2));
        }
      }
    } else {
      console.log('   ⚠️ Could not extract credential ID for individual retrieval test');
    }
  }

  async function createTestAsset(request: any, assetId: string) {
    const assetData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/"
      },
      "@id": assetId,
      "properties": {
        "name": "Compliance Credential Policy Test Asset",
        "description": "Asset for testing iSHARE Framework Compliance Credential policy"
      },
      "dataAddress": {
        "type": "HttpData",
        "name": "TestComplianceData",
        "baseUrl": "https://httpbin.org/json"
      }
    };

    const response = await request.post(`${pa0BaseUrl}/v3/assets`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: assetData
    });

    expect(response.status()).toBe(200);
    console.log('✅ Asset created on PA0');
  }

  /**
   * Ensures a reusable public access policy exists for catalog requests.
   */
  async function ensurePublicAccessPolicy(request: any) {
    const policyData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
        "odrl": "http://www.w3.org/ns/odrl/2/"
      },
      "@id": publicAccessPolicyId,
      "@type": "PolicyDefinition",
      "policy": {
        "@type": "odrl:Set",
        "odrl:permission": {
          "odrl:action": {
            "@id": "odrl:use"
          }
        }
      }
    };

    const response = await request.post(`${pa0BaseUrl}/v3/policydefinitions`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: policyData
    });

    // 200 = created, 409 = already exists (both are fine)
    if (response.status() !== 200 && response.status() !== 409) {
      const errorBody = await response.text();
      console.log('❌ Public access policy creation failed:', errorBody);
      expect(response.status()).toBe(200);
    }
  }

  /**
   * Creates an open/permissive contract policy (no constraints).
   * Used when the compliance check is done via access policy.
   */
  async function createOpenContractPolicy(request: any, policyId: string) {
    const policyData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
        "odrl": "http://www.w3.org/ns/odrl/2/"
      },
      "@id": policyId,
      "@type": "PolicyDefinition",
      "policy": {
        "@type": "odrl:Set",
        "odrl:permission": {
          "odrl:action": {
            "@id": "odrl:use"
          }
        }
      }
    };

    const response = await request.post(`${pa0BaseUrl}/v3/policydefinitions`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: policyData
    });

    // 200 = created, 409 = already exists (both are fine)
    if (response.status() !== 200 && response.status() !== 409) {
      const errorBody = await response.text();
      console.log('❌ Open contract policy creation failed:', errorBody);
      expect(response.status()).toBe(200);
    }
    console.log('✅ Open contract policy created on PA0');
  }

  /**
   * Creates a policy with IshareFrameworkComplianceCredential constraint.
   * Pattern: IshareFrameworkComplianceCredential eq active
   */
  async function createComplianceCredentialPolicy(request: any, policyId: string) {
    const policyData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
        "odrl": "http://www.w3.org/ns/odrl/2/"
      },
      "@id": policyId,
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
    };

    const response = await request.post(`${pa0BaseUrl}/v3/policydefinitions`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: policyData
    });

    if (response.status() !== 200) {
      const errorBody = await response.text();
      console.log('❌ Policy creation failed:', errorBody);
    }

    expect(response.status()).toBe(200);
    console.log('✅ Compliance credential policy created on PA0');
    console.log('   Constraint: IshareFrameworkComplianceCredential EQ active');
  }

  async function createContractDefinition(
    request: any,
    contractDefinitionId: string,
    accessPolicyId: string,
    contractPolicyId: string
  ) {
    const contractDefinitionData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/"
      },
      "@id": contractDefinitionId,
      "accessPolicyId": accessPolicyId,
      "contractPolicyId": contractPolicyId,
      "assetsSelector": []
    };

    const response = await request.post(`${pa0BaseUrl}/v3/contractdefinitions`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: contractDefinitionData
    });

    expect(response.status()).toBe(200);
    console.log('✅ Contract definition created on PA0');
  }

  /**
   * Creates a contract definition with a specific asset selector.
   * Used for testing access policies where we want to target a specific asset.
   */
  async function createContractDefinitionWithAccessPolicy(
    request: any,
    contractDefinitionId: string,
    accessPolicyId: string,
    contractPolicyId: string,
    assetId: string
  ) {
    const contractDefinitionData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/"
      },
      "@id": contractDefinitionId,
      "accessPolicyId": accessPolicyId,
      "contractPolicyId": contractPolicyId,
      "assetsSelector": [
        {
          "operandLeft": "https://w3id.org/edc/v0.0.1/ns/id",
          "operator": "=",
          "operandRight": assetId
        }
      ]
    };

    const response = await request.post(`${pa0BaseUrl}/v3/contractdefinitions`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: contractDefinitionData
    });

    expect(response.status()).toBe(200);
    console.log('✅ Contract definition with access policy created on PA0');
    console.log(`   Access Policy: ${accessPolicyId} (compliance credential check)`);
    console.log(`   Contract Policy: ${contractPolicyId}`);
    console.log(`   Asset Selector: ${assetId}`);
  }

  async function getCatalog(request: any, consumerBaseUrl: string, expectedAssetId?: string) {
    const catalogRequestData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/"
      },
      "counterPartyAddress": "https://pa0.test/api/dsp",
      "counterPartyId": "did:web:pa0.test",
      "protocol": "dataspace-protocol-http"
    };

    const response = await request.post(`${consumerBaseUrl}/v3/catalog/request`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: catalogRequestData
    });

    expect(response.status()).toBe(200);
    const catalog = await response.json();
    expect(catalog['dcat:dataset']).toBeDefined();

    const datasets = Array.isArray(catalog['dcat:dataset'])
      ? catalog['dcat:dataset']
      : [catalog['dcat:dataset']];

    expect(datasets.length).toBeGreaterThan(0);
    console.log('✅ Catalog retrieved from PA0');

    if (!expectedAssetId) {
      return datasets[0];
    }

    const matchingDataset = datasets.find((ds: any) => ds['@id'] === expectedAssetId);
    if (!matchingDataset) {
      console.log('❌ Catalog datasets:', JSON.stringify(datasets, null, 2));
      throw new Error(`Dataset for asset ${expectedAssetId} not found in catalog`);
    }

    return matchingDataset;
  }

  /**
   * Gets catalog and expects to find a specific asset.
   * Used for access policy tests where visibility is the main concern.
   */
  async function getCatalogExpectingAsset(request: any, consumerBaseUrl: string, expectedAssetId: string) {
    const catalogRequestData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/"
      },
      "counterPartyAddress": "https://pa0.test/api/dsp",
      "counterPartyId": "did:web:pa0.test",
      "protocol": "dataspace-protocol-http"
    };

    const response = await request.post(`${consumerBaseUrl}/v3/catalog/request`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: catalogRequestData
    });

    expect(response.status()).toBe(200);
    const catalog = await response.json();
    
    // Handle case where no datasets are returned
    if (!catalog['dcat:dataset']) {
      console.log('❌ No datasets in catalog');
      throw new Error(`Asset ${expectedAssetId} not visible - catalog has no datasets`);
    }

    const datasets = Array.isArray(catalog['dcat:dataset'])
      ? catalog['dcat:dataset']
      : [catalog['dcat:dataset']];

    console.log(`   Found ${datasets.length} dataset(s) in catalog`);

    const matchingDataset = datasets.find((ds: any) => ds['@id'] === expectedAssetId);
    if (!matchingDataset) {
      console.log('   Available assets:', datasets.map((ds: any) => ds['@id']).join(', '));
      throw new Error(`Asset ${expectedAssetId} not visible in catalog (access policy may have rejected)`);
    }

    console.log('✅ Catalog retrieved and asset found');
    return matchingDataset;
  }

  function extractPolicyId(dataset: any): string {
    const hasPolicy = dataset["odrl:hasPolicy"];
    if (!hasPolicy) {
      throw new Error('No odrl:hasPolicy found in dataset');
    }

    const policies = Array.isArray(hasPolicy) ? hasPolicy : [hasPolicy];
    if (policies.length === 0) {
      throw new Error('No policies found in odrl:hasPolicy');
    }

    const firstPolicy = policies[0];
    if (!firstPolicy['@id']) {
      throw new Error('Policy does not have @id property');
    }

    return firstPolicy['@id'];
  }

  /**
   * Extracts and transforms the policy from the catalog to negotiation request format.
   */
  function extractPolicyForNegotiation(dataset: any) {
    const hasPolicy = dataset["odrl:hasPolicy"];
    if (!hasPolicy) {
      throw new Error('No odrl:hasPolicy found in dataset');
    }

    const policies = Array.isArray(hasPolicy) ? hasPolicy : [hasPolicy];
    const odrlPolicy = policies[0];

    const transformedPolicy: any = {
      "@type": "Offer",
      "@id": odrlPolicy['@id'],
      "assigner": odrlPolicy['odrl:assigner']?.['@id'] || odrlPolicy['odrl:assigner'] || "did:web:pa0.test",
      "permission": [],
      "prohibition": [],
      "obligation": [],
      "target": odrlPolicy['odrl:target'] || dataset['@id']
    };

    const odrlPermission = odrlPolicy['odrl:permission'];
    if (odrlPermission) {
      const permissions = Array.isArray(odrlPermission) ? odrlPermission : [odrlPermission];
      transformedPolicy.permission = permissions.map((perm: any) => {
        const transformed: any = {};
        
        if (perm['odrl:action']) {
          transformed.action = perm['odrl:action']['@id']?.replace('odrl:', '') || 
                              perm['odrl:action']?.replace('odrl:', '') || 
                              'use';
        }
        
        if (perm['odrl:constraint']) {
          const constraints = Array.isArray(perm['odrl:constraint']) ? perm['odrl:constraint'] : [perm['odrl:constraint']];
          transformed.constraint = constraints.length === 1 ? constraints[0] : constraints;
        }
        
        if (perm['odrl:target']) {
          transformed.target = perm['odrl:target'];
        }
        
        return transformed;
      });
    }

    return transformedPolicy;
  }

  function createNegotiationRequest(dataset: any, policyId: string) {
    const policy = extractPolicyForNegotiation(dataset);
    
    return {
      "@context": [
        "https://w3id.org/edc/connector/management/v0.0.1"
      ],
      "@type": "ContractRequest",
      "counterPartyAddress": "https://pa0.test/api/dsp",
      "counterPartyId": "did:web:pa0.test",
      "protocol": "dataspace-protocol-http",
      "policy": policy,
      "callbackAddresses": []
    };
  }

  async function initiateNegotiationAndWait(
    request: any,
    consumerBaseUrl: string,
    dataset: any,
    extractedPolicyId: string
  ) {
    const negotiationRequest = createNegotiationRequest(dataset, extractedPolicyId);

    const negotiationResponse = await request.post(`${consumerBaseUrl}/v3/contractnegotiations`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: negotiationRequest
    });

    expect(negotiationResponse.status()).toBe(200);
    const negotiation = await negotiationResponse.json();
    const negotiationId = negotiation['@id'];
    console.log('✅ Contract negotiation initiated');

    return await waitForNegotiationState(request, consumerBaseUrl, negotiationId);
  }

  async function waitForNegotiationState(
    request: any,
    consumerBaseUrl: string,
    negotiationId: string
  ) {
    let finalState = 'UNKNOWN';
    let agreementId: string | undefined;
    
    for (let i = 0; i < 30; i++) {
      await new Promise(resolve => setTimeout(resolve, 1000));

      const negotiationQueryRequest = {
        "@context": [
          "https://w3id.org/edc/connector/management/v0.0.1"
        ],
        "@type": "QuerySpec"
      };

      const negotiationStatusResponse = await request.post(`${consumerBaseUrl}/v3/contractnegotiations/request`, {
        headers: {
          'x-api-key': managementApiKey
        },
        data: negotiationQueryRequest
      });

      expect(negotiationStatusResponse.status()).toBe(200);
      const negotiations = await negotiationStatusResponse.json();

      const negotiationStatus = Array.isArray(negotiations)
        ? negotiations.find(n => n['@id'] === negotiationId)
        : negotiations;

      if (negotiationStatus) {
        finalState = negotiationStatus.state;
        
        if (negotiationStatus.state === 'FINALIZED') {
          agreementId = negotiationStatus.contractAgreementId;
          console.log('✅ Contract negotiation finalized');
          break;
        } else if (negotiationStatus.state === 'TERMINATED') {
          console.log('❌ Contract negotiation terminated');
          console.log(`   Error: ${negotiationStatus.errorDetail}`);
          break;
        }
        
        console.log(`   Negotiation state: ${negotiationStatus.state} (attempt ${i + 1}/30)`);
      }
    }

    return { state: finalState, agreementId };
  }

  async function initiateTransferAndWait(
    request: any,
    consumerBaseUrl: string,
    agreementId: string,
    assetId: string
  ) {
    const transferRequest = {
      "@context": [
        "https://w3id.org/edc/connector/management/v0.0.1"
      ],
      "@type": "TransferRequest",
      "counterPartyAddress": "https://pa0.test/api/dsp",
      "contractId": agreementId,
      "assetId": assetId,
      "protocol": "dataspace-protocol-http",
      "transferType": "HttpData-PULL",
      "dataDestination": {
        "type": "HttpProxy"
      }
    };

    const transferResponse = await request.post(`${consumerBaseUrl}/v3/transferprocesses`, {
      headers: {
        'content-type': 'application/json',
        'x-api-key': managementApiKey
      },
      data: transferRequest
    });

    expect(transferResponse.status()).toBe(200);
    const transfer = await transferResponse.json();
    const transferId = transfer['@id'];
    console.log('✅ Transfer process initiated');

    return await waitForTransferState(request, consumerBaseUrl, transferId);
  }

  async function waitForTransferState(
    request: any,
    consumerBaseUrl: string,
    transferId: string
  ) {
    let finalState = 'UNKNOWN';
    
    for (let i = 0; i < 60; i++) {
      await new Promise(resolve => setTimeout(resolve, 1000));

      const transferQueryRequest = {
        "@context": [
          "https://w3id.org/edc/connector/management/v0.0.1"
        ],
        "@type": "QuerySpec"
      };

      const transferStatusResponse = await request.post(`${consumerBaseUrl}/v3/transferprocesses/request`, {
        headers: {
          'x-api-key': managementApiKey
        },
        data: transferQueryRequest
      });

      expect(transferStatusResponse.status()).toBe(200);
      const transfers = await transferStatusResponse.json();

      const transferStatus = Array.isArray(transfers)
        ? transfers.find(t => t['@id'] === transferId)
        : transfers;

      if (transferStatus) {
        finalState = transferStatus.state;
        
        if (transferStatus.state === 'STARTED') {
          console.log('✅ Transfer process started');
          break;
        } else if (transferStatus.state === 'COMPLETED') {
          console.log('✅ Transfer process completed');
          break;
        } else if (transferStatus.state === 'TERMINATED') {
          console.log('❌ Transfer process terminated');
          console.log(`   Error: ${transferStatus.errorDetail}`);
          break;
        }
        
        console.log(`   Transfer state: ${transferStatus.state} (attempt ${i + 1}/60)`);
      }
    }

    return { state: finalState, transferId };
  }
});

