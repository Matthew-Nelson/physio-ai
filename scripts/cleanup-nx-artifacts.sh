#!/bin/bash
set -e

echo "============================================"
echo "🧹 Cleaning up NX artifacts"
echo "============================================"
echo ""

# Confirm with user
read -p "This will delete e2e folders, .expo, and NX cache. Continue? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "Aborted."
  exit 1
fi

echo "📦 Deleting e2e test folders..."
rm -rf apps/backend-e2e/
rm -rf apps/clinician-web-e2e/
rm -rf apps/mobile-app-e2e/
echo "   ✅ E2E folders deleted"

echo "📦 Deleting .expo cache..."
rm -rf .expo/
echo "   ✅ .expo deleted"

echo "📦 Deleting NX cache..."
rm -rf .nx/
rm -rf node_modules/.cache/nx/
rm -rf tmp/
echo "   ✅ NX cache deleted"

echo "📦 Deleting backup files..."
rm -f nx-packages-before.txt
rm -f nx.json.backup
find . -name "project.json.backup" -delete 2>/dev/null || true
echo "   ✅ Backup files deleted"

echo ""
echo "✅ Cleanup complete!"
echo ""
echo "📋 Next steps:"
echo "   1. Update .gitignore (remove NX-specific entries)"
echo "   2. Commit deletions: git add -A && git commit -m 'chore: Clean up NX artifacts'"
echo "   3. Verify build still works: npm run build:backend"
echo ""

