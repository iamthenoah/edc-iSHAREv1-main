## PA1 Consumer Showcase UI

A lightweight Next.js application that lets the PA1 participant explore PA0 catalog offers, inspect attached policies, run a negotiation, and start a transfer through the management API. The app sits alongside the existing Docker stack and forwards requests through a backend-for-frontend layer so the management API key never leaves the server.

---

## Running with Docker (Recommended)

The UI is integrated into the main Docker stack and accessible at **`https://console.pa1.test`**.

```bash
# From repository root
docker-compose up -d

# Access the UI at:
# https://console.pa1.test
```

The UI service:
- Automatically starts with the PA1 participant agent
- Uses Caddy for HTTPS with local certificates
- Connects to PA1's management and iSHARE APIs internally
- Waits for PA1 to be healthy before starting

Make sure the Docker stack is seeded with the demo offers (membership & delegation) before browsing the catalog. Seeding can be done manually through the existing Playwright helper scripts and will be automated in a follow-up.

---

## Local Development Mode

For UI development without Docker:

### Requirements

- Node.js 20.x (20.1+ works; 20.9+ removes engine warnings)
- npm 9+
- Running iSHARE stack from the repository root (`docker-compose up -d`)
- Trusted Caddy certificate or `NODE_TLS_REJECT_UNAUTHORIZED=0` in dev

### Installation

```bash
# from repo root
cd ui/edc-ui
npm install
```

Create `.env.local` with the management API credentials (values align with the local stack):

```bash
MGMT_API_BASE_URL=https://pa1.test/api/management
MGMT_API_KEY=password
# optional overrides
# COUNTERPARTY_ADDRESS=https://pa0.test/api/dsp
# COUNTERPARTY_ID=did:web:pa0.test

# iSHARE Registry APIs (for live participant and delegation data)
ISHARE_API_BASE=https://pa1.test/api/ishare
ISHARE_API_KEY=password

# Temporary trust workaround for local Caddy certificates
NODE_TLS_REJECT_UNAUTHORIZED=0
```

> ⚠️ The TLS override is for local use only. Import the Caddy root CA for proper TLS verification before any external demo.

### Running Locally

```bash
npm run dev
# App available at http://localhost:3000
```

---

## Quality Checks

```bash
# Type-aware linting (Next.js built-in rules)
npm run lint

# Lightweight unit tests (catalog parsing)
npm run test
```

---

## Project Structure Highlights

- `src/app/api/*` – backend-for-frontend routes proxying PA1 management APIs
- `src/hooks/*` – React Query hooks for catalog, negotiations, and transfers
- `src/components/*` – catalog grid, offer detail workflow, and shared UI primitives
- `src/lib/` – environment parsing, catalog normalization, and management client

---

## Next Steps

- Automate offer seeding via a dedicated script or startup routine
- Replace the TLS override with CA import logic in the dev runner
- Extend testing to cover negotiation/transfer flows with mocked responses
