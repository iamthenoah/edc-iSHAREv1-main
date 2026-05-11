# EDC Unified Initialization System

This directory contains the unified initialization system for the iSHARE EDC Data Space. All scripts run automatically on `docker-compose up` via the `edc-init` container.

## 📋 Overview

The initialization system performs the following steps in order:

1. **Vault Seeding** - Load iSHARE certificates into Vault
2. **Service Health Check** - Wait for PA0 and PA1 to be ready
3. **Issuer Setup** - Initialize issuer with Framework Compliance Credential definitions
4. **Credential Setup** - Create attestations, credential definitions, and issue credentials
5. **Demo Assets** - Seed FHIR demo assets with comprehensive policy variations:
   - Public & Dataspace member offers
   - Use-Case (UC) offers with agreement requirements
   - Delegation Evidence (DE) offers
   - Compliance Credential protected offers

## 🗂️ Script Structure

```
resources/scripts/init/
├── 00-init-vault.sh              # Step 1: Vault initialization
├── 10-wait-for-services.sh       # Step 2: Wait for EDC services
├── 15-init-issuer.sh             # Step 3: Issuer infrastructure setup
├── 20-init-edc-credentials.sh    # Step 4: Credential issuance
├── 30-seed-demo-assets.sh        # Step 5a: Public & DS offers
├── 31-seed-uc-demo-assets.sh     # Step 5b: Use-Case (UC) offers
├── 32-seed-de-demo-assets.sh     # Step 5c: Delegation Evidence (DE) offers
├── 33-seed-compliance-demo-assets.sh  # Step 5d: Compliance Credential offers
├── init-orchestrator.sh          # Master script (runs all steps)
└── README.md                     # This file
```

Scripts are numbered to ensure correct execution order. The orchestrator runs them sequentially.

## 🚀 Usage

### Automatic Execution (Default)

Simply start the stack:
```bash
docker-compose up -d
```

The `edc-init` container will automatically run all initialization steps.

### Monitor Progress

Watch the initialization logs:
```bash
docker-compose logs -f edc-init
```

### Skip Demo Assets

For production-like setups without demo data:
```bash
SKIP_DEMO_SEED=true docker-compose up -d
```

### Manual Execution

Run the orchestrator manually:
```bash
docker-compose exec edc-init /scripts/init/init-orchestrator.sh
```

Run individual scripts:
```bash
# Re-seed demo assets only
docker-compose exec edc-init /scripts/init/30-seed-demo-assets.sh

# Re-issue credentials only
docker-compose exec edc-init /scripts/init/20-init-edc-credentials.sh
```

---

## 📝 Script Details

### 00-init-vault.sh

**Purpose:** Seeds iSHARE certificates into HashiCorp Vault

**What it does:**
- Waits for Vault to be healthy
- Checks if credentials already exist (idempotent)
- Loads PA0 and PA1 certificates from `resources/credentials/`
- Uses `seed-credentials.sh` utility for actual seeding

**Environment Variables:**
- `VAULT_URL` - Vault API URL (default: `http://vault:8200`)
- `VAULT_TOKEN` - Vault root token (default: `supersecret`)
- `CREDENTIALS_DIR` - Path to credential files (default: `/credentials`)

### 10-wait-for-services.sh

**Purpose:** Waits for PA0 and PA1 health endpoints before proceeding

**What it does:**
- Polls health endpoints at configurable intervals
- Shows progress every 15 seconds
- Times out after configurable duration
- Provides helpful error messages on failure

**Environment Variables:**
- `PA0_BASE_URL` - PA0 base URL (default: `https://pa0.test`)
- `PA1_BASE_URL` - PA1 base URL (default: `https://pa1.test`)
- `INIT_TIMEOUT` - Max wait time in seconds (default: `300`)

### 15-init-issuer.sh

**Purpose:** Initializes the issuer infrastructure with Framework Compliance Credential definitions

**What it does:**
- Checks if issuer is already configured (idempotent)
- Creates attestation definition for framework compliance
- Creates credential definition for IshareFrameworkComplianceCredential
- Creates holders for PA0 and PA1 on the issuer

**Environment Variables:**
- `ISSUER_BASE_URL` - Issuer base URL (default: `https://issuer.test`)
- `ISSUER_API_KEY` - Issuer API key (default: base64 encoded)

