# Development Guide

This document contains detailed development information for the iSHARE EDC Data Space project.

## 📋 Table of Contents

- [Architecture Overview](#architecture-overview)
- [Local Development Setup](#local-development-setup)
- [Debug Configuration](#debug-configuration)
- [Building & Publishing](#building--publishing)
- [Testing](#testing)
- [Initialization Scripts](#initialization-scripts)
- [Code Quality](#code-quality)
- [Development Guidelines](#development-guidelines)
- [Known Issues](#known-issues)

## 🏗️ Architecture Overview

### Docker Compose Stack

The complete data space environment includes:

| Service | Purpose | URL |
|---------|---------|-----|
| **PA0** | Provider participant agent | `https://pa0.test` |
| **PA1** | Consumer participant agent | `https://pa1.test` |
| **Issuer** | Credential issuer service | `https://issuer.test` |
| **PA1 UI** | Management console for PA1 | `https://console.pa1.test` |
| **Onboarding Portal** | Organization onboarding (WIP) | `https://onboarding.test` |
| **Caddy** | Reverse proxy with automatic HTTPS | - |
| **Vault** | HashiCorp Vault for secrets management | `http://localhost:8200` |
| **edc-init** | Initialization container (runs once) | - |

### Key Components

- **EDC Runtime**: Eclipse Dataspace Components framework
- **iSHARE Extensions**: Participant Registry and Authorization Registry integration
- **Credential Issuer Extension**: Issues iSHARE Framework Compliance Credentials based on registry status
- **Credential Policies Extension**: Policy functions for compliance credential validation
- **OAuth2 Client Assertion**: Automated iSHARE authentication
- **Policy Engine**: iSHARE-compliant policy evaluation (membership, authorization, delegation, credentials)
- **Verifiable Credentials**: W3C VC support for participant attestations

## 🔧 Local Development Setup

### IDE Development (Without Docker)

For development without Docker, use the embedded runtime with local configuration:

```bash
# 1. Build the project
./gradlew build

# 2. Start HashiCorp Vault (required for local dev)
docker-compose up vault -d

# 3. Seed credentials into Vault
./resources/scripts/seed-credentials.sh \
  --key pa0-ishare-test-key resources/credentials/pa0/private_key.pem \
  --cert pa0-ishare-test-cert resources/credentials/pa0/pa0.crt

# 4. Run the EDC Runtime
java -jar runtimes/embedded/build/libs/embedded.jar \
  --config=resources/configurations/local-dev-configuration.properties
```

### Configuration Files

- **`local-dev-configuration.properties`**: IDE development (connects to Docker Vault)
- **`pa0-configuration.properties`**: PA0 (Provider) configuration for Docker Compose
- **`pa1-configuration.properties`**: PA1 (Consumer) configuration for Docker Compose
- **`issuer-configuration.properties`**: Credential Issuer configuration for Docker Compose

### IDE Setup (IntelliJ IDEA)

1. **Main Class**: `eu.ishare.edc.Runner`
2. **VM Options**: `-Dedc.fs.config=resources/configurations/local-dev-configuration.properties`
3. **Working Directory**: Project root
4. **Prerequisites**: Start Vault with `docker-compose up vault -d`

### Local Development Endpoints

When running locally via IDE (single participant agent):

- **Management API**: `http://localhost:8081/api/management`
- **Protocol DSP**: `http://localhost:8082/api/dsp`
- **Control API**: `http://localhost:8083/api/control`
- **Version API**: `http://localhost:8085/api/version`
- **DID Document**: `http://localhost:8086/did.json`
- **Credentials**: `http://localhost:8089/api/credentials`

### Docker Compose Endpoints

When running via Docker Compose:

**PA0 (Provider)**:
- Management API: `https://pa0.test/api/management`
- Protocol DSP: `https://pa0.test/api/dsp`
- Version: `https://pa0.test/api/version`
- DID: `https://pa0.test/did.json`

**PA1 (Consumer)**:
- Management API: `https://pa1.test/api/management`
- Protocol DSP: `https://pa1.test/api/dsp`
- Version: `https://pa1.test/api/version`
- DID: `https://pa1.test/did.json`
- Console UI: `https://console.pa1.test`

**Issuer (Credential Issuer)**:
- Management API: `https://issuer.test/api/management`
- Issuance API: `https://issuer.test/api/issuance`
- Issuer Admin API: `https://issuer.test/api/issueradmin`
- DID: `https://issuer.test/did.json`

**Onboarding Portal (WIP)**:
- Portal UI: `https://onboarding.test`

## 🐛 Debug Configuration

### Docker Compose Debug Mode

Enable debug mode for participant agents:

```bash
# Debug PA0 (Provider)
PA0_DEBUG_ENABLED=true docker-compose up

# Debug PA1 (Consumer)
PA1_DEBUG_ENABLED=true docker-compose up

# Debug both agents
PA0_DEBUG_ENABLED=true PA1_DEBUG_ENABLED=true docker-compose up
```

### Environment Variables

- `PA0_DEBUG_ENABLED`: Enable debug for PA0
- `PA1_DEBUG_ENABLED`: Enable debug for PA1
- `PA0_DEBUG_PORT`: Debug port for PA0 (default: 5005)
- `PA1_DEBUG_PORT`: Debug port for PA1 (default: 5006)

### IDE Debug Configuration

**IntelliJ IDEA**:
1. Run → Edit Configurations → Add New Configuration → Remote JVM Debug
2. Host: `localhost`
3. Port: `5005` (PA0) or `5006` (PA1)
4. Use module classpath: Select appropriate module

**VS Code** (`.vscode/launch.json`):

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "type": "java",
            "name": "Debug PA0",
            "request": "attach",
            "hostName": "localhost",
            "port": 5005
        },
        {
            "type": "java",
            "name": "Debug PA1",
            "request": "attach",
            "hostName": "localhost",
            "port": 5006
        }
    ]
}
```

## 🏗️ Building & Publishing

### Manual Build

```bash
# Build all modules
./gradlew build

# Build without tests
./gradlew build -x test

# Build runtime only
./gradlew :runtimes:embedded:build

# Clean build
./gradlew clean build
```

### Docker Image Build

```bash
# Build Docker image
./gradlew dockerize

# Build for ARM (Apple M1/M2)
./gradlew dockerize -Dplatform="linux/amd64"
```

### iSHARE Extensions

The project includes several extensions for iSHARE integration:

#### Participant Registry Extension (`ishare-participant-registry`)

Integrates with the iSHARE Participant Registry to verify membership and participant information:

- Queries participant registry for membership status, agreements, and roles
- Registers policy constraints: `ishare:hasDataspaceMembership`, `ishare:hasDataspaceAgreement`, `ishare:hasRole`
- Evaluates policies in both catalog and contract negotiation contexts
- Exposes REST API for querying participant information

For configuration, see [iSHARE Extension Setup](docs/ishare-extension-setup.md).

#### Authorization Registry Extension (`ishare-authorization-registry`)

Integrates with the iSHARE Authorization Registry for delegation evidence verification:

- Queries delegation evidence during transfer process
- Registers policy constraints: `ishare:hasDelegationWithLicence`, `ishare:hasDelegationFromRegistry`
- Creates and manages delegation policies
- Exposes REST API for delegation queries

For policy examples, see [iSHARE Policy Usage Guide](docs/ishare-policy-usage.md#transfer-process-policies).

#### Credential Issuer Extension (`ishare-credential-issuer`)

Issues **IshareFrameworkComplianceCredential** based on participant status in the iSHARE Participant Registry:

- Registers `ishare-framework-compliance` attestation type
- Queries registry to verify participant has active membership
- Issues credentials through the standard EDC issuance flow

#### Credential Policies Extension (`ishare-credential-policies`)

Validates compliance credentials during contract negotiations:

- Registers `IshareFrameworkComplianceCredential` policy constraint
- Evaluates credentials in contract negotiation context only (not catalog/access)
- Provides scope-to-criterion transformer for credential queries

For policy examples, see [iSHARE Policy Usage Guide](docs/ishare-policy-usage.md#credential-policies).

### Common Libraries (`extensions/common`)

Shared libraries used by iSHARE extensions:

#### OAuth Client Assertion Core (`oauth-client-assertion-core`)

Reusable OAuth2 client assertion library for iSHARE authentication:

- `ClientAssertionBuilder` - Creates signed JWT client assertions
- `TokenService` - Manages token requests and caching
- `JwtBuilder` - Constructs iSHARE-compliant JWTs with x5c headers
- `SignatureService` - Handles RSA signing operations

```java
var config = OauthConfig.builder()
    .clientId("EU.EORI.PARTICIPANT123")
    .audience("EU.EORI.REGISTRY456") 
    .tokenEndpoint("https://registry.isharetest.net/connect/token")
    .privateKey(privateKey)
    .build();

var clientAssertion = ClientAssertionBuilder.create().createClientAssertion(config);
```

#### iSHARE Core (`ishare-core`)

Common utilities and configuration classes:

- `VaultUtils` - Loads private keys and certificates from HashiCorp Vault
- `IshareBaseRegistryConfig` - Base configuration for registry integrations
- `IshareConfigResolver` - Resolves configuration from EDC settings

**Publishing to Maven Local**:

```bash
./gradlew :extensions:common:oauth-client-assertion-core:publishToMavenLocal
```

### Issuer Runtime (`runtimes/issuer`)

Dedicated credential issuer service that runs separately from participant agents:

```bash
# Build issuer runtime
./gradlew :runtimes:issuer:build

# Run with configuration
java -jar runtimes/issuer/build/libs/issuer.jar \
  --config=resources/configurations/issuer-configuration.properties
```

## 🧪 Testing

### End-to-End Tests (Playwright)

End-to-end tests verify the complete data space workflow including catalog browsing, contract negotiation, and data transfer.

```bash
# Install dependencies
npm install

# Run all tests
npm test

# Run with Playwright UI
npx playwright test --ui

# Run specific test
npx playwright test tests/data-transfer-e2e.spec.ts

# Run with browser UI (headed mode)
npm run test:headed

# View test report
npx playwright show-report
```

**Available test suites:**
- `data-transfer-e2e.spec.ts`: Complete data transfer workflow
- `authorization-policy.spec.ts`: Authorization policy evaluation
- `membership-policy.spec.ts`: Membership policy validation
- `compliance-credential-policy.spec.ts`: Compliance credential policy tests
- `version-and-did.spec.ts`: Version and DID endpoint tests

### Integration Tests (Java)

Integration tests require real iSHARE credentials to authenticate against iSHARE test endpoints.

#### Prerequisites

- Real iSHARE test credentials from the iSHARE test environment
- HashiCorp Vault running (`docker-compose up vault -d`)
- Credentials placed in `resources/credentials/` directory
- Private key must correspond to a certificate registered with iSHARE

#### Seeding Credentials for Integration Tests

```bash
# Store participant credentials in Vault
./resources/scripts/seed-credentials.sh \
  --key pa0-ishare-test-key resources/credentials/pa0/private_key.pem \
  --cert pa0-ishare-test-cert resources/credentials/pa0/pa0.crt

# Verify credentials are stored
./resources/scripts/seed-credentials.sh --verify-only
```

#### Running Integration Tests

```bash
# Run OAuth client assertion integration tests
./gradlew :extensions:common:oauth-client-assertion-core:integrationTest

# Run all tests including integration tests
./gradlew :extensions:common:oauth-client-assertion-core:test -Drun.integration.tests=true

# Run participant registry integration tests
./gradlew :extensions:ishare-participant-registry:integrationTest
```

> **Security Note**: Never commit real private keys to version control. The seed script loads them securely into Vault.

### Unit Tests

```bash
# Run all unit tests
./gradlew test

# Run tests for specific module
./gradlew :extensions:ishare-participant-registry:test

# Run with coverage
./gradlew test jacocoTestReport
```

## 🔄 Initialization Scripts

The unified initialization system is located in `resources/scripts/init/` and runs automatically via the `edc-init` container.

### Script Overview

| Script | Purpose | Order |
|--------|---------|-------|
| `00-init-vault.sh` | Seeds iSHARE certificates into Vault | 1st |
| `10-wait-for-services.sh` | Waits for PA0/PA1/Issuer health endpoints | 2nd |
| `15-init-issuer.sh` | Initializes issuer with credential definitions | 3rd |
| `20-init-edc-credentials.sh` | Creates attestations and issues credentials | 4th |
| `30-seed-demo-assets.sh` | Seeds public & dataspace member offers | 5th |
| `31-seed-uc-demo-assets.sh` | Seeds use-case (agreement) offers | 5th |
| `32-seed-de-demo-assets.sh` | Seeds delegation evidence offers | 5th |
| `33-seed-compliance-demo-assets.sh` | Seeds compliance credential offers | 5th |
| `init-orchestrator.sh` | Master script that runs all steps in order | - |

### Running Scripts Manually

All scripts are idempotent and can be run multiple times safely. They check existing state before making changes.

```bash
# Run the complete initialization sequence
docker-compose exec edc-init /scripts/init/init-orchestrator.sh

# Run individual scripts
docker-compose exec edc-init /scripts/init/00-init-vault.sh
docker-compose exec edc-init /scripts/init/10-wait-for-services.sh
docker-compose exec edc-init /scripts/init/20-init-edc-credentials.sh
docker-compose exec edc-init /scripts/init/30-seed-demo-assets.sh

# Re-seed demo assets only
docker-compose exec edc-init /scripts/init/30-seed-demo-assets.sh
```

### Environment Variables

- `SKIP_DEMO_SEED=true`: Skip demo asset seeding (production mode)
- `VAULT_ADDR`: Vault address (default: `http://vault:8200`)
- `PA0_MANAGEMENT_URL`: PA0 management API URL
- `PA1_MANAGEMENT_URL`: PA1 management API URL

## ✅ Code Quality

### Git Hooks Setup

Install git hooks for automated code quality checks:

```bash
# Install git hooks (run once after cloning)
./githooks/install.sh
```

The hooks will automatically:
- Format code with Spotless before commits
- Run Checkstyle validation
- Run full test suite before pushing
- Verify build integrity

**Bypass hooks when needed**:
- Skip pre-push: `git push --no-verify`
- Skip pre-commit: `git commit --no-verify`
- Temporarily disable: `SKIP_PRE_PUSH=true git push`

### Code Formatting

```bash
# Check formatting compliance
./gradlew spotlessCheck checkstyleMain

# Auto-fix formatting violations
./gradlew spotlessApply

# Run all checks (formatting + tests)
./gradlew check
```

### IDE Setup

**IntelliJ IDEA**:
- Project code style settings are configured automatically (`.idea/codeStyles/`)
- Format code: `Cmd+Alt+L` (Mac) or `Ctrl+Alt+L` (Windows/Linux)

**Other IDEs**:
- Use `.editorconfig` for basic formatting rules
- Ensures consistent formatting across all editors

## 🛠️ Development Guidelines

This project follows Eclipse EDC contribution standards:

### Code Style

- **Style Guide**: Google Java Style (enforced via Checkstyle)
- **Line Length**: Maximum 250 characters
- **Indentation**: 4 spaces (no tabs)
- **Encoding**: UTF-8

### Naming Conventions

- **Classes/Interfaces**: PascalCase (e.g., `ParticipantAgent`)
- **Methods/Variables**: camelCase (e.g., `processRequest`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_RETRY_COUNT`)
- **Packages**: lowercase with dots (e.g., `eu.ishare.edc.participant`)

### Commit Messages

Follow [Conventional Commits](https://eclipse-edc.github.io/documentation/for-contributors/guidelines/pr-etiquette/) format:

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `revert`

**Examples**:
- `feat(participant): add credential verification endpoint`
- `fix(registry): resolve null pointer in party lookup`
- `docs(readme): update installation instructions`

### Testing Guidelines

- **Unit Tests**: Test single classes in isolation, mock dependencies
- **Integration Tests**: Test component interactions, use `@IntegrationTest` tag
- **System Tests**: Test complete workflows, use `@EndToEndTest` tag
- Test method naming: `should_{expected_behavior}_when_{condition}`

### Logging Standards

- Use EDC's `Monitor` service for all logging
- Never use direct logging frameworks (slf4j, log4j, etc.)
- Log levels: SEVERE (errors), WARNING (recoverable), INFO (business events), DEBUG (detailed flow)
- Include relevant context (participant ID, transfer ID, etc.)
- Avoid logging sensitive information

### Documentation

- All public classes, interfaces, and methods must have JavaDoc
- Include `@param`, `@return`, `@throws` as appropriate
- Use `{@code}` for code references in documentation
- Keep comments up to date with code changes

## 📚 Additional Resources

### Eclipse EDC Documentation

- [Contribution Guidelines](https://eclipse-edc.github.io/documentation/for-contributors/guidelines/)
- [Style Guide](https://eclipse-edc.github.io/documentation/for-contributors/guidelines/styleguide/)
- [Testing Guidelines](https://eclipse-edc.github.io/documentation/for-contributors/testing/)
- [Logging Standards](https://eclipse-edc.github.io/documentation/for-contributors/logging/)

### Project Documentation

- [iSHARE Extension Setup](docs/ishare-extension-setup.md)
- [iSHARE Policy Usage Guide](docs/ishare-policy-usage.md)
- [iSHARE Participant API](docs/ishare-participant-api.md)
- [Policy Evaluation Design](docs/policy-evaluation-design.md)
- [Policy Refactor Design](docs/ishare-policy-refactor-design.md)
- [Init Scripts README](resources/scripts/init/README.md)

## 📝 Known Issues

- **@ComponentTest**: Test discovery not working properly
  - Required for DI system to work in tests
  - Workaround: Use `@IntegrationTest` or `@Test` tags

- **Pagination**: Non-filtered participant requests lack pagination
  - Affects large result sets from participant registry

- **Compliance Credential Access Policies**: Not supported
  - Compliance credentials can only be checked in contract policies, not access policies
  - This is by design due to credential scope limitations

## 🚧 Work in Progress

### Credential Issuing
- **Status**: Fully functional
- Issues `IshareFrameworkComplianceCredential` based on participant registry status
- Can be tested via Management Console at `https://console.pa1.test`
- Demo assets requiring compliance credentials are seeded automatically

### Onboarding Portal (`ui/onboarding-portal`)
- **Status**: Work in Progress
- Demo application for organization onboarding
- Currently does not affect credential issuing
- Credentials are issued independently through the issuer service

## 🎯 Todos

- [ ] CI/CD pipeline setup
- [ ] ParticipantContextSetupExtension should store/load generated keys in Vault
- [ ] Implement pagination for participant registry queries
- [ ] Fix @ComponentTest test discovery
- [ ] Complete onboarding portal integration with credential issuer

## 🤝 Contributing

### Contribution Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/amazing-feature`)
3. Follow the code style guidelines
4. Write tests for new functionality
5. Ensure all tests pass (`./gradlew check`)
6. Commit with conventional commit messages
7. Push to your branch
8. Open a Pull Request

For detailed contribution guidelines, see the [Eclipse EDC Contribution Guidelines](https://eclipse-edc.github.io/documentation/for-contributors/guidelines/).

### Before Submitting a PR

```bash
# Run full validation suite
./gradlew clean build check

# Format code
./gradlew spotlessApply

# Run all tests
./gradlew test
npm test
```

## 📝 Quick Reference

### Common Commands

```bash
# Start everything
./gradlew build -x test && docker-compose up --build -d

# View logs
docker-compose logs -f pa0 pa1 pa1-ui edc-init

# Restart services
docker-compose restart pa0 pa1

# Stop everything
docker-compose down

# Clean rebuild
docker-compose down -v && ./gradlew clean build && docker-compose up --build -d
```

### Useful Endpoints

```bash
# Check PA0 version
curl https://pa0.test/api/version

# Check PA1 version
curl https://pa1.test/api/version

# Check Issuer version
curl https://issuer.test/api/version

# Check PA0 DID document
curl https://pa0.test/did.json

# Check Issuer DID document
curl https://issuer.test/did.json

# Check Vault status
curl http://localhost:8200/v1/sys/health
```

## 🖥️ UI Applications

### Management Console (`ui/edc-ui`)

Web-based management interface for PA1:
- Browse catalog from PA0
- Negotiate contracts and manage transfers
- View and request Verifiable Credentials
- Check delegation evidence

**Location**: `https://console.pa1.test`

### Onboarding Portal (`ui/onboarding-portal`)

Demo application for organization onboarding (Work in Progress):
- Organization registration forms
- Application status tracking
- Admin approval workflow

**Location**: `https://onboarding.test`

**Development**:
```bash
cd ui/onboarding-portal
npm install
npm run dev
```

### Troubleshooting

**Services not starting:**
- Check logs: `docker-compose logs -f [service-name]`
- Verify credentials are in `resources/credentials/`
- Ensure Vault is healthy: `docker-compose ps vault`

**HTTPS certificate issues:**
- Re-trust certificate: See README.md step 4
- Check Caddy logs: `docker-compose logs -f caddy`

**Initialization failures:**
- Check init logs: `docker-compose logs -f edc-init`
- Manually run scripts: `docker-compose exec edc-init /scripts/init/init-orchestrator.sh`

**Build failures:**
- Clean build: `./gradlew clean build`
- Check Java version: `java -version` (should be 17+)
- Clear Gradle cache: `rm -rf ~/.gradle/caches/`

