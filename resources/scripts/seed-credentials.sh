#!/bin/bash

# iSHARE Private Key Seeding Script
# This script helps you manually seed real iSHARE private keys into HashiCorp Vault
# for use with integration tests.

set -e

# Configuration
VAULT_URL="${VAULT_URL:-http://localhost:8200}"
VAULT_TOKEN="${VAULT_TOKEN:-supersecret}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Function to check if Vault is running
check_vault_health() {
    print_info "Checking HashiCorp Vault health..."

    if ! curl -s "$VAULT_URL/v1/sys/health" > /dev/null 2>&1; then
        print_error "HashiCorp Vault is not accessible at $VAULT_URL"
        print_info "Start Vault with: docker-compose up vault -d"
        exit 1
    fi

    print_success "Vault is accessible at $VAULT_URL"
}

# Function to store a private key in Vault
store_private_key() {
    local key_alias="$1"
    local key_file="$2"

    if [[ ! -f "$key_file" ]]; then
        print_error "Private key file not found: $key_file"
        return 1
    fi

    print_info "Storing private key in Vault..."
    print_info "  Alias: $key_alias"
    print_info "  File: $key_file"

    # Read the private key content
    local private_key_content
    private_key_content=$(cat "$key_file")

    # Create JSON payload for Vault
    local payload
    payload=$(jq -n --arg value "$private_key_content" '{data: {content: $value}}')

    # Store in Vault
    local response
    response=$(curl -s -w "%{http_code}" -X POST \
        -H "X-Vault-Token: $VAULT_TOKEN" \
        -H "Content-Type: application/json" \
        -d "$payload" \
        "$VAULT_URL/v1/secret/data/$key_alias")

    local http_code="${response: -3}"
    if [[ "$http_code" =~ ^2[0-9][0-9]$ ]]; then
        print_success "Private key stored successfully: $key_alias"
        return 0
    else
        print_error "Failed to store private key. HTTP status: $http_code"
        return 1
    fi
}

# Function to store a certificate in Vault
store_certificate() {
    local cert_alias="$1"
    local cert_file="$2"

    if [[ ! -f "$cert_file" ]]; then
        print_error "Certificate file not found: $cert_file"
        return 1
    fi

    print_info "Storing certificate in Vault..."
    print_info "  Alias: $cert_alias"
    print_info "  File: $cert_file"

    # Read the certificate content
    local cert_content
    cert_content=$(cat "$cert_file")

    # Create JSON payload for Vault
    local payload
    payload=$(jq -n --arg value "$cert_content" '{data: {content: $value}}')

    # Store in Vault
    local response
    response=$(curl -s -w "%{http_code}" -X POST \
        -H "X-Vault-Token: $VAULT_TOKEN" \
        -H "Content-Type: application/json" \
        -d "$payload" \
        "$VAULT_URL/v1/secret/data/$cert_alias")

    local http_code="${response: -3}"
    if [[ "$http_code" =~ ^2[0-9][0-9]$ ]]; then
        print_success "Certificate stored successfully: $cert_alias"
        return 0
    else
        print_error "Failed to store certificate. HTTP status: $http_code"
        return 1
    fi
}

# Function to verify a stored key
verify_stored_key() {
    local key_alias="$1"

    print_info "Verifying stored key: $key_alias"

    local response
    response=$(curl -s -w "%{http_code}" -X GET \
        -H "X-Vault-Token: $VAULT_TOKEN" \
        "$VAULT_URL/v1/secret/data/$key_alias")

    local http_code="${response: -3}"
    if [[ "$http_code" =~ ^2[0-9][0-9]$ ]]; then
        print_success "Key verified in Vault: $key_alias"
        return 0
    else
        print_error "Key not found in Vault: $key_alias"
        return 1
    fi
}