**Note:** This script does NOT issue credentials - that happens by participants on demand or during credential setup.

### 20-init-edc-credentials.sh

**Purpose:** Creates attestations, credential definitions, holders, and issues credentials

**What it does:**
- Checks if credentials are already issued (idempotent)
- Creates attestation definition (always-true type)
- Creates credential definition (MembershipCredential)
- Creates holders for PA0 and PA1
- Requests and verifies membership credential issuance for PA0 and PA1
- Requests and verifies iSHARE Framework Compliance Credential for PA0
- Waits for credentials to reach ISSUED state

**Environment Variables:**
- `PA0_BASE_URL` - PA0 base URL
- `PA1_BASE_URL` - PA1 base URL
- `PA0_API_KEY` - PA0 API key (default: base64 encoded)
- `PA1_API_KEY` - PA1 API key (default: base64 encoded)

### 30-seed-demo-assets.sh

**Purpose:** Seeds Public and Dataspace-member (DS) offers for PA0

**What it does:**
- Creates 4 policies (2 access, 2 contract)
- Creates 3 assets (2 public, 1 DS-only)
- Creates 2 contract definitions

**Assets Created:**

| Asset ID | Name | Visibility |
|----------|------|------------|
| `fhir-public-availability` | Clinic Availability and Appointment Slots | Public |
| `fhir-hospital-directory` | Hospital Location and Department Directory | Public |
| `fhir-ds-roster` | Verified Practitioner Roster | DS Members Only |

### 31-seed-uc-demo-assets.sh

**Purpose:** Seeds Use-Case (UC) offers with agreement requirements

**What it does:**
- Creates 2 policies (access + contract)
- Creates 4 UC assets (1 member-visible, 3 agreement-visible)
- Creates 2 contract definitions

**Assets Created:**

| Asset ID | Name | Visibility |
|----------|------|------------|
| `fhir-uc-sandbox-demographics` | Sandbox Patient Demographics | Members |
| `fhir-uc-ehr-summary` | Electronic Health Record Summary | Agreement Required |
| `fhir-uc-appointment-booking` | Patient Appointment Booking API | Agreement Required |
| `fhir-uc-telemonitoring-vitals` | Telemonitoring Vitals Stream | Agreement Required |

### 32-seed-de-demo-assets.sh

**Purpose:** Seeds Delegation Evidence (DE) offers requiring iSHARE delegation

**What it does:**
- Creates 1 contract policy (`contract-de-full`)
- Creates 2 DE assets (one with existing delegation, one requiring new)
- Creates 2 contract definitions

**Assets Created:**

| Asset ID | Name | Delegation Status |
|----------|------|-------------------|
| `fhir-de-medication-summary` | Medication Summary via Delegation Evidence | Existing delegation |
| `fhir-de-genetic-results` | Genetic Test Results Requiring New DE | No delegation (random ID) |

### 33-seed-compliance-demo-assets.sh

**Purpose:** Seeds Compliance Credential protected offers

**What it does:**
- Creates 2 contract policies (compliance-only, compliance-full)
- Creates 6 compliance-protected assets (3 credential-only, 3 credential-full)
- Creates 2 contract definitions

**Assets Created:**

| Asset ID | Name | Contract Requirement |
|----------|------|---------------------|
| `fhir-cc-compliance-only-demo` | Compliance Credential Only Demo Asset | Credential Only |
| `fhir-cc-premium-analytics` | Premium Health Analytics API | Credential Only |
| `fhir-cc-certified-providers` | Certified Healthcare Provider Directory | Credential Only |
| `fhir-cc-research-cohorts` | Clinical Research Cohort Data | Full (membership + credential + role) |
| `fhir-cc-genomic-variants` | Genomic Variant Analysis Results | Full |
| `fhir-cc-clinical-trials` | Active Clinical Trial Enrollment API | Full |

---

## 📋 Policy Reference

### Access Policies

| Policy ID | Constraints | Created By |
|-----------|-------------|------------|
| `access-public-open` | None (open access) | 30-seed |
| `access-ds-members` | `hasDataspaceMembership = DSP.EU.iSHAREEDCDEV` | 30-seed |
| `access-uc-members-agreement` | `hasDataspaceMembership` + `hasDataspaceAgreement` | 31-seed |

### Contract Policies

