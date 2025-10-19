#!/bin/sh
# Pre-push hook for HIPAA compliance validation

echo "🔍 Running pre-push checks..."

# Check if we're in the physio-ai directory
if [ ! -f "package.json" ]; then
    echo "❌ Not in project root. Skipping pre-push checks."
    exit 0
fi

# DISABLED: HIPAA compliance tests (require database connection)
# echo "🧪 Running HIPAA compliance tests..."
# npm run test --workspace=@physio-ai/backend

# DISABLED: Tests (may require database connection)
# echo "🎨 Running tests..."
# npm run test

echo "⏭️  Skipping tests (database-dependent, run manually before deploy)"

# Check for TypeScript errors in all projects
echo "📝 Checking TypeScript compilation..."
npm run build:libs
npm run build:backend
npm run build:web

if [ $? -ne 0 ]; then
    echo "❌ Build failed! Push blocked."
    echo "Please fix errors before pushing."
    exit 1
fi

echo "✅ All pre-push checks passed!"
echo "🚀 Ready to push!"
echo ""
echo "💡 Remember to run HIPAA tests manually before production deploy:"
echo "   npm run test --workspace=@physio-ai/backend"
