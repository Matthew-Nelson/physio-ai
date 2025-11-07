/**
 * Epic Helper Library for AI Agents
 *
 * Import this in agent workflows to:
 * - Read epic JSON files
 * - Update story status
 * - Add AI notes
 * - Track changes
 * - Create new stories
 *
 * Usage in agent context:
 *   const { getMyStories, updateStoryStatus, addAINote } = require('./scripts/epic/epic-helpers.js');
 */

const fs = require('fs');
const path = require('path');

const EPICS_DIR = path.join(__dirname, '../../epics');
const ACTIVE_DIR = path.join(EPICS_DIR, 'active');

// ============================================================================
// Read Operations
// ============================================================================

/**
 * Get all epic files
 * @returns {Array} Array of epic data objects
 */
function getAllEpics() {
  if (!fs.existsSync(ACTIVE_DIR)) {
    return [];
  }

  const files = fs.readdirSync(ACTIVE_DIR).filter(f => f.endsWith('.json'));

  return files.map(file => {
    const filePath = path.join(ACTIVE_DIR, file);
    return {
      file,
      filePath,
      data: JSON.parse(fs.readFileSync(filePath, 'utf-8')),
    };
  });
}

/**
 * Get stories assigned to a specific agent
 * @param {string} agentName - Name of the agent (e.g., 'backend-architect')
 * @param {string} status - Optional status filter (e.g., 'To Do', 'In Progress')
 * @returns {Array} Array of story objects with epic context
 */
function getMyStories(agentName, status = null) {
  const epics = getAllEpics();
  const stories = [];

  epics.forEach(({ file, data }) => {
    data.epic.stories.forEach(story => {
      if (story.assignedAgent === agentName) {
        if (!status || story.status === status) {
          stories.push({
            ...story,
            epicName: data.epic.name,
            epicFile: file,
          });
        }
      }
    });
  });

  // Sort by priority order
  stories.sort((a, b) => a.priorityOrder - b.priorityOrder);

  return stories;
}

/**
 * Get next story to work on (lowest priority order, To Do status)
 * @param {string} agentName - Name of the agent
 * @returns {Object|null} Next story to work on, or null if none available
 */
function getNextStory(agentName) {
  const todoStories = getMyStories(agentName, 'To Do');

  // Filter out blocked stories
  const availableStories = todoStories.filter(story => {
    return !story.blockers || story.blockers.length === 0 || story.blockers[0] === 'None';
  });

  return availableStories.length > 0 ? availableStories[0] : null;
}

/**
 * Get stories by status across all epics
 * @param {string} status - Status to filter by
 * @returns {Array} Array of story objects with epic context
 */
function getStoriesByStatus(status) {
  const epics = getAllEpics();
  const stories = [];

  epics.forEach(({ file, data }) => {
    data.epic.stories.forEach(story => {
      if (story.status === status) {
        stories.push({
          ...story,
          epicName: data.epic.name,
          epicFile: file,
        });
      }
    });
  });

  return stories;
}

// ============================================================================
// Write Operations
// ============================================================================

/**
 * Update a story's status
 * @param {string} storyId - UUID of the story
 * @param {string} newStatus - New status value
 * @param {string} agentName - Name of the agent making the change
 * @param {string} notes - Optional notes about the status change
 * @returns {boolean} Success status
 */
function updateStoryStatus(storyId, newStatus, agentName, notes = '') {
  const epics = getAllEpics();

  for (const { filePath, data } of epics) {
    const story = data.epic.stories.find(s => s.id === storyId);

    if (story) {
      const oldStatus = story.status;

      // Update status
      story.status = newStatus;
      story.lastModified = new Date().toISOString();
      story.syncStatus = 'modified';

      // Log change
      story.localChanges.push({
        timestamp: new Date().toISOString(),
        agent: agentName,
        field: 'status',
        oldValue: oldStatus,
        newValue: newStatus,
        notes: notes,
      });

      // Write back to file
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');

      return true;
    }
  }

  return false;
}

/**
 * Add an AI note to a story
 * @param {string} storyId - UUID of the story
 * @param {string} agentName - Name of the agent adding the note
 * @param {string} note - Note content
 * @returns {boolean} Success status
 */
function addAINote(storyId, agentName, note) {
  const epics = getAllEpics();

  for (const { filePath, data } of epics) {
    const story = data.epic.stories.find(s => s.id === storyId);

    if (story) {
      story.aiNotes.push({
        timestamp: new Date().toISOString(),
        agent: agentName,
        note: note,
      });

      story.lastModified = new Date().toISOString();
      story.syncStatus = 'modified';

      // Write back to file
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');

      return true;
    }
  }

  return false;
}

