# iSHARE EDC Data Space

A Minimal Viable Data Space (MVDS) based on Eclipse Dataspace Components (EDC) and iSHARE Trust Framework. This setup provides two participant agents (provider and consumer) connected to an iSHARE Participant and Authorization Registry.

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Java 18
- Node.js 24

### 1. Setup iSHARE Credentials

Place your iSHARE credentials in the credential directories:

```
resources/credentials/
├── pa0/
│   ├── private_key.pem
│   └── pa0.crt
└── pa1/
    ├── private_key.pem
    └── pa1.crt
```

> **Note**: Credentials are automatically loaded into Vault on startup. Ensure certificates are registered with iSHARE. To obtain test certificates, request them from the [iSHARE Test Certificate Authority](https://dev.ishare.eu/version-2.1/introduction/getting-started/test-certificates). The certificate must be onboarded in the iSHARE Participant Registry, and the "also known as" identifier for the party must be set according to the participant agent identifier (e.g., `did:web:pa0.test` for PA0, `did:web:pa1.test` for PA1).

**Participant Configuration:**

The participant agents are configured via properties files:
- **PA0**: `resources/configurations/pa0-configuration.properties`
- **PA1**: `resources/configurations/pa1-configuration.properties`

Key iSHARE properties to configure:
```properties
# Your iSHARE party ID (must match your certificate registration)
ishare.registry.client.id=EU.EORI.YOURPARTYID

# Participant identifier (DID format, must match "also known as" in registry)
ishare.registry.participant.id=did:web:pa0.test
```

For detailed configuration options including Authorization Registry settings, see [iSHARE Extension Setup](docs/ishare-extension-setup.md).

### 2. Setup Local Hostnames

```bash
# Run the automated setup script
./resources/scripts/setup-hosts.sh
```

This adds the required hostnames (`pa0.test`, `pa1.test`, `console.pa1.test`) to your `/etc/hosts` file.

### 3. Start the Data Space

```bash
# Build and start all services
./gradlew build -x test && docker-compose up --build -d
```

### 4. Trust HTTPS Certificate (One-time)

After first startup, trust the Caddy root certificate:

```bash
# Extract Caddy's root certificate
docker cp $(docker compose ps -q caddy):/data/caddy/pki/authorities/local/root.crt ./rootCA.crt

# Trust the certificate (macOS)
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain rootCA.crt

# Trust the certificate (Linux)
sudo cp rootCA.crt /usr/local/share/ca-certificates/
sudo chmod 0644 /usr/local/share/ca-certificates/rootCA.crt
sudo update-ca-certificates

# Restart services
docker-compose restart
```

### 5. Access the Services

- **PA0 (Provider)**: `https://pa0.test`
- **PA1 (Consumer)**: `https://pa1.test`
- **Credential Issuer**: `https://issuer.test`
- **Management Console**: `https://console.pa1.test`
- **Onboarding Portal**: `https://onboarding.test`

> **Tip**: Monitor startup with `docker-compose logs -f pa0 pa1 edc-init`. Look for "Caddy CA certificate imported successfully".

## 🎨 Management Console

Web UI at `https://console.pa1.test` for browsing catalog, negotiating contracts, managing transfers, and viewing/requesting Verifiable Credentials.

## 🎫 Credential Issuer

The issuer (`issuer.test`) issues **iSHARE Framework Compliance Credentials** after verifying participant status in the registry. Some demo assets require this credential (marked with 🎫 in catalog).

## 🤖 Automatic Initialization

On first startup, the `edc-init` container automatically:

1. **Seeds Credentials** - Loads iSHARE certificates into Vault
2. **Waits for Services** - Ensures PA0 and PA1 are healthy
3. **Sets up Credentials** - Creates attestations and issues credentials
4. **Seeds Demo Assets** - Loads 9 FHIR demo assets with policy variations

**Monitor progress:**
```bash
docker-compose logs -f edc-init
```

**Skip demo assets (production mode):**
```bash
SKIP_DEMO_SEED=true docker-compose up --build -d
```

> All initialization scripts are idempotent and located in `resources/scripts/init/`. See [DEV README.md](DEV%20README.md) for manual execution details.

## 📚 What's Included

- **Participant Agents (PA0, PA1)**: EDC connectors with iSHARE extensions
- **Credential Issuer**: Issues iSHARE Framework Compliance Credentials
- **iSHARE Integration**: Participant Registry and Authorization Registry clients
- **OAuth2 Client Assertion**: Automated iSHARE authentication
- **Policy Enforcement**: iSHARE-compliant policy evaluation with credential constraints
- **Management Console**: Web UI for catalog, transfers, and credential management
- **Onboarding Portal**: Organization registration and dataspace membership

## 🔧 Development

For local development, testing, debugging, and contribution guidelines, see [DEV README.md](DEV%20README.md).

## 📖 Additional Resources

- [Eclipse EDC Documentation](https://eclipse-edc.github.io/documentation/)
- [iSHARE Framework](https://ishareworks.atlassian.net/wiki/spaces/IS/overview)
- [Project Documentation](docs/)

## 🚧 Work in Progress

**Credential Issuing**: Fully functional and can be tested via the Management Console at `https://console.pa1.test`. Demo assets requiring the `IshareFrameworkComplianceCredential` are automatically seeded on startup (see `resources/scripts/init/33-seed-compliance-demo-assets.sh`).

**Onboarding Portal**: A demo onboarding application is available under `ui/onboarding-portal`, but it is currently a work in progress. The onboarding portal does not affect credential issuing at the moment—credentials are issued based on participant status in the participant registry.

## 📝 License

This project follows Eclipse EDC licensing terms.
