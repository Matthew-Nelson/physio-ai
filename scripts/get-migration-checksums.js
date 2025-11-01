#!/usr/bin/env node
/**
 * Generate checksums for migration files
 * This creates the SQL needed to bootstrap production migration tracking
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function calculateChecksum(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

const migrationsDir = path.join(__dirname, '..', 'apps', 'backend', 'migrations');
const migrationFiles = fs.readdirSync(migrationsDir)
  .filter(file => file.endsWith('.sql') && !file.endsWith('.rollback.sql'))
  .sort();

console.log('-- ============================================');
console.log('-- Migration Checksums for Bootstrap');
console.log('-- ============================================');
console.log('');
console.log('-- Copy these INSERT statements to bootstrap production:');
console.log('');

console.log(`INSERT INTO schema_migrations (filename, checksum, applied_at, execution_time_ms, applied_by)`);
console.log('VALUES');

const values = migrationFiles.map((file, index) => {
  const filePath = path.join(migrationsDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  const checksum = calculateChecksum(content);

  const isLast = index === migrationFiles.length - 1;
  const comma = isLast ? ';' : ',';

  return `  ('${file}', '${checksum}', NOW() - INTERVAL '1 hour', 10, 'manual_bootstrap')${comma}`;
});

console.log(values.join('\n'));
console.log('');
console.log('-- Individual checksums for reference:');
migrationFiles.forEach((file) => {
  const filePath = path.join(migrationsDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  const checksum = calculateChecksum(content);
  console.log(`-- ${file}: ${checksum}`);
});
