# iSHARE Credentials Directory

This directory contains iSHARE test credentials (private keys and certificates) for local development.

## ⚠️ Important Security Notes

- **NEVER commit real private keys to version control**
- This directory is listed in `.gitignore` to prevent accidental commits
- Credentials here are for **local development only**
- For production, use proper secret management (HashiCorp Vault, AWS Secrets Manager, etc.)

## Expected Directory Structure

```
resources/credentials/
├── pa0/
│   ├── private_key.pem     # PA0 iSHARE private key
│   └── pa0.crt            # PA0 iSHARE certificate
└── pa1/
    ├── private_key.pem     # PA1 iSHARE private key
    └── pa1.crt            # PA1 iSHARE certificate
```

## Automatic Vault Seeding

When you start the Docker Compose stack, the `vault-init` service automatically:

1. Waits for Vault to be healthy
2. Checks if credentials already exist in Vault
3. If credentials are found in this directory, seeds them into Vault using the aliases:
   - `pa0-ishare-test-key` (PA0 private key)
   - `pa0-ishare-test-cert` (PA0 certificate)
   - `pa1-ishare-test-key` (PA1 private key)
   - `pa1-ishare-test-cert` (PA1 certificate)

## Manual Seeding

If you prefer to seed credentials manually or have them in a different location:

```bash
# Seed PA0 credentials
./resources/scripts/seed-credentials.sh \
  --key pa0-ishare-test-key resources/credentials/pa0/private_key.pem \
  --cert pa0-ishare-test-cert resources/credentials/pa0/pa0.crt

# Seed PA1 credentials
./resources/scripts/seed-credentials.sh \
  --key pa1-ishare-test-key resources/credentials/pa1/private_key.pem \
  --cert pa1-ishare-test-cert resources/credentials/pa1/pa1.crt

# Or seed both at once
./resources/scripts/seed-credentials.sh \
  --key pa0-ishare-test-key resources/credentials/pa0/private_key.pem \
  --cert pa0-ishare-test-cert resources/credentials/pa0/pa0.crt \
  --key pa1-ishare-test-key resources/credentials/pa1/private_key.pem \
  --cert pa1-ishare-test-cert resources/credentials/pa1/pa1.crt
```

## Verify Credentials in Vault

```bash
./resources/scripts/seed-credentials.sh --verify-only
```

This will check if all expected credentials exist in Vault.

## Obtaining iSHARE Test Credentials

To obtain iSHARE test credentials:

1. Register for an iSHARE test account at [https://www.ishare.eu](https://www.ishare.eu)
2. Generate or request test certificates through the iSHARE test environment
3. Download your private key (`.pem` or `.key` format) and certificate (`.crt` or `.pem` format)
4. Place them in the appropriate directories as shown above

## Development Without Real Credentials

If you don't have real iSHARE credentials yet:

1. **PA0 (Provider)** - Registry is enabled, requires valid credentials
2. **PA1 (Consumer)** - Registry is disabled (`ishare.registry.enabled=false`), credentials are optional

For PA1, the application will skip Vault key loading since the registry is disabled (fixed in `IshareParticipantRegistryExtension`).

For PA0, you'll need actual iSHARE test credentials or the registry features won't work.

## Vault Dev Mode Behavior

**Important:** Vault runs in development mode with in-memory storage:
- Secrets are **ephemeral** and lost on Vault container restart
- The `vault-init` service automatically re-seeds credentials on startup
- This is intentional for development to avoid stale secrets

For production deployments, use Vault with persistent file/database storage.