/**
 * Update multiple fields of a story
 * @param {string} storyId - UUID of the story
 * @param {Object} updates - Object with field names and new values
 * @param {string} agentName - Name of the agent making changes
 * @param {string} notes - Optional notes about the changes
 * @returns {boolean} Success status
 */
function updateStory(storyId, updates, agentName, notes = '') {
  const epics = getAllEpics();

  for (const { filePath, data } of epics) {
    const story = data.epic.stories.find(s => s.id === storyId);

    if (story) {
      // Track each field change
      Object.keys(updates).forEach(field => {
        if (story.hasOwnProperty(field)) {
          const oldValue = story[field];
          story[field] = updates[field];

          story.localChanges.push({
            timestamp: new Date().toISOString(),
            agent: agentName,
            field: field,
            oldValue: oldValue,
            newValue: updates[field],
            notes: notes,
          });
        }
      });

      story.lastModified = new Date().toISOString();
      story.syncStatus = 'modified';

      // Write back to file
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');

      return true;
    }
  }

  return false;
}

/**
 * Create a new story in an epic
 * @param {string} epicName - Name of the epic
 * @param {Object} storyData - Story data (name, description, etc.)
 * @param {string} agentName - Name of the agent creating the story
 * @returns {string|null} Story ID if successful, null otherwise
 */
function createStory(epicName, storyData, agentName) {
  const epics = getAllEpics();
  const epicFile = epics.find(e => e.data.epic.name === epicName);

  if (!epicFile) {
    console.error(`Epic "${epicName}" not found`);
    return null;
  }

  const crypto = require('crypto');
  const storyId = crypto.randomUUID();

  const newStory = {
    name: storyData.name || 'Untitled Story',
    assignedAgent: storyData.assignedAgent || null,
    blockers: storyData.blockers || ['None'],
    description: storyData.description || '',
    effort: storyData.effort || null,
    epic: epicName,
    epicUrl: epicFile.data.epic.notionUrl,
    priorityOrder: storyData.priorityOrder || 999,
    status: storyData.status || 'To Do',
    vertical: storyData.vertical || '',

    // Local management fields
    id: storyId,
    importedAt: new Date().toISOString(),
    lastModified: new Date().toISOString(),
    syncStatus: 'new',
    localChanges: [],
    aiNotes: [{
      timestamp: new Date().toISOString(),
      agent: agentName,
      note: `Story created by ${agentName}`,
    }],
  };

  epicFile.data.epic.stories.push(newStory);

  // Write back to file
  fs.writeFileSync(epicFile.filePath, JSON.stringify(epicFile.data, null, 2), 'utf-8');

  return storyId;
}

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Get a summary of work for an agent
 * @param {string} agentName - Name of the agent
 * @returns {Object} Summary object with counts and lists
 */
function getWorkSummary(agentName) {
  const allStories = getMyStories(agentName);

  const summary = {
    total: allStories.length,
    toDo: allStories.filter(s => s.status === 'To Do').length,
    inProgress: allStories.filter(s => s.status === 'In Progress').length,
    review: allStories.filter(s => s.status === 'Review').length,
    done: allStories.filter(s => s.status === 'Done').length,
    blocked: allStories.filter(s => s.status === 'Blocked').length,
    nextStory: getNextStory(agentName),
    stories: allStories,
  };

  return summary;
}

/**
 * Format work summary as readable text
 * @param {string} agentName - Name of the agent
 * @returns {string} Formatted summary text
 */
function formatWorkSummary(agentName) {
  const summary = getWorkSummary(agentName);

  let text = `📋 Work Summary for ${agentName}\n\n`;
  text += `Total Stories: ${summary.total}\n`;
  text += `  ⬜ To Do: ${summary.toDo}\n`;
  text += `  🔵 In Progress: ${summary.inProgress}\n`;
  text += `  🟡 Review: ${summary.review}\n`;
  text += `  ✅ Done: ${summary.done}\n`;
  text += `  🔴 Blocked: ${summary.blocked}\n\n`;

  if (summary.nextStory) {
    text += `📌 Next Story:\n`;
    text += `  ${summary.nextStory.name}\n`;
    text += `  Epic: ${summary.nextStory.epicName}\n`;
    text += `  Effort: ${summary.nextStory.effort || 'Unknown'}\n`;
    text += `  Priority: ${summary.nextStory.priorityOrder}\n`;
    if (summary.nextStory.description) {
      text += `  Description: ${summary.nextStory.description}\n`;
    }
  } else {
    text += `No available stories to work on.\n`;
  }

  return text;
}

// ============================================================================
// Exports
// ============================================================================

module.exports = {
  // Read operations
  getAllEpics,
  getMyStories,
  getNextStory,
  getStoriesByStatus,
  getWorkSummary,
  formatWorkSummary,

  // Write operations
  updateStoryStatus,
  addAINote,
  updateStory,
  createStory,
};
