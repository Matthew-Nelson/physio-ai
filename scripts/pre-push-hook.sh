#!/bin/sh
# Pre-push hook for HIPAA compliance validation in Nx monorepo

echo "🔍 Running pre-push HIPAA compliance checks..."

# Check if we're in an Nx workspace
if [ ! -f "nx.json" ]; then
    echo "❌ Not in an Nx workspace. Skipping pre-push checks."
    exit 0
fi

# Run HIPAA compliance tests
echo "🧪 Running HIPAA compliance tests..."
npx nx test backend --configuration=hipaa

if [ $? -ne 0 ]; then
    echo "❌ HIPAA compliance tests failed! Push blocked."
    echo "Please fix the failing tests before pushing."
    exit 1
fi

# Run affected tests (only test what changed)
echo "🎨 Running affected tests..."
npx nx affected --target=test --base=origin/main --exclude=@physio-ai/mobile-app

if [ $? -ne 0 ]; then
    echo "❌ Affected tests failed! Push blocked."
    echo "Please fix the failing tests before pushing."
    exit 1
fi

# Check for TypeScript errors in affected projects
echo "📝 Checking TypeScript compilation..."
npx nx affected --target=build --base=origin/main --exclude=@physio-ai/mobile-app

if [ $? -ne 0 ]; then
    echo "❌ TypeScript compilation failed! Push blocked."
    echo "Please fix TypeScript errors before pushing."
    exit 1
fi

echo "✅ All pre-push checks passed! HIPAA compliance verified."
echo "🚀 Ready to push to production!"
