#!/bin/sh
# Initialize Vault with iSHARE credentials for development
# This script automatically seeds Vault using the seed-credentials.sh script

set -e

VAULT_URL="${VAULT_URL:-http://vault:8200}"
VAULT_TOKEN="${VAULT_TOKEN:-supersecret}"

echo "Initializing Vault with iSHARE credentials..."

# Wait for Vault to be ready
while ! curl -s -f "$VAULT_URL/v1/sys/health" > /dev/null 2>&1; do
    echo "Waiting for Vault to be ready..."
    sleep 2
done

echo "Vault is ready"

# Check if credentials already exist
check_existing() {
    alias="$1"
    http_code=$(curl -s -w "%{http_code}" -o /dev/null \
        -H "X-Vault-Token: $VAULT_TOKEN" \
        "$VAULT_URL/v1/secret/data/$alias")
    
    if [ "$http_code" = "200" ]; then
        return 0  # exists
    else
        return 1  # doesn't exist
    fi
}

# Check if credentials already exist in Vault
if check_existing "pa0-ishare-test-key" && check_existing "pa0-ishare-test-cert"; then
    pa0_exists=true
else
    pa0_exists=false
fi

if check_existing "pa1-ishare-test-key" && check_existing "pa1-ishare-test-cert"; then
    pa1_exists=true
else
    pa1_exists=false
fi

if [ "$pa0_exists" = "true" ] && [ "$pa1_exists" = "true" ]; then
    echo "Credentials already exist in Vault, skipping initialization"
    echo ""
    echo "Available secrets:"
    echo "   - pa0-ishare-test-key"
    echo "   - pa0-ishare-test-cert"
    echo "   - pa1-ishare-test-key"
    echo "   - pa1-ishare-test-cert"
    echo ""
    echo "Note: PA1 registry is disabled, so PA1 won't load these keys"
    exit 0
fi

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
CREDENTIALS_DIR=$SCRIPT_DIR

echo ""
echo "Looking for credential files in: $CREDENTIALS_DIR"
echo "   PA0: Required (registry enabled)"
echo "   PA1: Optional (registry disabled, but good to have)"

# Check for PA0 credentials
pa0_found=false
if [ -f "$CREDENTIALS_DIR/pa0/private_key.pem" ] && [ -f "$CREDENTIALS_DIR/pa0/pa0.crt" ]; then
    echo "   PA0 credentials found"
    pa0_found=true
else
    echo "   PA0 credentials not found"
fi

# Check for PA1 credentials
pa1_found=false
if [ -f "$CREDENTIALS_DIR/pa1/private_key.pem" ] && [ -f "$CREDENTIALS_DIR/pa1/pa1.crt" ]; then
    echo "   PA1 credentials found"
    pa1_found=true
else
    echo "   PA1 credentials not found (optional)"
fi

# If neither found, exit with helpful message
if [ "$pa0_found" = "false" ] && [ "$pa1_found" = "false" ]; then
    echo ""
    echo "No credential files found"
    echo ""
    echo "   Expected structure:"
    echo "     $CREDENTIALS_DIR/pa0/private_key.pem"
    echo "     $CREDENTIALS_DIR/pa0/pa0.crt"
    echo "     $CREDENTIALS_DIR/pa1/private_key.pem (optional)"
    echo "     $CREDENTIALS_DIR/pa1/pa1.crt (optional)"
    echo ""
    echo "   To seed credentials manually, run:"
    echo "   ./resources/scripts/seed-credentials.sh --key pa0-ishare-test-key /path/to/pa0-key.pem --cert pa0-ishare-test-cert /path/to/pa0-cert.crt"
    echo ""
    echo "   Skipping automatic Vault initialization..."
    exit 0
fi

echo ""

# Seed PA0 credentials if found
if [ "$pa0_found" = "true" ] && [ "$pa0_exists" = "false" ]; then
    echo "Seeding PA0 credentials into Vault..."
    "$SCRIPT_DIR/seed-credentials.sh" \
        --vault-url "$VAULT_URL" \
        --vault-token "$VAULT_TOKEN" \
        --key pa0-ishare-test-key "$CREDENTIALS_DIR/pa0/private_key.pem" \
        --cert pa0-ishare-test-cert "$CREDENTIALS_DIR/pa0/pa0.crt"
    echo ""
fi

# Seed PA1 credentials if found
if [ "$pa1_found" = "true" ] && [ "$pa1_exists" = "false" ]; then
    echo "Seeding PA1 credentials into Vault..."
    "$SCRIPT_DIR/seed-credentials.sh" \
        --vault-url "$VAULT_URL" \
        --vault-token "$VAULT_TOKEN" \
        --key pa1-ishare-test-key "$CREDENTIALS_DIR/pa1/private_key.pem" \
        --cert pa1-ishare-test-cert "$CREDENTIALS_DIR/pa1/pa1.crt"
    echo ""
fi

echo "Vault initialization complete"
echo ""
echo "Seeded secrets:"
if [ "$pa0_found" = "true" ]; then
    echo "   - pa0-ishare-test-key"
    echo "   - pa0-ishare-test-cert"
fi
if [ "$pa1_found" = "true" ]; then
    echo "   - pa1-ishare-test-key"
    echo "   - pa1-ishare-test-cert"
fi
echo ""
echo "Note: PA1 registry is disabled, so PA1 won't load these keys"
echo "Note: Vault dev mode is ephemeral - secrets will be lost on restart"
echo "This script will re-run automatically on container startup"

