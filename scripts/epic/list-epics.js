#!/usr/bin/env node

/**
 * List Epics and Stories
 *
 * Usage:
 *   node scripts/epic/list-epics.js [--epic epic-name] [--status status] [--agent agent-name]
 *
 * Options:
 *   --epic NAME       Show only specific epic
 *   --status STATUS   Filter stories by status (e.g., "To Do", "In Progress")
 *   --agent AGENT     Filter stories by assigned agent
 *   --verbose         Show full story details
 */

const fs = require('fs');
const path = require('path');

// ============================================================================
// Configuration
// ============================================================================

const EPICS_DIR = path.join(__dirname, '../../epics');
const ACTIVE_DIR = path.join(EPICS_DIR, 'active');

// ============================================================================
// Helper Functions
// ============================================================================

function readEpicFiles() {
  if (!fs.existsSync(ACTIVE_DIR)) {
    console.error('❌ No active directory found. Run csv-to-json.js first.');
    process.exit(1);
  }

  const files = fs.readdirSync(ACTIVE_DIR).filter(f => f.endsWith('.json'));

  if (files.length === 0) {
    console.error('❌ No epic JSON files found. Run csv-to-json.js first.');
    process.exit(1);
  }

  const epics = [];

  files.forEach(file => {
    const filePath = path.join(ACTIVE_DIR, file);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    epics.push(data);
  });

  return epics;
}

function filterStories(stories, filters) {
  let filtered = stories;

  if (filters.status) {
    filtered = filtered.filter(s => s.status === filters.status);
  }

  if (filters.agent) {
    filtered = filtered.filter(s => s.assignedAgent === filters.agent);
  }

  return filtered;
}

function getStatusEmoji(status) {
  const emojis = {
    'To Do': '⬜',
    'In Progress': '🔵',
    'Review': '🟡',
    'Done': '✅',
    'Blocked': '🔴',
    'Closed': '⚫',
  };
  return emojis[status] || '◻️';
}

function getEffortEmoji(effort) {
  const emojis = {
    XS: '⚡',
    S: '🔹',
    M: '🔸',
    L: '🟠',
    XL: '🔴',
  };
  return emojis[effort] || '◻️';
}

function formatBlockers(blockers) {
  if (!blockers || blockers.length === 0 || (blockers.length === 1 && blockers[0] === 'None')) {
    return '';
  }
  return `  🚧 ${blockers.join(', ')}`;
}

// ============================================================================
// Display Functions
// ============================================================================

function displayEpicSummary(epics, filters) {
  console.log('📊 Epic Summary\n');

  epics.forEach(epicData => {
    const epic = epicData.epic;
    const stories = filterStories(epic.stories, filters);

    if (filters.epicName && epic.name !== filters.epicName) {
      return;
    }

    const totalStories = epic.stories.length;
    const filteredCount = stories.length;

    console.log(`\n📦 ${epic.name}`);
    console.log(`   Priority: ${epic.priority} | Status: ${epic.status} | Progress: ${Math.round(epic.progress * 100)}%`);
    console.log(`   Target: ${epic.targetRelease || 'Not set'} | Owner: ${epic.owner}`);
    console.log(`   Stories: ${filteredCount}${filteredCount !== totalStories ? ` (${totalStories} total)` : ''}`);

    if (epic.description) {
      console.log(`   ${epic.description}`);
    }
  });

  console.log('\n');
}

function displayStories(epics, filters, verbose = false) {
  console.log('📋 Stories\n');

  epics.forEach(epicData => {
    const epic = epicData.epic;
    const stories = filterStories(epic.stories, filters);

    if (filters.epicName && epic.name !== filters.epicName) {
      return;
    }

    if (stories.length === 0) {
      return;
    }

    console.log(`\n📦 ${epic.name}`);
    console.log('─'.repeat(80));

    stories.forEach(story => {
      const statusEmoji = getStatusEmoji(story.status);
      const effortEmoji = story.effort ? getEffortEmoji(story.effort) : '';
      const agent = story.assignedAgent || 'unassigned';
      const blockers = formatBlockers(story.blockers);

      console.log(`\n${statusEmoji} ${story.name}`);
      console.log(`  [${story.vertical}] ${effortEmoji} ${story.effort || '?'} | ${agent} | P${story.priorityOrder}`);

      if (blockers) {
        console.log(blockers);
      }

      if (verbose) {
        if (story.description) {
          console.log(`  📝 ${story.description}`);
        }

        if (story.aiNotes.length > 0) {
          console.log(`  🤖 AI Notes:`);
          story.aiNotes.forEach(note => {
            const timestamp = new Date(note.timestamp).toLocaleString();
            console.log(`     • ${note.note} [${note.agent} at ${timestamp}]`);
          });
        }

        if (story.localChanges.length > 0) {
          console.log(`  🔄 Recent changes: ${story.localChanges.length}`);
        }

        console.log(`  🔗 Sync: ${story.syncStatus} | Modified: ${new Date(story.lastModified).toLocaleString()}`);
      }
    });
  });

  console.log('\n');
}

// ============================================================================
// Main
// ============================================================================

function main() {
  const args = process.argv.slice(2);

  const filters = {
    epicName: args.includes('--epic') ? args[args.indexOf('--epic') + 1] : null,
    status: args.includes('--status') ? args[args.indexOf('--status') + 1] : null,
    agent: args.includes('--agent') ? args[args.indexOf('--agent') + 1] : null,
  };

  const verbose = args.includes('--verbose');

  const epics = readEpicFiles();

  // Sort epics by priority
  epics.sort((a, b) => {
    const priorityOrder = { P0: 0, P1: 1, P2: 2, P3: 3 };
    return priorityOrder[a.epic.priority] - priorityOrder[b.epic.priority];
  });

  displayEpicSummary(epics, filters);
  displayStories(epics, filters, verbose);
}

main();
