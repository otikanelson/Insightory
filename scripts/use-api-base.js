#!/usr/bin/env node

/**
 * Migration script: Replace hardcoded API URLs with API_BASE from config/api.ts
 * This fixes issues where files were reading process.env.EXPO_PUBLIC_API_URL directly
 * and helps consolidate API configuration to a single source of truth.
 */

const fs = require('fs');
const path = require('path');

const filesToUpdate = [
  'app/(tabs)/product-stats/[id].tsx',
  'app/(tabs)/add-products.tsx',
  'app/(tabs)/index.tsx',
  'app/(tabs)/inventory.tsx',
  'app/(tabs)/profile.tsx',
  'app/(tabs)/scan.tsx',
  'app/admin/product/[id].tsx',
  'app/admin/settings/alerts.tsx',
  'app/admin/settings/data.tsx',
  'app/admin/settings/profile.tsx',
  'app/admin/settings/security.tsx',
  'app/admin/staff/[id]/permissions.tsx',
  'app/admin/add-products.tsx',
  'app/admin/inventory.tsx',
  'app/admin/sales.tsx',
  'app/admin/scan.tsx',
  'app/admin/stats.tsx',
  'app/auth/setup.tsx',
  'app/auth/staff-register.tsx',
  'app/author/store/[id].tsx',
  'app/author/dashboard.tsx',
  'app/product/[id]/sales.tsx',
  'app/ai-info.tsx',
  'hooks/useAIPredictions.ts',
  'hooks/useAlerts.ts',
  'hooks/useAnalytics.ts',
  'hooks/useImageUpload.ts',
  'hooks/useInventoryActions.ts',
  'hooks/useProducts.ts',
  'context/AuthContext.tsx',
  'utils/securityPINCheck.ts',
];

const projectRoot = path.resolve(__dirname, '..');

function ensureApiImport(content) {
  // Check if API_URL is already imported from config/api
  if (content.includes("from '@/config/api'") || content.includes('from "../../config/api"')) {
    return content;
  }

  // Find the first import statement
  const importMatch = content.match(/^import\s+/m);
  if (!importMatch) {
    console.warn('  Warning: Could not find import statement to add API_URL import');
    return content;
  }

  // Determine the import path based on file depth
  let importPath = '@/config/api';

  // Add the import at the beginning after any existing imports
  const lines = content.split('\n');
  let insertIndex = 0;

  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('import ')) {
      insertIndex = i + 1;
    } else if (lines[i].startsWith('export ') || lines[i].trim().startsWith('//') === false && lines[i].trim() !== '') {
      break;
    }
  }

  // Check if there's already a @/config/api import
  if (content.includes("from '@/config/api'")) {
    return content;
  }

  // Add the import
  lines.splice(insertIndex, 0, `import { API_URL } from '@/config/api';`);
  return lines.join('\n');
}

function migrateFile(filePath) {
  const fullPath = path.join(projectRoot, filePath);

  if (!fs.existsSync(fullPath)) {
    console.warn(`✗ File not found: ${filePath}`);
    return false;
  }

  let content = fs.readFileSync(fullPath, 'utf-8');
  const originalContent = content;

  // Skip if file doesn't use axios or API URLs
  if (!content.includes('axios') && !content.includes('process.env.EXPO_PUBLIC_API_URL')) {
    return false;
  }

  // Add import for API_URL if not present
  content = ensureApiImport(content);

  // Replace common patterns
  // 1. Replace backticks with undefined/ pattern
  content = content.replace(
    /`\$\{process\.env\.EXPO_PUBLIC_API_URL \|\| '.*?'\}([^`]*)`/g,
    '`${API_URL}$1`'
  );

  // 2. Replace direct process.env.EXPO_PUBLIC_API_URL references
  content = content.replace(
    /process\.env\.EXPO_PUBLIC_API_URL \|\| '.*?'/g,
    'API_URL'
  );

  // 3. Handle template literals with localhost or undefined
  content = content.replace(
    /`undefined\/(.+?)`/g,
    '`${API_URL}/$1`'
  );

  // 4. Replace localhost:8000 patterns in URLs (if used in template literals)
  // This is safer - only in string contexts that look like API calls
  content = content.replace(
    /`http:\/\/localhost:8000\/api(\S*)`/g,
    '`${API_URL}$1`'
  );

  if (content === originalContent) {
    return false;
  }

  fs.writeFileSync(fullPath, content, 'utf-8');
  return true;
}

// Main execution
console.log('🔄 Migrating API configuration to use API_BASE...\n');

let updated = 0;
let skipped = 0;

filesToUpdate.forEach(filePath => {
  if (migrateFile(filePath)) {
    console.log(`✓ Updated: ${filePath}`);
    updated++;
  } else {
    skipped++;
  }
});

console.log(`\n✅ Migration complete!`);
console.log(`   Updated: ${updated} files`);
console.log(`   Skipped: ${skipped} files (no changes needed)`);
console.log(`\nReminder: Ensure API_URL is imported in updated files from '@/config/api'`);