show_usage() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  -h, --help                 Show this help message"
    echo "  --key ALIAS FILE           Store private key FILE with ALIAS in Vault"
    echo "  --cert ALIAS FILE          Store certificate FILE with ALIAS in Vault"
    echo "  --vault-url URL            Vault URL (default: http://localhost:8200)"
    echo "  --vault-token TOKEN        Vault token (default: supersecret)"
    echo "  --verify-only [ALIAS...]   Only verify existing keys/certs, don't store new ones"
    echo "                             If no aliases provided, verifies common ones"
    echo ""
    echo "Examples:"
    echo "  # Store single participant key only"
    echo "  $0 --key pa0-ishare-test-key /path/to/pa0-private-key.pem"
    echo ""
    echo "  # Store both key and certificate for a participant"
    echo "  $0 --key pa0-ishare-test-key pa0-private-key.pem \\"
    echo "     --cert pa0-ishare-test-cert pa0-certificate.crt"
    echo ""
    echo "  # Store multiple participants with keys and certificates"
    echo "  $0 --key pa0-ishare-test-key pa0.pem \\"
    echo "     --cert pa0-ishare-test-cert pa0.crt \\"
    echo "     --key pa1-ishare-test-key pa1.pem \\"
    echo "     --cert pa1-ishare-test-cert pa1.crt"
    echo ""
    echo "  # Store with custom naming pattern"
    echo "  $0 --key company-a-ishare-key companyA.pem \\"
    echo "     --cert company-a-ishare-cert companyA.crt \\"
    echo "     --key company-b-ishare-key companyB.pem \\"
    echo "     --cert company-b-ishare-cert companyB.crt"
    echo ""
    echo "  # Verify specific keys and certificates"
    echo "  $0 --verify-only pa0-ishare-test-key pa0-ishare-test-cert pa1-ishare-test-key"
    echo ""
    echo "  # Verify common keys and certificates (pa0, pa1)"
    echo "  $0 --verify-only"
    echo ""
    echo "Naming Convention (recommended):"
    echo "  Keys:         {participant}-ishare-test-key   (e.g., pa0-ishare-test-key)"
    echo "  Certificates: {participant}-ishare-test-cert  (e.g., pa0-ishare-test-cert)"
    echo ""
    echo "Environment Variables:"
    echo "  VAULT_URL                  HashiCorp Vault URL"
    echo "  VAULT_TOKEN                HashiCorp Vault token"
    echo ""
    echo "Prerequisites:"
    echo "  - HashiCorp Vault running (docker-compose up vault -d)"
    echo "  - Real iSHARE private key files in PEM format from iSHARE test environment"
    echo "  - jq command-line tool installed"
    echo ""
    echo "What you need:"
    echo "  - iSHARE private key (essential): Signs JWT client assertions"
    echo "  - iSHARE public certificate (required): For certificate validation and x5c JWT header"
}


main() {
    local key_aliases=()
    local key_file_paths=()
    local cert_aliases=()
    local cert_file_paths=()
    local verify_only=false
    local verify_aliases=()

    # Parse command line arguments
    while [[ $# -gt 0 ]]; do
        case $1 in
            -h|--help)
                show_usage
                exit 0
                ;;
            --key)
                if [[ $# -lt 3 ]]; then
                    print_error "--key requires both ALIAS and FILE arguments"
                    show_usage
                    exit 1
                fi
                local alias="$2"
                local file="$3"
                key_aliases+=("$alias")
                key_file_paths+=("$file")
                shift 3
                ;;
            --cert)
                if [[ $# -lt 3 ]]; then
                    print_error "--cert requires both ALIAS and FILE arguments"
                    show_usage
                    exit 1
                fi
                local alias="$2"
                local file="$3"
                cert_aliases+=("$alias")
                cert_file_paths+=("$file")
                shift 3
                ;;
            --vault-url)
                VAULT_URL="$2"
                shift 2
                ;;
            --vault-token)
                VAULT_TOKEN="$2"
                shift 2
                ;;
            --verify-only)
                verify_only=true
                shift
                # Collect remaining arguments as aliases to verify
                while [[ $# -gt 0 && ! "$1" =~ ^-- ]]; do
                    verify_aliases+=("$1")
                    shift
                done
                ;;
            *)
                print_error "Unknown option: $1"
                show_usage
                exit 1
                ;;
        esac
    done

    # Check prerequisites
    if ! command -v jq &> /dev/null; then
        print_error "jq is required but not installed. Install with: brew install jq (macOS) or apt-get install jq (Ubuntu)"
        exit 1
    fi

    check_vault_health

    if [[ "$verify_only" == "true" ]]; then
        print_info "Verifying existing keys in Vault..."

        # If no specific aliases provided, verify common ones
        if [[ ${#verify_aliases[@]} -eq 0 ]]; then
            verify_aliases=("pa0-ishare-test-key" "pa0-ishare-test-cert" "pa1-ishare-test-key" "pa1-ishare-test-cert")
            print_info "No specific aliases provided, checking common keys and certificates: ${verify_aliases[*]}"
        fi

        for alias in "${verify_aliases[@]}"; do
            verify_stored_key "$alias" || true
        done
        exit 0
    fi

    if [[ ${#key_aliases[@]} -eq 0 && ${#cert_aliases[@]} -eq 0 ]]; then
        print_error "No private keys or certificates specified"
        show_usage
        exit 1
    fi

    print_info "Starting iSHARE credential seeding process..."
    print_warning "Make sure you have real iSHARE test certificates and private keys!"
    print_warning "These should be obtained from the iSHARE test environment."
    echo ""

    # Store all provided keys
    for i in "${!key_aliases[@]}"; do
        local alias="${key_aliases[$i]}"
        local key_file="${key_file_paths[$i]}"
        print_info "Processing private key: $alias"
        store_private_key "$alias" "$key_file"
        verify_stored_key "$alias"
        echo ""
    done

    # Store all provided certificates
    for i in "${!cert_aliases[@]}"; do
        local alias="${cert_aliases[$i]}"
        local cert_file="${cert_file_paths[$i]}"
        print_info "Processing certificate: $alias"
        store_certificate "$alias" "$cert_file"
        verify_stored_key "$alias"
        echo ""
    done

    print_success "iSHARE credential seeding completed!"
    echo ""
    print_info "You can now run integration tests with real iSHARE credentials:"
    print_info "  ./gradlew test -Drun.integration.tests=true"
    echo ""
    print_warning "Remember: Never commit real private keys to version control!"
}


# Run main function
main "$@"
