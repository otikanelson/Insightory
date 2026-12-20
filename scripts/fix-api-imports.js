#!/usr/bin/env node

/**
 * Fix API imports in migrated files
 * Moves misplaced API_URL imports to the correct location
 */

const fs = require('fs');
const path = require('path');

const filesToUpdate = [
  'app/(tabs)/index.tsx',
  'app/(tabs)/inventory.tsx',
  'app/(tabs)/profile.tsx',
  'app/(tabs)/scan.tsx',
  'app/admin/add-products.tsx',
  'app/admin/inventory.tsx',
  'app/admin/product/[id].tsx',
  'app/admin/sales.tsx',
  'app/admin/scan.tsx',
  'app/admin/stats.tsx',
  'app/admin/settings/alerts.tsx',
  'app/admin/settings/data.tsx',
  'app/admin/settings/profile.tsx',
  'app/admin/settings/security.tsx',
  'app/admin/staff/[id]/permissions.tsx',
  'app/auth/setup.tsx',
  'app/auth/staff-register.tsx',
  'app/author/store/[id].tsx',
  'app/author/dashboard.tsx',
  'app/product/[id]/sales.tsx',
  'app/ai-info.tsx',
];

const projectRoot = path.resolve(__dirname, '..');

function fixApiImport(content) {
  // Check if it has the misplaced import
  if (!content.includes("import { API_URL } from '@/config/api';")) {
    return content;
  }

  // Remove the misplaced import from wherever it is
  content = content.replace("import { API_URL } from '@/config/api';\n", '');
  content = content.replace("import { API_URL } from '@/config/api';", '');

  // Find the first import statement
  const lines = content.split('\n');
  let insertIndex = 0;

  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('import ')) {
      insertIndex = i;
      break;
    }
  }

  // Insert at the first import position
  lines.splice(insertIndex, 0, "import { API_URL } from '@/config/api';");

  return lines.join('\n');
}

console.log('🔧 Fixing API imports...\n');

let updated = 0;

filesToUpdate.forEach(filePath => {
  const fullPath = path.join(projectRoot, filePath);

  if (!fs.existsSync(fullPath)) {
    console.warn(`✗ File not found: ${filePath}`);
    return;
  }

  const content = fs.readFileSync(fullPath, 'utf-8');
  const fixed = fixApiImport(content);

  if (fixed !== content) {
    fs.writeFileSync(fullPath, fixed, 'utf-8');
    console.log(`✓ Fixed: ${filePath}`);
    updated++;
  }
});

console.log(`\n✅ Fixed ${updated} files`);
