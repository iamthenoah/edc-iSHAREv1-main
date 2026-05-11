import { test, expect } from '@playwright/test';
import { setupDevCredentials } from './fixtures/dev-credentials';

/**
 * Test suite for iSHARE Authorization Registry constraints
 * 
 * Tests the new iSHARE vocabulary-based policy constraints:
 * - ishare:hasDelegationWithLicence - validates delegation evidence contains required licence
 * - ishare:hasDelegationFromRegistry - validates delegation evidence is from expected AR
 * 
 * These constraints are evaluated during the transfer process phase (not contract negotiation).
 * Flow: PA1 negotiates contract → PA1 initiates transfer → PA0 evaluates authorization → transfer starts
 */
test.describe('iSHARE Authorization Registry Constraints', () => {
  const pa0BaseUrl = 'https://pa0.test/api/management';
  const pa1BaseUrl = 'https://pa1.test/api/management';
  const managementApiKey = 'password';

  const publicAccessPolicyId = 'public-catalog-access-policy';

  test('should allow transfer when delegation evidence contains required licence', async ({ request }) => {
    const { testId } = await setupDevCredentials(request);
    
    console.log('🔐 Credentials setup completed');
    
    const assetId = `diagnostic-report-test-asset-${testId}`;
    const contractPolicyId = `licence-contract-policy-${testId}`;
    const accessPolicyId = `licence-access-policy-${testId}`;
    const contractDefinitionId = `licence-contract-${testId}`;

    // Create test resources
    await createTestAsset(request, assetId);
    await ensurePublicAccessPolicy(request);
    await createPublicContractPolicy(request, contractPolicyId);
    await createLicenceAuthorizationPolicy(request, accessPolicyId);
    await createContractDefinition(request, contractDefinitionId, contractPolicyId, accessPolicyId);

    // Get catalog and negotiate contract
    const dataset = await getCatalog(request, pa1BaseUrl, assetId);
    const extractedPolicyId = extractPolicyId(dataset);
    
    console.log('🔍 Initiating contract negotiation...');
    const negotiationResult = await initiateNegotiationAndWait(request, pa1BaseUrl, dataset, extractedPolicyId);
    
    expect(negotiationResult.state).toBe('FINALIZED');
    expect(negotiationResult.agreementId).toBeDefined();
    console.log(`✅ Contract negotiation finalized with agreement: ${negotiationResult.agreementId}`);

    // Initiate transfer
    console.log('🚀 Initiating transfer process...');
    console.log('   🐛 PA0 will evaluate ishare:hasDelegationWithLicence constraint');
    
    const transferResult = await initiateTransferAndWait(request, pa1BaseUrl, negotiationResult.agreementId!, assetId);

    // Assert successful transfer
    expect(transferResult.state).toBe('STARTED');
    
    console.log('🎉 hasDelegationWithLicence constraint validated successfully!');
    console.log(`   ✓ Transfer ID: ${transferResult.transferId}`);
  });

  test('should allow transfer when delegation evidence is from expected registry', async ({ request }) => {
    const { testId } = await setupDevCredentials(request);
    
    console.log('🔐 Credentials setup completed');
    
    const assetId = `registry-test-asset-${testId}`;
    const contractPolicyId = `registry-contract-policy-${testId}`;
    const accessPolicyId = `registry-access-policy-${testId}`;
    const contractDefinitionId = `registry-contract-${testId}`;

    // Create test resources
    await createTestAsset(request, assetId);
    await ensurePublicAccessPolicy(request);
    await createPublicContractPolicy(request, contractPolicyId);
    await createRegistryAuthorizationPolicy(request, accessPolicyId);
    await createContractDefinition(request, contractDefinitionId, contractPolicyId, accessPolicyId);

    // Get catalog and negotiate contract
    const dataset = await getCatalog(request, pa1BaseUrl, assetId);
    const extractedPolicyId = extractPolicyId(dataset);
    
    console.log('🔍 Initiating contract negotiation...');
    const negotiationResult = await initiateRegistryNegotiationAndWait(request, pa1BaseUrl, dataset, extractedPolicyId);
    
    expect(negotiationResult.state).toBe('FINALIZED');
    expect(negotiationResult.agreementId).toBeDefined();
    console.log(`✅ Contract negotiation finalized with agreement: ${negotiationResult.agreementId}`);

    // Initiate transfer
    console.log('🚀 Initiating transfer process...');
    console.log('   🐛 PA0 will evaluate ishare:hasDelegationFromRegistry constraint');
    
    const transferResult = await initiateTransferAndWait(request, pa1BaseUrl, negotiationResult.agreementId!, assetId);

    // Assert successful transfer
    expect(transferResult.state).toBe('STARTED');
    
    console.log('🎉 hasDelegationFromRegistry constraint validated successfully!');
    console.log(`   ✓ Transfer ID: ${transferResult.transferId}`);
  });

  test('should allow transfer when delegation evidence satisfies both licence and registry constraints', async ({ request }) => {
    const { testId } = await setupDevCredentials(request);
    
    console.log('🔐 Credentials setup completed');
    
    const assetId = `combined-auth-test-asset-${testId}`;
    const contractPolicyId = `combined-auth-contract-policy-${testId}`;
    const accessPolicyId = `combined-auth-access-policy-${testId}`;
    const contractDefinitionId = `combined-auth-contract-${testId}`;

    // Create test resources
    await createTestAsset(request, assetId);
    await ensurePublicAccessPolicy(request);
    await createPublicContractPolicy(request, contractPolicyId);
    await createCombinedAuthorizationPolicy(request, accessPolicyId);
    await createContractDefinition(request, contractDefinitionId, contractPolicyId, accessPolicyId);

    // Get catalog and negotiate contract
    const dataset = await getCatalog(request, pa1BaseUrl, assetId);
    const extractedPolicyId = extractPolicyId(dataset);
    
    console.log('🔍 Initiating contract negotiation...');
    const negotiationResult = await initiateCombinedAuthNegotiationAndWait(request, pa1BaseUrl, dataset, extractedPolicyId);
    
    expect(negotiationResult.state).toBe('FINALIZED');
    expect(negotiationResult.agreementId).toBeDefined();
    console.log(`✅ Contract negotiation finalized with agreement: ${negotiationResult.agreementId}`);

    // Initiate transfer
    console.log('🚀 Initiating transfer process...');
    console.log('   🐛 PA0 will evaluate BOTH authorization constraints:');
    console.log('      - ishare:hasDelegationWithLicence');
    console.log('      - ishare:hasDelegationFromRegistry');
    
    const transferResult = await initiateTransferAndWait(request, pa1BaseUrl, negotiationResult.agreementId!, assetId);

    // Assert successful transfer
    expect(transferResult.state).toBe('STARTED');
    
    console.log('🎉 All combined authorization constraints validated successfully!');
    console.log(`   ✓ Transfer ID: ${transferResult.transferId}`);
  });

  // Helper Functions

  async function createTestAsset(request: any, assetId: string) {
    const assetData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
        "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
      },
      "@id": assetId,
      "properties": {
        "name": "Authorization Policy Test Asset",
        "description": "Asset for testing iSHARE authorization policy evaluation",
        "ishare:entitledParty": "EU.EORI.ATNEXYOTESTPA2",
        "ishare:resourceType": "fhir:DiagnosticReport",
        "ishare:resourceIdentifier": "RAD-2025-0042"
      },
      "dataAddress": {
        "type": "HttpData",
        "name": "TestAuthorizationData",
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
    console.log('✅ Asset created on pa0');
    console.log('   Properties:');
    console.log('     - ishare:entitledParty: EU.EORI.ATNEXYOTESTPA2');
    console.log('     - ishare:resourceType: fhir:DiagnosticReport');
    console.log('     - ishare:resourceIdentifier: RAD-2025-0042');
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

    if (response.status() !== 200 && response.status() !== 409) {
      const errorBody = await response.text();
      console.log('❌ Public access policy creation failed:', errorBody);
      expect(response.status()).toBe(200);
    }
  }

  /**
   * Creates a public contract policy (no constraints during negotiation).
   */
  async function createPublicContractPolicy(request: any, policyId: string) {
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

    expect(response.status()).toBe(200);
    console.log('✅ Public contract policy created on pa0');
  }

  /**
   * Creates an access policy with ishare:hasDelegationWithLicence constraint.
   * This is evaluated during the transfer process phase.
   */
  async function createLicenceAuthorizationPolicy(request: any, policyId: string) {
    const policyData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
        "odrl": "http://www.w3.org/ns/odrl/2/",
        "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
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
    console.log('✅ Licence authorization policy created on pa0');
    console.log('   Constraint: ishare:hasDelegationWithLicence EQ { @value: "https://licenses.ishare.eu/general/internal-use/1.0", @type: "ishare:LicenceId" }');
  }

  /**
   * Creates an access policy with ishare:hasDelegationFromRegistry constraint.
   */
  async function createRegistryAuthorizationPolicy(request: any, policyId: string) {
    const policyData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
        "odrl": "http://www.w3.org/ns/odrl/2/",
        "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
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
            "odrl:leftOperand": "ishare:hasDelegationFromRegistry",
            "odrl:operator": {
              "@id": "odrl:eq"
            },
            "odrl:rightOperand": {
              "@value": "EU.EORI.NL000000004",
              "@type": "ishare:RegistryId"
            }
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
    console.log('✅ Registry authorization policy created on pa0');
    console.log('   Constraint: ishare:hasDelegationFromRegistry EQ { @value: "EU.EORI.NL000000004", @type: "ishare:RegistryId" }');
  }

  /**
   * Creates an access policy with both authorization constraints.
   */
  async function createCombinedAuthorizationPolicy(request: any, policyId: string) {
    const policyData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/",
        "odrl": "http://www.w3.org/ns/odrl/2/",
        "ishare": "https://w3id.org/iSHAREScheme/v2.0.1/policy#"
      },
      "@id": policyId,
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
    console.log('✅ Combined authorization policy created on pa0');
    console.log('   Constraints:');
    console.log('     - ishare:hasDelegationWithLicence EQ { @value: "https://licenses.ishare.eu/general/internal-use/1.0", @type: "ishare:LicenceId" }');
    console.log('     - ishare:hasDelegationFromRegistry EQ { @value: "EU.EORI.NL000000004", @type: "ishare:RegistryId" }');
  }

  async function createContractDefinition(
    request: any,
    contractDefinitionId: string,
    contractPolicyId: string,
    accessPolicyId: string
  ) {
    const contractDefinitionData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/"
      },
      "@id": contractDefinitionId,
      "accessPolicyId": contractPolicyId,
      "contractPolicyId": accessPolicyId,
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
    console.log('✅ Contract definition created on pa0');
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
    console.log('✅ Catalog retrieved from pa0');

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
   * EDC requires the policy in the negotiation to exactly match what was offered.
   */
  function extractPolicyForNegotiation(dataset: any) {
    const hasPolicy = dataset["odrl:hasPolicy"];
    if (!hasPolicy) {
      throw new Error('No odrl:hasPolicy found in dataset');
    }

    const policies = Array.isArray(hasPolicy) ? hasPolicy : [hasPolicy];
    const odrlPolicy = policies[0];

    // Transform from ODRL format to management API format
    const transformedPolicy = {
      "@type": "Offer",
      "@id": odrlPolicy['@id'],
      "assigner": odrlPolicy['odrl:assigner']?.['@id'] || odrlPolicy['odrl:assigner'] || "did:web:pa0.test",
      "permission": [],
      "prohibition": [],
      "obligation": [],
      "target": odrlPolicy['odrl:target'] || dataset['@id']
    };

    // Transform permissions
    const odrlPermission = odrlPolicy['odrl:permission'];
    if (odrlPermission) {
      const permissions = Array.isArray(odrlPermission) ? odrlPermission : [odrlPermission];
      transformedPolicy.permission = permissions.map((perm: any) => {
        const transformed: any = {};
        
        // Transform action
        if (perm['odrl:action']) {
          transformed.action = perm['odrl:action']['@id']?.replace('odrl:', '') || 
                              perm['odrl:action']?.replace('odrl:', '') || 
                              'use';
        }
        
        // Transform constraint
        if (perm['odrl:constraint']) {
          const constraints = Array.isArray(perm['odrl:constraint']) ? perm['odrl:constraint'] : [perm['odrl:constraint']];
          transformed.constraint = constraints.length === 1 ? constraints[0] : constraints;
        }
        
        // Transform target if present in permission
        if (perm['odrl:target']) {
          transformed.target = perm['odrl:target'];
        }
        
        return transformed;
      });
    }

    return transformedPolicy;
  }

  function createLicenceNegotiationRequest(dataset: any, policyId: string) {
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

  function createRegistryNegotiationRequest(dataset: any, policyId: string) {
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

  function createCombinedAuthNegotiationRequest(dataset: any, policyId: string) {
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
    const negotiationRequest = createLicenceNegotiationRequest(dataset, extractedPolicyId);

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

  async function initiateRegistryNegotiationAndWait(
    request: any,
    consumerBaseUrl: string,
    dataset: any,
    extractedPolicyId: string
  ) {
    const negotiationRequest = createRegistryNegotiationRequest(dataset, extractedPolicyId);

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

  async function initiateCombinedAuthNegotiationAndWait(
    request: any,
    consumerBaseUrl: string,
    dataset: any,
    extractedPolicyId: string
  ) {
    const negotiationRequest = createCombinedAuthNegotiationRequest(dataset, extractedPolicyId);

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
    
    for (let i = 0; i < 30; i++) {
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
        } else if (transferStatus.state === 'TERMINATED') {
          console.log('❌ Transfer process terminated');
          console.log(`   Error: ${transferStatus.errorDetail}`);
          break;
        }
        
        console.log(`   Transfer state: ${transferStatus.state} (attempt ${i + 1}/30)`);
      }
    }

    return { state: finalState, transferId };
  }
});
