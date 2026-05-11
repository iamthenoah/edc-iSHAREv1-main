import { expect } from '@playwright/test';

export interface DevCredentialsSetup {
  testId: string;
  attestationId: string;
  credentialDefId: string;
  holderPid: string;
}

export async function setupDevCredentials(request: any): Promise<DevCredentialsSetup> {
  console.log('🔧 Setting up development credentials...');
  
  // API configuration
  const pa0IssuerUrl = 'https://pa0.test/api/issueradmin';
  const pa0IdentityUrl = 'https://pa0.test/api/identity';
  const pa1IdentityUrl = 'https://pa1.test/api/identity';
  const pa0ApiKey = 'cGEw.c3VwZXItc2VjcmV0LWtleQo=';
  const pa1ApiKey = 'cGEx.c3VwZXItc2VjcmV0LWtleQo=';

  const testId = Date.now().toString();
  const attestationId = `attestation-def-${testId}`;
  const credentialDefId = 'membership-credential-def-id';
  const holderPid = 'credential-request-1';

  console.log('🔍 Checking if credentials are already issued...');

  try {
    const pa0StatusResponse = await request.get(`${pa0IdentityUrl}/v1alpha/participants/cGEw/credentials/request/${holderPid}`, {
      headers: {
        'x-api-key': pa0ApiKey
      }
    });

    const pa1StatusResponse = await request.get(`${pa1IdentityUrl}/v1alpha/participants/cGEx/credentials/request/${holderPid}`, {
      headers: {
        'x-api-key': pa1ApiKey
      }
    });

    if (pa0StatusResponse.status() === 200 && pa1StatusResponse.status() === 200) {
      const pa0CredentialData = await pa0StatusResponse.json();
      const pa1CredentialData = await pa1StatusResponse.json();

      if (pa0CredentialData.status === 'ISSUED' && pa1CredentialData.status === 'ISSUED') {
        console.log('✅ Development credentials already issued for both participants, skipping setup');
        return {
          testId,
          attestationId: 'existing',
          credentialDefId,
          holderPid
        };
      } else {
        console.log(`ℹ️ Development credentials exist but not issued yet. PA0: ${pa0CredentialData.status}, PA1: ${pa1CredentialData.status}. Proceeding with setup...`);
      }
    }
  } catch (error) {
    console.log('ℹ️ Development credentials not found, proceeding with setup...');
  }

  console.log('📝 Creating attestation definition...');
  const attestationData = {
    attestationType: 'always-true',
    configuration: {
      alwaysTrue: true
    },
    id: attestationId
  };

  const attestationResponse = await request.post(`${pa0IssuerUrl}/v1alpha/participants/cGEw/attestations`, {
    headers: {
      'content-type': 'application/json',
      'x-api-key': pa0ApiKey
    },
    data: attestationData
  });

  expect(attestationResponse.status()).toBe(201);
  console.log('✅ Attestation definition created');

  console.log('📋 Creating credential definition...');
  const credentialDefData = {
    attestations: [attestationId],
    credentialType: 'MembershipCredential',
    id: credentialDefId,
    jsonSchema: '{}',
    jsonSchemaUrl: 'https://example.com/schema/membership-credential.json',
    validity: 100000000000,
    mappings: [
      {
        input: 'alwaysTrue',
        output: 'credentialSubject.alwaysTrue',
        required: 'true'
      }
    ],
    rules: [],
    format: 'VC1_0_JWT'
  };

  const createResponse = await request.post(`${pa0IssuerUrl}/v1alpha/participants/cGEw/credentialdefinitions`, {
    headers: {
      'content-type': 'application/json',
      'x-api-key': pa0ApiKey
    },
    data: credentialDefData
  });

  expect(createResponse.status()).toBe(201);
  console.log('✅ Credential definition created');

  console.log('👥 Creating participant holders...');

  const pa0ParticipantData = {
    did: 'did:web:pa0.test',
    holderId: 'did:web:pa0.test',
    name: 'PA0 Participant'
  };

  const pa0HolderResponse = await request.post(`${pa0IssuerUrl}/v1alpha/participants/cGEw/holders`, {
    headers: {
      'content-type': 'application/json',
      'x-api-key': pa0ApiKey
    },
    data: pa0ParticipantData
  });

  expect(pa0HolderResponse.status()).toBe(201);
  console.log('✅ PA0 holder created');

  const pa1ParticipantData = {
    did: 'did:web:pa1.test',
    holderId: 'did:web:pa1.test',
    name: 'PA1 Participant'
  };

  const pa1HolderResponse = await request.post(`${pa0IssuerUrl}/v1alpha/participants/cGEw/holders`, {
    headers: {
      'content-type': 'application/json',
      'x-api-key': pa0ApiKey
    },
    data: pa1ParticipantData
  });

  expect(pa1HolderResponse.status()).toBe(201);
  console.log('✅ PA1 holder created');

  console.log('🎫 Requesting credentials...');

  const pa0CredentialRequestData = {
    issuerDid: 'did:web:pa0.test',
    holderPid,
    credentials: [
      {
        format: 'VC1_0_JWT',
        id: credentialDefId,
        type: 'MembershipCredential'
      }
    ]
  };

  const pa0CredentialResponse = await request.post(`${pa0IdentityUrl}/v1alpha/participants/cGEw/credentials/request`, {
    headers: {
      'content-type': 'application/json',
      'x-api-key': pa0ApiKey
    },
    data: pa0CredentialRequestData
  });

  expect(pa0CredentialResponse.status()).toBe(201);
  console.log('✅ PA0 credential requested');

  const pa1CredentialRequestData = {
    issuerDid: 'did:web:pa0.test',
    holderPid,
    credentials: [
      {
        format: 'VC1_0_JWT',
        id: credentialDefId,
        type: 'MembershipCredential'
      }
    ]
  };

  const pa1CredentialResponse = await request.post(`${pa1IdentityUrl}/v1alpha/participants/cGEx/credentials/request`, {
    headers: {
      'content-type': 'application/json',
      'x-api-key': pa1ApiKey
    },
    data: pa1CredentialRequestData
  });

  expect(pa1CredentialResponse.status()).toBe(201);
  console.log('✅ PA1 credential requested');

  console.log('🔍 Checking credential request status...');

  await new Promise(resolve => setTimeout(resolve, 3000));

  const pa0StatusResponse = await request.get(`${pa0IdentityUrl}/v1alpha/participants/cGEw/credentials/request/${holderPid}`, {
    headers: {
      'x-api-key': pa0ApiKey
    }
  });

  expect(pa0StatusResponse.status()).toBe(200);
  const pa0CredentialData = await pa0StatusResponse.json();
  expect(pa0CredentialData.status).toBe('ISSUED');
  console.log('✅ PA0 credential status checked - ISSUED');

  const pa1StatusResponse = await request.get(`${pa1IdentityUrl}/v1alpha/participants/cGEx/credentials/request/${holderPid}`, {
    headers: {
      'x-api-key': pa1ApiKey
    }
  });

  expect(pa1StatusResponse.status()).toBe(200);
  const pa1CredentialData = await pa1StatusResponse.json();
  expect(pa1CredentialData.status).toBe('ISSUED');
  console.log('✅ PA1 credential status checked - ISSUED');

  console.log('🎉 Development credentials setup completed!');

  return {
    testId,
    attestationId,
    credentialDefId,
    holderPid
  };
}

