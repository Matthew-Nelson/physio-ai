#!/usr/bin/env node

/**
 * CSV to JSON Converter for Notion Epics/Stories (Zero Dependencies)
 *
 * Usage:
 *   node scripts/epic/csv-to-json.js
 *
 * This script:
 * 1. Parses Notion CSV exports (Stories and Epics) using built-in Node.js
 * 2. Converts to JSON format with AI agent metadata
 * 3. Generates one JSON file per epic in epics/active/
 * 4. Preserves all Notion fields for potential future export
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ============================================================================
// Configuration
// ============================================================================

const EPICS_DIR = path.join(__dirname, '../../epics');
const RAW_DIR = path.join(EPICS_DIR, 'raw');
const ACTIVE_DIR = path.join(EPICS_DIR, 'active');
const METADATA_FILE = path.join(EPICS_DIR, 'metadata.json');
const SCHEMA_VERSION = '1.0.0';

// ============================================================================
// Simple CSV Parser (no dependencies)
// ============================================================================

function parseCSV(csvContent) {
  const lines = csvContent.split('\n').filter(line => line.trim());
  if (lines.length === 0) return [];

  // Parse header (handle quoted fields)
  const headers = parseCSVLine(lines[0]);

  // Parse rows
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === 0) continue;

    const row = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] || '';
    });
    rows.push(row);
  }

  return rows;
}

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote
        current += '"';
        i++; // Skip next quote
      } else {
        // Toggle quote mode
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      // End of field
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  // Push last field
  result.push(current.trim());

  return result;
}

// ============================================================================
// Helper Functions
// ============================================================================

function generateUUID() {
  return crypto.randomUUID();
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseEpicColumn(value) {
  // Format: "Epic Name (https://notion.so/...)"
  if (!value || value === '') return { name: null, url: null };

  const match = value.match(/^(.+?)\s*\((https?:\/\/.+?)\)$/);
  if (match) {
    return { name: match[1].trim(), url: match[2].trim() };
  }
  return { name: value.trim(), url: null };
}

function parseBlockers(value) {
  // Multi-select field: "None" or "Waiting on BE, Waiting on Decision"
  if (!value || value === '') return ['None'];

  return value.split(',').map(b => b.trim()).filter(b => b);
}

function parseProgress(value) {
  // Notion exports as "65%" - convert to 0.65
  if (!value || value === '') return 0;

  const match = value.match(/^(\d+)%$/);
  if (match) {
    return parseInt(match[1], 10) / 100;
  }

  // Try parsing as decimal
  const num = parseFloat(value);
  return isNaN(num) ? 0 : num;
}

function parseDate(value) {
  // Notion exports dates as "February 15, 2025" or "2025-02-15"
  if (!value || value === '') return null;

  try {
    const date = new Date(value);
    if (isNaN(date.getTime())) return null;

    // Return in YYYY-MM-DD format
    return date.toISOString().split('T')[0];
  } catch (e) {
    console.warn(`Failed to parse date: ${value}`);
    return null;
  }
}

function findMostRecentCSV(pattern) {
  const files = fs.readdirSync(RAW_DIR)
    .filter(f => f.endsWith('.csv') && f.includes(pattern))
    .map(f => ({
      name: f,
      path: path.join(RAW_DIR, f),
      mtime: fs.statSync(path.join(RAW_DIR, f)).mtime,
    }))
    .sort((a, b) => b.mtime - a.mtime);

  return files.length > 0 ? files[0].path : null;
}

// ============================================================================
// CSV Parsing
// ============================================================================

function parseStoriesCSV(filePath) {
  console.log(`📖 Parsing Stories CSV: ${path.basename(filePath)}`);

  const csvContent = fs.readFileSync(filePath, 'utf-8')
    .replace(/^\uFEFF/, ''); // Remove BOM

  const records = parseCSV(csvContent);

  const stories = records.map(row => {
    const epicInfo = parseEpicColumn(row.Epic || '');
    const blockers = parseBlockers(row.Blockers || '');

    return {
      // Notion fields
      name: row.Name || '',
      // Note: Notion exports use 'Assigned Agent' field
      // Dashboard automatically maps this to 'expertise' field for new workflow
      // See epics/types.ts and generate-dashboard.js for migration details
      assignedAgent: row['Assigned Agent'] || null,
      blockers: blockers,
      description: row.Description || '',
      effort: row.Effort || null,
      epic: epicInfo.name || 'Uncategorized',
      epicUrl: epicInfo.url || null,
      priorityOrder: parseInt(row['Priority Order'], 10) || 999,
      status: row.Status || 'To Do',
      vertical: row.Vertical || '',

      // Local management fields
      id: generateUUID(),
      importedAt: new Date().toISOString(),
      lastModified: new Date().toISOString(),
      syncStatus: 'synced',
      localChanges: [],
      aiNotes: [],
    };
  });

  console.log(`  ✓ Parsed ${stories.length} stories`);
  return stories;
}

function parseEpicsCSV(filePath) {
  console.log(`📖 Parsing Epics CSV: ${path.basename(filePath)}`);

  const csvContent = fs.readFileSync(filePath, 'utf-8')
    .replace(/^\uFEFF/, ''); // Remove BOM

  const records = parseCSV(csvContent);

  const epics = records.map(row => {
    return {
      // Notion fields
      name: row.Name || '',
      description: row.Description || '',
      owner: row.Owner || '',
      priority: row.Priority || 'P3',
      progress: parseProgress(row.Progress || '0'),
      status: row.Status || 'Not Started',
      targetRelease: parseDate(row['Target Release'] || ''),

      // Local management fields
      notionUrl: null,
      lastSyncedAt: new Date().toISOString(),
      stories: [],
    };
  });

  console.log(`  ✓ Parsed ${epics.length} epics`);
  return epics;
}

// ============================================================================
// Linking & File Generation
// ============================================================================

function linkStoriesToEpics(stories, epics) {
  console.log(`🔗 Linking stories to epics...`);

  // Create a map of epic name -> epic object
  const epicMap = new Map();
  epics.forEach(epic => {
    epicMap.set(epic.name, epic);
  });

  // Add uncategorized epic if any stories have no epic
  const uncategorizedStories = stories.filter(s => !s.epic || s.epic === 'Uncategorized' || !epicMap.has(s.epic));
  if (uncategorizedStories.length > 0) {
    const uncategorized = {
      name: 'Uncategorized',
      description: 'Stories without an assigned epic',
      owner: 'None',
      priority: 'P3',
      progress: 0,
      status: 'Not Started',
      targetRelease: null,
      notionUrl: null,
      lastSyncedAt: new Date().toISOString(),
      stories: [],
    };
    epics.push(uncategorized);
    epicMap.set('Uncategorized', uncategorized);
  }

  // Link stories to epics
  stories.forEach(story => {
    const epicName = story.epic || 'Uncategorized';
    const epic = epicMap.get(epicName);

    if (epic) {
      epic.stories.push(story);
    } else {
      console.warn(`  ⚠️  Story "${story.name}" references unknown epic "${epicName}"`);
      // Add to uncategorized
      epicMap.get('Uncategorized').stories.push(story);
    }
  });

  // Sort stories within each epic by priority order
  epics.forEach(epic => {
    epic.stories.sort((a, b) => a.priorityOrder - b.priorityOrder);
  });

  console.log(`  ✓ Linked ${stories.length} stories to ${epics.length} epics`);
  return epics;
}

function writeEpicFiles(epics) {
  console.log(`💾 Writing epic JSON files...`);

  // Ensure active directory exists
  if (!fs.existsSync(ACTIVE_DIR)) {
    fs.mkdirSync(ACTIVE_DIR, { recursive: true });
  }

  const timestamp = new Date().toISOString();

  epics.forEach(epic => {
    const slug = slugify(epic.name);
    const filePath = path.join(ACTIVE_DIR, `${slug}.json`);

    const epicFile = {
      epic: epic,
      metadata: {
        version: SCHEMA_VERSION,
        lastImportedAt: timestamp,
        lastExportedAt: null,
      },
    };

    fs.writeFileSync(filePath, JSON.stringify(epicFile, null, 2), 'utf-8');
    console.log(`  ✓ ${slug}.json (${epic.stories.length} stories)`);
  });

  console.log(`  ✓ Wrote ${epics.length} epic files`);
}

function updateImportMetadata(storiesFile, epicsFile, storiesCount, epicsCount) {
  let metadata = { imports: [], lastImport: null };

  if (fs.existsSync(METADATA_FILE)) {
    metadata = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf-8'));
  }

  const importRecord = {
    timestamp: new Date().toISOString(),
    storiesFile: path.basename(storiesFile),
    epicsFile: path.basename(epicsFile),
    storiesImported: storiesCount,
    epicsImported: epicsCount,
  };

  metadata.imports.push(importRecord);
  metadata.lastImport = importRecord.timestamp;

  fs.writeFileSync(METADATA_FILE, JSON.stringify(metadata, null, 2), 'utf-8');
  console.log(`✓ Updated import metadata`);
}

// ============================================================================
// Main
// ============================================================================

function main() {
  console.log('🚀 Notion CSV → JSON Converter (Zero Dependencies)\n');

  // Find CSV files
  const storiesFile = findMostRecentCSV('Stories');
  const epicsFile = findMostRecentCSV('Epics');

  if (!storiesFile) {
    console.error('❌ No Stories CSV found in epics/raw/');
    console.error('   Please export Stories from Notion and place in epics/raw/');
    process.exit(1);
  }

  if (!epicsFile) {
    console.error('❌ No Epics CSV found in epics/raw/');
    console.error('   Please export Epics from Notion and place in epics/raw/');
    process.exit(1);
  }

  console.log(`📁 Stories: ${path.basename(storiesFile)}`);
  console.log(`📁 Epics: ${path.basename(epicsFile)}`);
  console.log('');

  // Parse CSVs
  const stories = parseStoriesCSV(storiesFile);
  const epics = parseEpicsCSV(epicsFile);

  console.log('');

  // Link and write files
  const linkedEpics = linkStoriesToEpics(stories, epics);
  writeEpicFiles(linkedEpics);

  console.log('');

  // Update metadata
  updateImportMetadata(storiesFile, epicsFile, stories.length, epics.length);

  console.log('\n✅ Import complete!');
  console.log(`   ${linkedEpics.length} epics with ${stories.length} total stories`);
  console.log(`   JSON files written to: epics/active/\n`);
}

main();
