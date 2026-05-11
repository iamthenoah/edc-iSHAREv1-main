import { test, expect } from '@playwright/test';

test.describe('Version and DID Document API', () => {
  test('should get version from pa0', async ({ request }) => {
    const response = await request.get('https://pa0.test/api/version/v1/version');

    expect(response.status()).toBe(200);

    const versionData = await response.json();
    expect(versionData).toBeDefined();
    expect(typeof versionData).toBe('object');
  });

  test('should get version from pa1', async ({ request }) => {
    const response = await request.get('https://pa1.test/api/version/v1/version');

    expect(response.status()).toBe(200);

    const versionData = await response.json();
    expect(versionData).toBeDefined();
    expect(typeof versionData).toBe('object');
  });

  test('should get DID document from pa0', async ({ request }) => {
    const response = await request.get('https://pa0.test/did.json');

    expect(response.status()).toBe(200);

    const didDocument = await response.json();
    expect(didDocument).toBeDefined();
    expect(typeof didDocument).toBe('object');
    expect(didDocument['@context']).toBeDefined();
    expect(didDocument.id).toBe('did:web:pa0.test');

    // Check verification method structure
    expect(Array.isArray(didDocument.verificationMethod)).toBe(true);
    expect(didDocument.verificationMethod.length).toBeGreaterThan(0);

    const verificationMethod = didDocument.verificationMethod[0];
    expect(verificationMethod.type).toBe('JsonWebKey2020');
    expect(verificationMethod.controller).toBe('did:web:pa0.test');
    expect(verificationMethod.publicKeyJwk).toBeDefined();
    expect(verificationMethod.publicKeyJwk.kty).toBe('OKP');
    expect(verificationMethod.publicKeyJwk.crv).toBe('Ed25519');
    expect(verificationMethod.publicKeyJwk.x).toBeDefined();
  });

  test('should get DID document from pa1', async ({ request }) => {
    const response = await request.get('https://pa1.test/did.json');

    expect(response.status()).toBe(200);

    const didDocument = await response.json();
    expect(didDocument).toBeDefined();
    expect(typeof didDocument).toBe('object');
    expect(didDocument['@context']).toBeDefined();
    expect(didDocument.id).toBe('did:web:pa1.test');

    // Check verification method structure
    expect(Array.isArray(didDocument.verificationMethod)).toBe(true);
    expect(didDocument.verificationMethod.length).toBeGreaterThan(0);

    const verificationMethod = didDocument.verificationMethod[0];
    expect(verificationMethod.type).toBe('JsonWebKey2020');
    expect(verificationMethod.controller).toBe('did:web:pa1.test');
    expect(verificationMethod.publicKeyJwk).toBeDefined();
    expect(verificationMethod.publicKeyJwk.kty).toBe('OKP');
    expect(verificationMethod.publicKeyJwk.crv).toBe('Ed25519');
    expect(verificationMethod.publicKeyJwk.x).toBeDefined();
  });
});
