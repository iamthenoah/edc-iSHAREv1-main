#!/usr/bin/env bash
#
# Setup script to add required hostnames to /etc/hosts for local development
#
# Usage: ./setup-hosts.sh
#

set -e

HOSTS_FILE="/etc/hosts"
HOSTNAMES="pa0.test pa1.test issuer.test console.pa1.test onboarding.test"
IP="127.0.0.1"

echo "🔧 iSHARE EDC Local Development - Hosts Setup"
echo "=============================================="
echo ""

# Check if running as root
if [ "$EUID" -eq 0 ]; then
    echo "⚠️  Please run this script without sudo. It will ask for your password when needed."
    exit 1
fi

# Function to check if hostname exists in /etc/hosts (checks both IPv4 and IPv6)
hostname_exists() {
    local hostname=$1
    # Check if hostname appears anywhere on a line starting with 127.0.0.1 or ::1
    grep -qE "^[[:space:]]*(127\.0\.0\.1|::1)[[:space:]].*\b${hostname}\b" "$HOSTS_FILE" 2>/dev/null
}

# Check which hostnames are missing
MISSING_HOSTS=()
for hostname in $HOSTNAMES; do
    if ! hostname_exists "$hostname"; then
        MISSING_HOSTS+=("$hostname")
    fi
done

# If all hostnames exist, we're done
if [ ${#MISSING_HOSTS[@]} -eq 0 ]; then
    echo "✅ All required hostnames are already configured in $HOSTS_FILE"
    echo ""
    echo "Current configuration:"
    grep -E "(pa0\.test|pa1\.test|issuer\.test|console\.pa1\.test|onboarding\.test)" "$HOSTS_FILE" || true
    exit 0
fi

# Show what needs to be added
echo "The following hostnames need to be added to $HOSTS_FILE:"
for hostname in "${MISSING_HOSTS[@]}"; do
    echo "  - $hostname"
done
echo ""

# Check current state
echo "Current relevant entries in $HOSTS_FILE:"
grep -E "^[[:space:]]*${IP}[[:space:]].*\.test" "$HOSTS_FILE" || echo "  (none found)"
echo ""

# Ask for confirmation
read -p "Do you want to add these hostnames? [y/N] " -n 1 -r
echo ""
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Setup cancelled."
    exit 0
fi

# Create backup
BACKUP_FILE="${HOSTS_FILE}.backup.$(date +%Y%m%d_%H%M%S)"
echo "📦 Creating backup: $BACKUP_FILE"
sudo cp "$HOSTS_FILE" "$BACKUP_FILE"

# Add missing hostnames - simple approach: add new lines with all required hosts
echo "✏️  Adding hostnames to $HOSTS_FILE..."

# Join missing hosts with spaces
MISSING_HOSTS_STR="${MISSING_HOSTS[*]}"

# Add IPv4 line
echo "   Adding: ${IP} ${MISSING_HOSTS_STR}"
echo "${IP} ${MISSING_HOSTS_STR}" | sudo tee -a "$HOSTS_FILE" > /dev/null

# Add IPv6 line
echo "   Adding: ::1 ${MISSING_HOSTS_STR}"
echo "::1 ${MISSING_HOSTS_STR}" | sudo tee -a "$HOSTS_FILE" > /dev/null

echo ""
echo "✅ Hostnames successfully added!"
echo ""
echo "Current configuration:"
grep -E "(pa0\.test|pa1\.test|issuer\.test|console\.pa1\.test|onboarding\.test)" "$HOSTS_FILE"
echo ""
echo "🎉 Setup complete! You can now access:"
echo "   - PA0 (Provider):     https://pa0.test"
echo "   - PA1 (Consumer):     https://pa1.test"
echo "   - Issuer:             https://issuer.test"
echo "   - PA1 Console UI:     https://console.pa1.test"
echo "   - Onboarding Portal:  https://onboarding.test"
echo ""
echo "💡 Next steps:"
echo "   1. Start the Docker stack: docker-compose up -d"
echo "   2. Trust Caddy's root CA (see docs/ui-docker-setup.md)"
echo "   3. Access the UI at https://console.pa1.test"