| Policy ID | Constraints | Created By |
|-----------|-------------|------------|
| `contract-public-open` | None | 30-seed |
| `contract-ds-member` | `hasDataspaceMembership` | 30-seed |
| `contract-uc-mem-agreement-role` | `hasDataspaceMembership` + `hasDataspaceAgreement` + `hasRole=ServiceConsumer` | 31-seed |
| `contract-de-full` | `hasDataspaceMembership` + `hasRole=ServiceConsumer` + `hasDelegationWithLicence` | 32-seed |
| `contract-compliance-only` | `IshareFrameworkComplianceCredential = active` | 33-seed |
| `contract-compliance-full` | `hasDataspaceMembership` + `IshareFrameworkComplianceCredential` + `hasRole=ServiceConsumer` | 33-seed |

### Contract Definitions

| Definition ID | Access Policy | Contract Policy | Asset Selector |
|---------------|---------------|-----------------|----------------|
| `cd-public` | `access-public-open` | `contract-public-open` | `offerType=public` |
| `cd-ds` | `access-ds-members` | `contract-ds-member` | `offerType=ds` |
| `cd-uc-member` | `access-ds-members` | `contract-uc-mem-agreement-role` | `offerType=uc`, `ucVisibility=member` |
| `cd-uc-agreement` | `access-uc-members-agreement` | `contract-uc-mem-agreement-role` | `offerType=uc`, `ucVisibility=agreement` |
| `cd-de-existing` | `access-uc-members-agreement` | `contract-de-full` | `offerType=de-existing` |
| `cd-de-needed` | `access-uc-members-agreement` | `contract-de-full` | `offerType=de-needed` |
| `cd-compliance-only` | `access-public-open` | `contract-compliance-only` | `offerType=compliance`, `complianceContractType=credential-only` |
| `cd-compliance-full` | `access-public-open` | `contract-compliance-full` | `offerType=compliance`, `complianceContractType=credential-full` |

---

## 🔄 Idempotency

All scripts are **idempotent** - they can be run multiple times safely:

- **Vault seeding**: Checks if secrets already exist
- **Service health**: Waits until healthy (no state change)
- **Credentials**: Checks if credentials already issued
- **Demo assets**: Creates resources with fixed IDs (updates if exists)

## ⚙️ Configuration

Configure via environment variables in `docker-compose.yml`:

```yaml
edc-init:
  environment:
    # Vault
    VAULT_URL: http://vault:8200
    VAULT_TOKEN: supersecret
    CREDENTIALS_DIR: /credentials
    
    # EDC Services
    PA0_BASE_URL: https://pa0.test
    PA1_BASE_URL: https://pa1.test
    
    # API Keys
    PA0_API_KEY: cGEw.c3VwZXItc2VjcmV0LWtleQo=
    PA1_API_KEY: cGEx.c3VwZXItc2VjcmV0LWtleQo=
    MGMT_API_KEY: password
    
    # Options
    SKIP_DEMO_SEED: false
    INIT_TIMEOUT: 300
```

## 🐛 Troubleshooting

### Initialization Failed

Check the logs:
```bash
docker-compose logs edc-init
```

### Re-run Initialization

```bash
# Stop and remove the init container
docker-compose rm -f edc-init

# Start it again
docker-compose up edc-init
```

### Reset Everything

```bash
# Stop all services
docker-compose down -v

# Start fresh
docker-compose up --build -d
```

### Skip Demo Assets

If you only want infrastructure without demo data:
```bash
SKIP_DEMO_SEED=true docker-compose up -d
```

## 📚 Related Documentation

- [Main README](../../../README.md) - Quick start guide
- [DEV README](../../../DEV%20README.md) - Development setup
- [iSHARE Policy Usage](../../../docs/ishare-policy-usage.md) - Policy constraint reference

## 🔗 Dependencies

The initialization system requires:
- `bash` - Shell interpreter
- `curl` - HTTP client for API calls
- `jq` - JSON processor for parsing responses

These are automatically installed in the `edc-init` Alpine container.

## 🎯 Design Principles

1. **Single Responsibility** - Each script does one thing well
2. **Fail Fast** - Critical errors stop execution immediately
3. **Idempotent** - Safe to run multiple times
4. **Observable** - Clear progress reporting and error messages
5. **Configurable** - Environment variables for all settings
6. **Composable** - Scripts can be run individually or together
