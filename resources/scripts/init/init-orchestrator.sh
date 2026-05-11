#!/bin/bash
# EDC Initialization Orchestrator
# This script runs all initialization steps in the correct order

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo ""
echo "╔══════════════════════════════════════════════════════════════════════════════╗"
echo "║                                                                              ║"
echo "║                   🚀 EDC Initialization Orchestrator                         ║"
echo "║                                                                              ║"
echo "║  This script will initialize the EDC environment in the following order:    ║"
echo "║                                                                              ║"
echo "║    1. Vault - Seed iSHARE certificates                                      ║"
echo "║    2. Services - Wait for PA0 and PA1 health                                ║"
echo "║    3. Issuer - Initialize issuer infrastructure                             ║"
echo "║    4. Credentials - Create attestations and issue credentials               ║"
echo "║    5. Demo Assets - Seed FHIR demo assets with policies                     ║"
echo "║                                                                              ║"
echo "╚══════════════════════════════════════════════════════════════════════════════╝"
echo ""

# Track overall success
INIT_START_TIME=$(date +%s)
FAILED_STEPS=()

# Run scripts in order
for script in "$SCRIPT_DIR"/[0-9]*.sh; do
  if [ -f "$script" ]; then
    STEP_NAME=$(basename "$script")
    STEP_START_TIME=$(date +%s)
    
    echo "▶️  Running $STEP_NAME..."
    echo ""
    
    if bash "$script"; then
      STEP_END_TIME=$(date +%s)
      STEP_DURATION=$((STEP_END_TIME - STEP_START_TIME))
      echo "✅ $STEP_NAME completed successfully (${STEP_DURATION}s)"
      echo ""
    else
      STEP_END_TIME=$(date +%s)
      STEP_DURATION=$((STEP_END_TIME - STEP_START_TIME))
      echo ""
      echo "❌ $STEP_NAME failed after ${STEP_DURATION}s"
      echo ""
      FAILED_STEPS+=("$STEP_NAME")
      
      # Decide whether to continue or stop
      case "$STEP_NAME" in
        00-init-vault.sh|10-wait-for-services.sh|15-init-issuer.sh|20-init-edc-credentials.sh)
          # Critical steps - stop immediately
          echo "❌ Critical initialization step failed. Stopping."
          echo ""
          exit 1
          ;;
        *)
          # Non-critical steps - log but continue
          echo "⚠️  Non-critical step failed. Continuing with remaining steps..."
          echo ""
          ;;
      esac
    fi
  fi
done

INIT_END_TIME=$(date +%s)
INIT_DURATION=$((INIT_END_TIME - INIT_START_TIME))

echo ""
echo "╔══════════════════════════════════════════════════════════════════════════════╗"
echo "║                                                                              ║"

if [ ${#FAILED_STEPS[@]} -eq 0 ]; then
  echo "║                    ✅ EDC Initialization Complete!                           ║"
  echo "║                                                                              ║"
  echo "║  All initialization steps completed successfully in ${INIT_DURATION}s                    ║"
else
  echo "║                  ⚠️  EDC Initialization Completed with Warnings              ║"
  echo "║                                                                              ║"
  echo "║  Some non-critical steps failed:                                            ║"
  for step in "${FAILED_STEPS[@]}"; do
    printf "║    • %-70s ║\n" "$step"
  done
fi

echo "║                                                                              ║"
echo "║  Services are ready:                                                         ║"
echo "║    • PA0 (Provider):     https://pa0.test                                    ║"
echo "║    • PA1 (Consumer):     https://pa1.test                                    ║"
echo "║    • Issuer:             https://issuer.test                                 ║"
echo "║    • PA1 Console UI:     https://console.pa1.test                            ║"
echo "║    • Onboarding Portal:  https://onboarding.test                             ║"
echo "║    • Vault:              http://localhost:8200                               ║"
echo "║                                                                              ║"
echo "╚══════════════════════════════════════════════════════════════════════════════╝"
echo ""

if [ ${#FAILED_STEPS[@]} -eq 0 ]; then
  exit 0
else
  exit 0  # Exit successfully even with non-critical failures
fi

