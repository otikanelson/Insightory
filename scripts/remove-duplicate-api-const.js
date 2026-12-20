#!/usr/bin/env node

/**
 * Remove duplicate const API_URL = API_URL declarations
 * These conflict with the imported API_URL
 */

const fs = require('fs');
const path = require('path');

const filesToUpdate = [
  'app/admin/settings/alerts.tsx',
  'app/admin/settings/data.tsx',
  'app/admin/settings/security.tsx',
  'app/admin/stats.tsx',
  'app/auth/setup.tsx',
  'app/auth/staff-register.tsx',
  'app/author/dashboard.tsx',
  'app/author/store/[id].tsx',
  'context/AuthContext.tsx',
];

const projectRoot = path.resolve(__dirname, '..');

console.log('🔧 Removing duplicate const API_URL declarations...\n');

let updated = 0;

filesToUpdate.forEach(filePath => {
  const fullPath = path.join(projectRoot, filePath);

  if (!fs.existsSync(fullPath)) {
    console.warn(`✗ File not found: ${filePath}`);
    return;
  }

  let content = fs.readFileSync(fullPath, 'utf-8');
  const originalContent = content;

  // Remove duplicate const API_URL = API_URL; (or similar variants)
  content = content.replace(/const API_URL = (?:process\.env\.EXPO_PUBLIC_API_URL \|\| ['"][^'"]*['"]|API_URL);?\n*/g, '');
  content = content.replace(/const WS_URL = .*?\n*/g, '');

  // Also handle the old patterns
  content = content.replace(/const API_URL = process\.env\.EXPO_PUBLIC_API_URL \|\| "http:\/\/localhost:8000\/api";\n/g, '');

  if (content !== originalContent) {
    fs.writeFileSync(fullPath, content, 'utf-8');
    console.log(`✓ Fixed: ${filePath}`);
    updated++;
  }
});

console.log(`\n✅ Fixed ${updated} files`);
