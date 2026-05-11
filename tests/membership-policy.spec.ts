import { test, expect } from '@playwright/test';
import { setupDevCredentials } from './fixtures/dev-credentials';

/**
 * Test suite for iSHARE hasDataspaceMembership constraint
 * 
 * Tests the new iSHARE vocabulary-based policy constraint:
 * - leftOperand: ishare:hasDataspaceMembership
 * - rightOperand: { "@value": "DSP.EU.iSHAREEDCDEV", "@type": "ishare:DataspaceId" }
 * 
 * Flow: PA1 retrieves catalog → PA1 initiates negotiation → PA0 evaluates membership → accept
 */
test.describe('iSHARE hasDataspaceMembership Constraint', () => {
  const pa0BaseUrl = 'https://pa0.test/api/management';
  const pa1BaseUrl = 'https://pa1.test/api/management';
  const managementApiKey = 'password';

  const publicAccessPolicyId = 'public-catalog-access-policy';

  test('should allow negotiation when participant has active dataspace membership', async ({ request }) => {
    const { testId } = await setupDevCredentials(request);
    
    console.log('🔐 Credentials setup completed');
    
    const assetId = `membership-test-asset-${testId}`;
    const contractPolicyId = `membership-contract-policy-${testId}`;
    const contractDefinitionId = `membership-contract-${testId}`;

    // Create test resources
    await createTestAsset(request, assetId);
    await ensurePublicAccessPolicy(request);
    await createDataspaceMembershipPolicy(request, contractPolicyId);
    await createContractDefinition(request, contractDefinitionId, publicAccessPolicyId, contractPolicyId);

    // Get catalog and initiate negotiation
    const dataset = await getCatalog(request, pa1BaseUrl, assetId);
    const extractedPolicyId = extractPolicyId(dataset);

    console.log('🔍 Initiating contract negotiation...');
    console.log('   🐛 PA0 will evaluate ishare:hasDataspaceMembership constraint');
    
    const result = await initiateNegotiationAndWait(request, pa1BaseUrl, dataset, extractedPolicyId);

    // Assert successful negotiation
    expect(result.state).toBe('FINALIZED');
    expect(result.agreementId).toBeDefined();
    
    console.log('🎉 hasDataspaceMembership constraint validated successfully!');
    console.log(`   ✓ Agreement ID: ${result.agreementId}`);
  });

  test('should allow negotiation when participant has accepted dataspace agreement', async ({ request }) => {
    const { testId } = await setupDevCredentials(request);
    
    console.log('🔐 Credentials setup completed');
    
    const assetId = `agreement-test-asset-${testId}`;
    const contractPolicyId = `agreement-contract-policy-${testId}`;
    const contractDefinitionId = `agreement-contract-${testId}`;

    // Create test resources
    await createTestAsset(request, assetId);
    await ensurePublicAccessPolicy(request);
    await createDataspaceAgreementPolicy(request, contractPolicyId);
    await createContractDefinition(request, contractDefinitionId, publicAccessPolicyId, contractPolicyId);

    // Get catalog and initiate negotiation
    const dataset = await getCatalog(request, pa1BaseUrl, assetId);
    const extractedPolicyId = extractPolicyId(dataset);

    console.log('🔍 Initiating contract negotiation...');
    console.log('   🐛 PA0 will evaluate ishare:hasDataspaceAgreement constraint');
    
    const result = await initiateNegotiationAndWaitForAgreement(request, pa1BaseUrl, dataset, extractedPolicyId);

    // Assert successful negotiation
    expect(result.state).toBe('FINALIZED');
    expect(result.agreementId).toBeDefined();
    
    console.log('🎉 hasDataspaceAgreement constraint validated successfully!');
    console.log(`   ✓ Agreement ID: ${result.agreementId}`);
  });

  test('should allow negotiation when participant has required role', async ({ request }) => {
    const { testId } = await setupDevCredentials(request);
    
    console.log('🔐 Credentials setup completed');
    
    const assetId = `role-test-asset-${testId}`;
    const contractPolicyId = `role-contract-policy-${testId}`;
    const contractDefinitionId = `role-contract-${testId}`;

    // Create test resources
    await createTestAsset(request, assetId);
    await ensurePublicAccessPolicy(request);
    await createRolePolicy(request, contractPolicyId);
    await createContractDefinition(request, contractDefinitionId, publicAccessPolicyId, contractPolicyId);

    // Get catalog and initiate negotiation
    const dataset = await getCatalog(request, pa1BaseUrl, assetId);
    const extractedPolicyId = extractPolicyId(dataset);

    console.log('🔍 Initiating contract negotiation...');
    console.log('   🐛 PA0 will evaluate ishare:hasRole constraint');
    
    const result = await initiateNegotiationAndWaitForRole(request, pa1BaseUrl, dataset, extractedPolicyId);

    // Assert successful negotiation
    expect(result.state).toBe('FINALIZED');
    expect(result.agreementId).toBeDefined();
    
    console.log('🎉 hasRole constraint validated successfully!');
    console.log(`   ✓ Agreement ID: ${result.agreementId}`);
  });

  test('should allow negotiation when participant satisfies all constraints (membership + agreement + role)', async ({ request }) => {
    const { testId } = await setupDevCredentials(request);
    
    console.log('🔐 Credentials setup completed');
    
    const assetId = `combined-test-asset-${testId}`;
    const contractPolicyId = `combined-contract-policy-${testId}`;
    const contractDefinitionId = `combined-contract-${testId}`;

    // Create test resources
    await createTestAsset(request, assetId);
    await ensurePublicAccessPolicy(request);
    await createCombinedPolicy(request, contractPolicyId);
    await createContractDefinition(request, contractDefinitionId, publicAccessPolicyId, contractPolicyId);

    // Get catalog and initiate negotiation
    const dataset = await getCatalog(request, pa1BaseUrl, assetId);
    const extractedPolicyId = extractPolicyId(dataset);

    console.log('🔍 Initiating contract negotiation...');
    console.log('   🐛 PA0 will evaluate ALL three constraints:');
    console.log('      - ishare:hasDataspaceMembership');
    console.log('      - ishare:hasDataspaceAgreement');
    console.log('      - ishare:hasRole');
    
    const result = await initiateNegotiationAndWaitForCombined(request, pa1BaseUrl, dataset, extractedPolicyId);

    // Assert successful negotiation
    expect(result.state).toBe('FINALIZED');
    expect(result.agreementId).toBeDefined();
    
    console.log('🎉 All combined constraints validated successfully!');
    console.log(`   ✓ Agreement ID: ${result.agreementId}`);
  });

  // Helper Functions

  async function createTestAsset(request: any, assetId: string) {
    const assetData = {
      "@context": {
        "@vocab": "https://w3id.org/edc/v0.0.1/ns/"
      },
      "@id": assetId,
      "properties": {
        "name": "Membership Policy Test Asset",
        "description": "Asset for testing iSHARE membership policy evaluation"
      },
      "dataAddress": {
        "type": "HttpData",
        "name": "TestMembershipData",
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
  }

  /**
   * Ensures a reusable public access policy exists for catalog requests.
   * Creates it if it doesn't exist, otherwise returns silently.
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
   * Creates a policy with ishare:hasDataspaceMembership constraint.
   * Uses the new iSHARE vocabulary with typed operands.
   */
  async function createDataspaceMembershipPolicy(request: any, policyId: string) {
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
    console.log('✅ Dataspace membership policy created on pa0');
    console.log('   Constraint: ishare:hasDataspaceMembership EQ DSP.EU.iSHAREEDCDEV');
  }

  /**
   * Creates a policy with ishare:hasDataspaceAgreement constraint.
   * Uses the new iSHARE vocabulary with typed operands.
   */
  async function createDataspaceAgreementPolicy(request: any, policyId: string) {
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
    console.log('✅ Dataspace agreement policy created on pa0');
    console.log('   Constraint: ishare:hasDataspaceAgreement EQ DSP.EU.iSHAREEDCDEV:TermsOfUse');
  }

  /**
   * Creates a policy with ishare:hasRole constraint.
   * Uses the new iSHARE vocabulary with typed operands.
   */
  async function createRolePolicy(request: any, policyId: string) {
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
            "odrl:leftOperand": "ishare:hasRole",
            "odrl:operator": {
              "@id": "odrl:eq"
            },
            "odrl:rightOperand": {
              "@value": "ServiceConsumer",
              "@type": "ishare:RoleId"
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
    console.log('✅ Role policy created on pa0');
    console.log('   Constraint: ishare:hasRole EQ ServiceConsumer');
  }

  /**
   * Creates a policy with all three constraints combined.
   * Tests that a participant must satisfy membership, agreement, AND role requirements.
   */
  async function createCombinedPolicy(request: any, policyId: string) {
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
    console.log('✅ Combined policy created on pa0');
    console.log('   Constraints:');
    console.log('     - ishare:hasDataspaceMembership EQ DSP.EU.iSHAREEDCDEV');
    console.log('     - ishare:hasDataspaceAgreement EQ DSP.EU.iSHAREEDCDEV:TermsOfUse');
    console.log('     - ishare:hasRole EQ ServiceConsumer');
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

  function createAgreementNegotiationRequest(dataset: any, policyId: string) {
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

  async function initiateNegotiationAndWaitForAgreement(
    request: any,
    consumerBaseUrl: string,
    dataset: any,
    extractedPolicyId: string
  ) {
    const negotiationRequest = createAgreementNegotiationRequest(dataset, extractedPolicyId);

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

  function createRoleNegotiationRequest(dataset: any, policyId: string) {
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

  async function initiateNegotiationAndWaitForRole(
    request: any,
    consumerBaseUrl: string,
    dataset: any,
    extractedPolicyId: string
  ) {
    const negotiationRequest = createRoleNegotiationRequest(dataset, extractedPolicyId);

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

  function createCombinedNegotiationRequest(dataset: any, policyId: string) {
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

  async function initiateNegotiationAndWaitForCombined(
    request: any,
    consumerBaseUrl: string,
    dataset: any,
    extractedPolicyId: string
  ) {
    const negotiationRequest = createCombinedNegotiationRequest(dataset, extractedPolicyId);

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
});