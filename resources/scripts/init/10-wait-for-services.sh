#!/bin/bash
# Wait for EDC services (PA0 and PA1) to be healthy before proceeding with initialization

set -e

PA0_BASE_URL="${PA0_BASE_URL:-https://pa0.test}"
PA1_BASE_URL="${PA1_BASE_URL:-https://pa1.test}"
ISSUER_BASE_URL="${ISSUER_BASE_URL:-https://issuer.test}"
INIT_TIMEOUT="${INIT_TIMEOUT:-300}"  # 5 minutes default

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "⏳ STEP 2: Waiting for EDC Services"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

wait_for_service() {
    local service_name="$1"
    local health_url="$2"
    local max_wait="$3"
    
    echo "⏳ Waiting for $service_name to be healthy..."
    echo "   Health endpoint: $health_url"
    
    local elapsed=0
    local interval=5
    
    while [ $elapsed -lt $max_wait ]; do
        if curl -k -s -f "$health_url" > /dev/null 2>&1; then
            echo "✅ $service_name is healthy"
            return 0
        fi
        
        sleep $interval
        elapsed=$((elapsed + interval))
        
        # Show progress every 15 seconds
        if [ $((elapsed % 15)) -eq 0 ]; then
            echo "   Still waiting... (${elapsed}s / ${max_wait}s)"
        fi
    done
    
    echo "❌ $service_name failed to become healthy after ${max_wait}s"
    return 1
}

# Wait for PA0
wait_for_service "PA0 (Provider)" "$PA0_BASE_URL/api/check/health" "$INIT_TIMEOUT" || {
    echo ""
    echo "❌ PA0 health check failed. Please check PA0 logs:"
    echo "   docker-compose logs pa0"
    exit 1
}

echo ""

# Wait for PA1
wait_for_service "PA1 (Consumer)" "$PA1_BASE_URL/api/check/health" "$INIT_TIMEOUT" || {
    echo ""
    echo "❌ PA1 health check failed. Please check PA1 logs:"
    echo "   docker-compose logs pa1"
    exit 1
}

echo ""

# Wait for Issuer
wait_for_service "Issuer" "$ISSUER_BASE_URL/api/check/health" "$INIT_TIMEOUT" || {
    echo ""
    echo "❌ Issuer health check failed. Please check Issuer logs:"
    echo "   docker-compose logs issuer"
    exit 1
}

echo ""
echo "✅ All EDC services are healthy and ready"
echo ""

