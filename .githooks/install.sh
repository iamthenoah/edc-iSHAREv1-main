#!/bin/bash
#
# Git Hooks Installation Script
# Installs version-controlled git hooks for Eclipse EDC Participant Agent
#

set -e

echo "🔧 Installing git hooks..."

# Check if we're in a git repository
if ! git rev-parse --is-inside-work-tree > /dev/null 2>&1; then
    echo "❌ Not in a git repository. Please run this script from the project root."
    exit 1
fi

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOOKS_DIR="$SCRIPT_DIR"
GIT_HOOKS_DIR="$(git rev-parse --git-path hooks)"

# Create git hooks directory if it doesn't exist
mkdir -p "$GIT_HOOKS_DIR"

# Install each hook
for hook in pre-commit pre-push; do
    if [ -f "$HOOKS_DIR/$hook" ]; then
        cp "$HOOKS_DIR/$hook" "$GIT_HOOKS_DIR/$hook"
        chmod +x "$GIT_HOOKS_DIR/$hook"
        echo "✅ Installed $hook hook"
    else
        echo "⚠️  Hook $hook not found in $HOOKS_DIR"
    fi
done

echo ""
echo "🎉 Git hooks installed successfully!"
echo ""
echo "The hooks will now run automatically:"
echo "  • pre-commit: Code formatting and basic checks"
echo "  • pre-push: Full test suite and build verification"
echo ""
echo "To bypass hooks when needed:"
echo "  • Skip pre-push: git push --no-verify"
echo "  • Skip pre-commit: git commit --no-verify"
echo ""
