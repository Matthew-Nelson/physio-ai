#!/bin/bash
# Setup script for Git hooks

echo "🔧 Setting up Git hooks for HIPAA compliance..."

# Check if we're in a git repository
if [ ! -d ".git" ]; then
    echo "❌ Not in a git repository. Please run this from the project root."
    exit 1
fi

# Check if we're in the physio-ai project
if [ ! -f "package.json" ]; then
    echo "❌ Not in the project root. Please run this from the physio-ai root directory."
    exit 1
fi

# Create scripts directory if it doesn't exist
mkdir -p scripts

# Copy the pre-push hook to git hooks directory
if [ -f "scripts/pre-push-hook.sh" ]; then
    cp scripts/pre-push-hook.sh .git/hooks/pre-push
    chmod +x .git/hooks/pre-push
    echo "✅ Pre-push hook installed successfully!"
else
    echo "❌ Pre-push hook script not found. Please ensure scripts/pre-push-hook.sh exists."
    exit 1
fi

# Verify installation
if [ -x ".git/hooks/pre-push" ]; then
    echo "✅ Git hooks setup complete!"
    echo ""
    echo "📋 What this does:"
    echo "• Checks TypeScript compilation before every push"
    echo "• Blocks push if compilation fails"
    echo ""
    echo "💡 Note: HIPAA tests are disabled (require database)."
    echo "   Run manually before production deploy:"
    echo "   npm run test --workspace=@physio-ai/backend"
    echo ""
    echo "🚀 Your repository is now protected with pre-push checks!"
else
    echo "❌ Failed to install pre-push hook."
    exit 1
fi
