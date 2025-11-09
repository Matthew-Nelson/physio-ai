#!/usr/bin/env node

/**
 * Generate HTML Dashboard for Epics
 *
 * Creates a dense, information-rich HTML dashboard with collapsible stories
 */

const fs = require('fs');
const path = require('path');

const EPICS_DIR = path.join(__dirname, '../../epics');
const ACTIVE_DIR = path.join(EPICS_DIR, 'active');
const BACKLOG_DIR = path.join(EPICS_DIR, 'backlog');
const OUTPUT_FILE = path.join(EPICS_DIR, 'dashboard.html');

function readEpics() {
  const directories = [];

  // Always read all directories (both active and backlog)
  if (fs.existsSync(ACTIVE_DIR)) {
    directories.push({ dir: ACTIVE_DIR, label: 'active' });
  }

  if (fs.existsSync(BACKLOG_DIR)) {
    directories.push({ dir: BACKLOG_DIR, label: 'backlog' });
  }

  if (directories.length === 0) {
    console.error('❌ No epic directories found. Run npm run epic:import first.');
    process.exit(1);
  }

  let allEpics = [];

  // Read epics from all directories
  directories.forEach(({ dir, label }) => {
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));

    files.forEach(file => {
      const filePath = path.join(dir, file);
      const epicData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      // Add metadata about which directory this epic came from
      epicData._epicLocation = label;
      allEpics.push(epicData);
    });
  });

  if (allEpics.length === 0) {
    console.error('❌ No epic JSON files found.');
    process.exit(1);
  }

  // Sort by priority
  allEpics.sort((a, b) => {
    const priorityOrder = { P0: 0, P1: 1, P2: 2, P3: 3 };
    return priorityOrder[a.epic.priority] - priorityOrder[b.epic.priority];
  });

  return allEpics;
}

function loadSpecialistPrompts() {
  const promptsDir = path.join(__dirname, '../../.claude/prompts');
  const prompts = {};

  try {
    if (fs.existsSync(path.join(promptsDir, 'frontend-specialist.md'))) {
      prompts.frontend = fs.readFileSync(path.join(promptsDir, 'frontend-specialist.md'), 'utf-8');
    }
    if (fs.existsSync(path.join(promptsDir, 'backend-specialist.md'))) {
      prompts.backend = fs.readFileSync(path.join(promptsDir, 'backend-specialist.md'), 'utf-8');
    }
    if (fs.existsSync(path.join(promptsDir, 'code-quality-reviewer.md'))) {
      prompts.quality = fs.readFileSync(path.join(promptsDir, 'code-quality-reviewer.md'), 'utf-8');
    }
    if (fs.existsSync(path.join(promptsDir, 'product-strategy.md'))) {
      prompts.product = fs.readFileSync(path.join(promptsDir, 'product-strategy.md'), 'utf-8');
    }
    // Fullstack uses both frontend and backend prompts
    if (prompts.frontend && prompts.backend) {
      prompts.fullstack = `${prompts.frontend}\n\n---\n\n${prompts.backend}`;
    }
  } catch (err) {
    console.warn('⚠️  Warning: Could not load specialist prompts:', err.message);
  }

  return prompts;
}

function generateHTML(epics) {
  const specialistPrompts = loadSpecialistPrompts();
  const epicData = JSON.stringify(epics);
  const promptsData = JSON.stringify(specialistPrompts);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Physio AI - Product Roadmap</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: #f5f5f5;
      padding: 1rem;
      font-size: 14px;
      line-height: 1.5;
    }

    .container {
      max-width: 1600px;
      margin: 0 auto;
      background: white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 1.5rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
    }

    .header-title {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    h1 {
      font-size: 1.75rem;
      font-weight: 700;
    }

    .view-toggle {
      display: flex;
      gap: 0.5rem;
      background: rgba(255, 255, 255, 0.15);
      padding: 0.25rem;
      border-radius: 6px;
    }

    .view-toggle label {
      padding: 0.4rem 1rem;
      border-radius: 4px;
      font-size: 0.875rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      color: rgba(255, 255, 255, 0.7);
    }

    .view-toggle input[type="radio"] {
      display: none;
    }

    .view-toggle input[type="radio"]:checked + label {
      background: rgba(255, 255, 255, 0.95);
      color: #667eea;
    }

    .view-toggle label:hover {
      color: white;
    }

    .filters {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
    }

    select, input {
      padding: 0.4rem 0.75rem;
      border: 1px solid rgba(255,255,255,0.3);
      border-radius: 4px;
      font-size: 0.875rem;
      background: rgba(255,255,255,0.95);
      min-width: 120px;
    }

    input {
      min-width: 200px;
    }

    .stats {
      display: flex;
      gap: 1.5rem;
      padding: 1rem 1.5rem;
      background: #fafafa;
      border-bottom: 1px solid #e0e0e0;
      font-size: 0.875rem;
    }

    .stat {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .stat-label {
      color: #666;
    }

    .stat-value {
      font-weight: 700;
      color: #333;
    }

    .epic-container {
      border-bottom: 2px solid #e0e0e0;
    }

    .epic-header {
      display: flex;
      align-items: center;
      padding: 1rem 1.5rem;
      background: #fafafa;
      cursor: pointer;
      user-select: none;
      transition: background 0.2s;
      gap: 1rem;
    }

    .epic-header:hover {
      background: #f0f0f0;
    }

    .epic-toggle {
      font-size: 1.2rem;
      color: #666;
      width: 20px;
      transition: transform 0.2s;
    }

    .epic-container.collapsed .epic-toggle {
      transform: rotate(-90deg);
    }

    .epic-info {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .epic-name {
      font-weight: 700;
      font-size: 1rem;
      color: #333;
    }

    .epic-meta {
      display: flex;
      gap: 0.75rem;
      align-items: center;
      font-size: 0.8rem;
      color: #666;
    }

    .badge {
      padding: 0.2rem 0.5rem;
      border-radius: 3px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .badge-p0 { background: #ffebee; color: #c62828; }
    .badge-p1 { background: #fff3e0; color: #e65100; }
    .badge-p2 { background: #fff9c4; color: #f57f17; }
    .badge-p3 { background: #f5f5f5; color: #616161; }

    .badge-active { background: #e8f5e9; color: #2e7d32; }
    .badge-backlog { background: #e3f2fd; color: #1565c0; }

    .progress-bar {
      width: 100px;
      height: 6px;
      background: #e0e0e0;
      border-radius: 3px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
    }

    .stories-container {
      display: none;
    }

    .epic-container:not(.collapsed) .stories-container {
      display: block;
    }

    .story-row {
      display: grid;
      grid-template-columns: 40px 40px 60px minmax(300px, 1fr) 120px 80px 80px 100px 40px;
      gap: 1rem;
      padding: 0.75rem 1.5rem;
      border-bottom: 1px solid #f0f0f0;
      align-items: center;
      font-size: 0.875rem;
      cursor: pointer;
      transition: background 0.15s;
    }

    .story-row:hover {
      background: #fafafa;
    }

    .story-row.expanded {
      background: #f5f5ff;
    }

    .story-priority {
      font-weight: 700;
      color: #667eea;
      text-align: center;
    }

    .story-status {
      font-size: 1.2rem;
      text-align: center;
    }

    .story-effort {
      text-align: center;
      font-weight: 600;
      color: #666;
    }

    .story-name {
      font-weight: 500;
      color: #333;
    }

    .story-agent {
      font-size: 0.8rem;
      color: #666;
    }

    .story-vertical {
      font-size: 0.8rem;
      color: #666;
      text-align: center;
    }

    .story-blockers {
      font-size: 0.75rem;
      color: #d32f2f;
    }

    .copy-button {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1.2rem;
      color: #667eea;
      padding: 0.25rem;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .copy-button:hover {
      color: #764ba2;
      transform: scale(1.1);
    }

    .copy-button:active {
      transform: scale(0.95);
    }

    .copy-button.copied {
      color: #4caf50;
    }

    .story-details {
      display: none;
      grid-column: 1 / -1;
      padding: 1rem 1.5rem;
      background: #f9f9ff;
      border-top: 1px solid #e8e8ff;
      font-size: 0.85rem;
    }

    .story-row.expanded .story-details {
      display: block;
    }

    .detail-section {
      margin-bottom: 1rem;
    }

    .detail-section:last-child {
      margin-bottom: 0;
    }

    .detail-label {
      font-weight: 700;
      color: #555;
      margin-bottom: 0.25rem;
    }

    .detail-content {
      color: #666;
      white-space: pre-wrap;
    }

    .ai-note {
      padding: 0.5rem;
      background: white;
      border-left: 3px solid #667eea;
      margin-bottom: 0.5rem;
      font-size: 0.8rem;
    }

    .ai-note-meta {
      color: #999;
      font-size: 0.75rem;
      margin-bottom: 0.25rem;
    }

    .local-change {
      padding: 0.5rem;
      background: white;
      border-left: 3px solid #ff9800;
      margin-bottom: 0.5rem;
      font-size: 0.8rem;
    }

    .document-list {
      margin-top: 0.5rem;
    }

    .document-item {
      padding: 0.5rem;
      background: white;
      border-left: 3px solid #4caf50;
      margin-bottom: 0.5rem;
      font-size: 0.8rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .document-info {
      flex: 1;
    }

    .document-title {
      font-weight: 600;
      color: #333;
      margin-bottom: 0.25rem;
    }

    .document-meta {
      color: #999;
      font-size: 0.75rem;
    }

    .document-link {
      color: #667eea;
      text-decoration: none;
      font-size: 0.8rem;
      padding: 0.25rem 0.5rem;
      border-radius: 3px;
      transition: background 0.2s;
    }

    .document-link:hover {
      background: #f0f0f0;
    }

    .story-headers {
      display: grid;
      grid-template-columns: 40px 40px 60px minmax(300px, 1fr) 120px 80px 80px 100px 40px;
      gap: 1rem;
      padding: 0.5rem 1.5rem;
      background: #fafafa;
      border-bottom: 2px solid #e0e0e0;
      font-size: 0.75rem;
      font-weight: 700;
      color: #666;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .header-priority { text-align: center; }
    .header-status { text-align: center; }
    .header-effort { text-align: center; }
    .header-vertical { text-align: center; }

    .empty-state {
      padding: 3rem;
      text-align: center;
      color: #999;
    }

    footer {
      padding: 1rem 1.5rem;
      text-align: center;
      color: #999;
      font-size: 0.8rem;
      background: #fafafa;
      border-top: 1px solid #e0e0e0;
    }

    @media (max-width: 1200px) {
      .story-row {
        grid-template-columns: 40px 40px 60px minmax(200px, 1fr) 100px 80px 40px;
      }

      .story-agent,
      .story-blockers {
        display: none;
      }

      .story-headers {
        grid-template-columns: 40px 40px 60px minmax(200px, 1fr) 100px 80px 40px;
      }

      .story-agent,
      .story-blockers {
        display: none;
      }
    }

    @media (max-width: 768px) {
      body {
        padding: 0;
      }

      header {
        flex-direction: column;
        align-items: flex-start;
      }

      .stats {
        flex-wrap: wrap;
        gap: 1rem;
      }

      .story-row {
        grid-template-columns: 30px 30px minmax(150px, 1fr) 60px 30px;
        gap: 0.5rem;
        padding: 0.5rem;
        font-size: 0.8rem;
      }

      .story-effort,
      .story-vertical {
        display: none;
      }

      .story-headers {
        grid-template-columns: 30px 30px minmax(150px, 1fr) 60px 30px;
        gap: 0.5rem;
        padding: 0.5rem;
      }

      .header-effort,
      .header-vertical {
        display: none;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="header-title">
        <h1>🏥 Physio AI Roadmap</h1>
        <div class="view-toggle">
          <input type="radio" id="viewActive" name="view" value="active" checked>
          <label for="viewActive">Active</label>
          <input type="radio" id="viewBacklog" name="view" value="backlog">
          <label for="viewBacklog">Backlog</label>
          <input type="radio" id="viewAll" name="view" value="all">
          <label for="viewAll">All</label>
        </div>
      </div>
      <div class="filters">
        <select id="epicFilter">
          <option value="">All Epics</option>
        </select>
        <select id="statusFilter">
          <option value="">All Statuses</option>
          <option value="To Do">To Do</option>
          <option value="In Progress">In Progress</option>
          <option value="Review">Review</option>
          <option value="Done">Done</option>
          <option value="Blocked">Blocked</option>
        </select>
        <select id="expertiseFilter">
          <option value="">All Expertise</option>
          <option value="backend">Backend</option>
          <option value="frontend">Frontend</option>
          <option value="fullstack">Fullstack</option>
          <option value="quality">Quality</option>
          <option value="product">Product</option>
        </select>
        <input type="text" id="searchInput" placeholder="Search stories...">
      </div>
    </header>

    <div class="stats" id="stats"></div>
    <div id="epics-container"></div>

    <footer>
      Generated: ${new Date().toLocaleString()} | Physio AI Platform
    </footer>
  </div>

  <script>
    const EPICS_DATA = ${epicData};
    const SPECIALIST_PROMPTS = ${promptsData};

    // Helper to map old assignedAgent values to new expertise values
    function mapAgentToExpertise(agent) {
      const mapping = {
        'backend-architect': 'backend',
        'frontend-architect': 'frontend',
        'code-reviewer': 'quality',
        'product-strategy-architect': 'product',
        'claude-code': 'fullstack', // Generic fallback
      };
      return mapping[agent] || 'fullstack';
    }

    // Get expertise for a story (handles migration from assignedAgent to expertise)
    function getStoryExpertise(story) {
      // Prefer new field, fall back to mapping old field
      if (story.expertise) {
        return story.expertise;
      }
      if (story.assignedAgent) {
        return mapAgentToExpertise(story.assignedAgent);
      }
      return 'fullstack'; // Default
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

    function getViewMode() {
      const checkedRadio = document.querySelector('input[name="view"]:checked');
      return checkedRadio ? checkedRadio.value : 'active';
    }

    function renderStats() {
      const viewMode = getViewMode();
      let totalStories = 0;
      let completedStories = 0;
      let inProgressStories = 0;
      let blockedStories = 0;
      let todoStories = 0;
      let visibleEpics = 0;

      EPICS_DATA.forEach(epicData => {
        // Filter by view mode
        if (viewMode === 'active' && epicData._epicLocation !== 'active') return;
        if (viewMode === 'backlog' && epicData._epicLocation !== 'backlog') return;

        visibleEpics++;

        epicData.epic.stories.forEach(story => {
          totalStories++;
          if (story.status === 'Done' || story.status === 'Closed') completedStories++;
          else if (story.status === 'In Progress') inProgressStories++;
          else if (story.status === 'Blocked') blockedStories++;
          else if (story.status === 'To Do') todoStories++;
        });
      });

      const completionRate = totalStories > 0 ? Math.round((completedStories / totalStories) * 100) : 0;

      document.getElementById('stats').innerHTML = \`
        <div class="stat">
          <span class="stat-label">Epics:</span>
          <span class="stat-value">\${visibleEpics}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Total Stories:</span>
          <span class="stat-value">\${totalStories}</span>
        </div>
        <div class="stat">
          <span class="stat-label">To Do:</span>
          <span class="stat-value">\${todoStories}</span>
        </div>
        <div class="stat">
          <span class="stat-label">In Progress:</span>
          <span class="stat-value">\${inProgressStories}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Done:</span>
          <span class="stat-value">\${completedStories} (\${completionRate}%)</span>
        </div>
        <div class="stat">
          <span class="stat-label">Blocked:</span>
          <span class="stat-value">\${blockedStories}</span>
        </div>
      \`;
    }

    function toggleEpic(epicIndex) {
      const epicEl = document.querySelector(\`[data-epic-index="\${epicIndex}"]\`);
      if (epicEl) {
        epicEl.classList.toggle('collapsed');
      }
    }

    function toggleStory(epicIndex, storyIndex) {
      const storyEl = document.querySelector(\`[data-epic-index="\${epicIndex}"][data-story-index="\${storyIndex}"]\`);
      if (storyEl) {
        storyEl.classList.toggle('expanded');
      }
      event.stopPropagation();
    }

    async function copyStory(event, storyId) {
      event.stopPropagation();

      // Find the story by ID across all epics
      let story = null;
      let epicName = null;
      let epicLocation = null;

      for (const epicData of EPICS_DATA) {
        const foundStory = epicData.epic.stories.find(s => s.id === storyId);
        if (foundStory) {
          story = foundStory;
          epicName = epicData.epic.name;
          epicLocation = epicData._epicLocation;
          break;
        }
      }

      if (!story) {
        console.error('Story not found:', storyId);
        alert('Failed to find story. Please try again.');
        return;
      }

      // Get specialist prompt based on story expertise
      const expertise = getStoryExpertise(story);
      const specialistPrompt = SPECIALIST_PROMPTS[expertise] || '';

      // Format blockers
      const hasBlockers = story.blockers && story.blockers.length > 0 &&
                          story.blockers[0] !== 'None' && story.blockers[0] !== '';
      const blockerText = hasBlockers ? story.blockers.join(', ') : 'None';

      // Enhanced format with specialist prompt
      const storyText = specialistPrompt ? \`\${specialistPrompt}

---

## Ticket Details

**Story**: \${story.name}
**Epic**: \${epicName} (epics/\${epicLocation}/\${epicName.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}.json)
**Priority**: #\${story.priorityOrder} (\${story.effort || 'TBD'} effort)
**Vertical**: \${story.vertical}
**Status**: \${story.status}
**Blockers**: \${blockerText}

**Requirements**:
\${story.description}

**ID**: \${story.id}

---

**Instructions**:
1. Read the epic JSON file to understand full context
2. Follow epic management workflow (update status to "In Progress", add aiNotes, regenerate dashboard)
3. Work directly in main thread (no sub-agents)
4. When complete, update status to "Review" and notify user

**Epic Management**:
- Before starting: Update status To Do → In Progress, add starting aiNote
- During work: Add progress aiNotes for significant milestones
- After completing: Update status to "Review", add completion aiNote with test results
- Regenerate dashboard after each update: node scripts/epic/generate-dashboard.js
\` : \`Story: \${story.name}\\nEpic: \${epicName}\\nID: \${story.id}\`;

      try {
        await navigator.clipboard.writeText(storyText);

        // Visual feedback
        const button = event.target;
        const originalText = button.textContent;
        button.classList.add('copied');
        button.textContent = '✓';

        setTimeout(() => {
          button.classList.remove('copied');
          button.textContent = originalText;
        }, 2000);
      } catch (err) {
        console.error('Failed to copy:', err);
        alert('Failed to copy to clipboard. Please try again.');
      }
    }

    function renderEpics() {
      const container = document.getElementById('epics-container');
      const viewMode = getViewMode();
      const epicFilter = document.getElementById('epicFilter').value;
      const statusFilter = document.getElementById('statusFilter').value;
      const expertiseFilter = document.getElementById('expertiseFilter').value;
      const searchTerm = document.getElementById('searchInput').value.toLowerCase();

      let html = '';

      EPICS_DATA.forEach((epicData, epicIndex) => {
        const epic = epicData.epic;

        // Filter by view mode first
        if (viewMode === 'active' && epicData._epicLocation !== 'active') return;
        if (viewMode === 'backlog' && epicData._epicLocation !== 'backlog') return;

        if (epicFilter && epic.name !== epicFilter) return;

        // Filter and sort stories
        let filteredStories = epic.stories.filter(story => {
          if (statusFilter && story.status !== statusFilter) return false;
          if (expertiseFilter && getStoryExpertise(story) !== expertiseFilter) return false;
          if (searchTerm && !story.name.toLowerCase().includes(searchTerm) && !story.description.toLowerCase().includes(searchTerm)) return false;
          return true;
        });

        // Sort by priority order
        filteredStories.sort((a, b) => a.priorityOrder - b.priorityOrder);

        if (filteredStories.length === 0 && (statusFilter || expertiseFilter || searchTerm)) return;

        const priorityClass = \`badge-\${epic.priority.toLowerCase()}\`;
        const progressPercent = Math.round(epic.progress * 100);
        const locationClass = \`badge-\${epicData._epicLocation}\`;

        html += \`
          <div class="epic-container" data-epic-index="\${epicIndex}">
            <div class="epic-header" onclick="toggleEpic(\${epicIndex})">
              <span class="epic-toggle">▼</span>
              <div class="epic-info">
                <span class="epic-name">\${epic.name}</span>
                <span class="badge \${priorityClass}">\${epic.priority}</span>
                <span class="badge \${locationClass}">\${epicData._epicLocation}</span>
                <span class="epic-meta">
                  <span>\${epic.status}</span>
                  <span>•</span>
                  <span>Target: \${epic.targetRelease || 'TBD'}</span>
                  <span>•</span>
                  <span>\${filteredStories.length} stories</span>
                </span>
                <div class="progress-bar">
                  <div class="progress-fill" style="width: \${progressPercent}%"></div>
                </div>
                <span style="font-size: 0.8rem; color: #666;">\${progressPercent}%</span>
              </div>
            </div>
            <div class="stories-container">
              \${epic.documents && epic.documents.length > 0 ? \`
                <div style="padding: 1rem 1.5rem; background: #f9f9ff; border-bottom: 1px solid #e0e0e0;">
                  <div style="font-weight: 700; color: #555; margin-bottom: 0.75rem; font-size: 0.875rem;">📚 Epic Documents (\${epic.documents.length})</div>
                  <div class="document-list">
                    \${epic.documents.map(doc => \`
                      <div class="document-item">
                        <div class="document-info">
                          <div class="document-title">📄 \${doc.title}</div>
                          \${doc.description ? \`<div style="color: #666; font-size: 0.75rem; margin-bottom: 0.25rem;">\${doc.description}</div>\` : ''}
                          <div class="document-meta">Added: \${new Date(doc.addedAt).toLocaleDateString()}\${doc.addedBy ? \` by \${doc.addedBy}\` : ''}</div>
                        </div>
                        <a href="docs/\${doc.path}" class="document-link" target="_blank">View →</a>
                      </div>
                    \`).join('')}
                  </div>
                </div>
              \` : ''}
              <div class="story-headers">
                <div class="header-priority">P#</div>
                <div class="header-status">Status</div>
                <div class="header-effort">Effort</div>
                <div>Story</div>
                <div>Expertise</div>
                <div class="header-vertical">Vertical</div>
                <div>Blockers</div>
                <div></div>
              </div>
              \${filteredStories.map((story, storyIndex) => {
                const statusEmoji = getStatusEmoji(story.status);
                const expertise = getStoryExpertise(story);
                const hasBlockers = story.blockers && story.blockers.length > 0 && story.blockers[0] !== 'None';
                const blockerText = hasBlockers ? story.blockers.join(', ') : '';

                return \`
                  <div class="story-row" data-epic-index="\${epicIndex}" data-story-index="\${storyIndex}" onclick="toggleStory(\${epicIndex}, \${storyIndex})">
                    <div class="story-priority">\${story.priorityOrder}</div>
                    <div class="story-status">\${statusEmoji}</div>
                    <div class="story-effort">\${story.effort || '-'}</div>
                    <div class="story-name">\${story.name}</div>
                    <div class="story-agent">\${expertise}</div>
                    <div class="story-vertical">\${story.vertical}</div>
                    <div class="story-blockers">\${blockerText}</div>
                    <button class="copy-button" onclick="copyStory(event, '\${story.id}')" title="Copy story with specialist prompt">📋</button>
                    <div class="story-details">
                      \${story.description ? \`
                        <div class="detail-section">
                          <div class="detail-label">Description</div>
                          <div class="detail-content">\${story.description}</div>
                        </div>
                      \` : ''}
                      \${story.aiNotes && story.aiNotes.length > 0 ? \`
                        <div class="detail-section">
                          <div class="detail-label">AI Notes (\${story.aiNotes.length})</div>
                          \${story.aiNotes.map(note => {
                            // Handle string format (current) and object format (future)
                            if (typeof note === 'string') {
                              return \`<div class="ai-note"><div>\${note}</div></div>\`;
                            }
                            return \`
                              <div class="ai-note">
                                <div class="ai-note-meta">\${note.agent} • \${new Date(note.timestamp).toLocaleString()}</div>
                                <div>\${note.note}</div>
                              </div>
                            \`;
                          }).join('')}
                        </div>
                      \` : ''}
                      \${story.localChanges && story.localChanges.length > 0 ? \`
                        <div class="detail-section">
                          <div class="detail-label">Recent Changes (\${story.localChanges.length})</div>
                          \${story.localChanges.slice(-3).map(change => \`
                            <div class="local-change">
                              <div class="ai-note-meta">\${change.agent} • \${new Date(change.timestamp).toLocaleString()}</div>
                              <div><strong>\${change.field}:</strong> \${JSON.stringify(change.oldValue)} → \${JSON.stringify(change.newValue)}</div>
                              \${change.notes ? \`<div style="margin-top: 0.25rem; color: #666;">\${change.notes}</div>\` : ''}
                            </div>
                          \`).join('')}
                        </div>
                      \` : ''}
                      \${story.documents && story.documents.length > 0 ? \`
                        <div class="detail-section">
                          <div class="detail-label">Supporting Documents (\${story.documents.length})</div>
                          <div class="document-list">
                            \${story.documents.map(doc => \`
                              <div class="document-item">
                                <div class="document-info">
                                  <div class="document-title">📄 \${doc.title}</div>
                                  \${doc.description ? \`<div style="color: #666; font-size: 0.75rem; margin-bottom: 0.25rem;">\${doc.description}</div>\` : ''}
                                  <div class="document-meta">Added: \${new Date(doc.addedAt).toLocaleDateString()}\${doc.addedBy ? \` by \${doc.addedBy}\` : ''}</div>
                                </div>
                                <a href="../docs/\${doc.path}" class="document-link" target="_blank">View →</a>
                              </div>
                            \`).join('')}
                          </div>
                        </div>
                      \` : ''}
                      <div class="detail-section">
                        <div class="detail-label">Metadata</div>
                        <div class="detail-content" style="font-size: 0.75rem;">
                          ID: \${story.id}<br>
                          Last Modified: \${new Date(story.lastModified).toLocaleString()}<br>
                          Sync Status: \${story.syncStatus}
                        </div>
                      </div>
                    </div>
                  </div>
                \`;
              }).join('')}
            </div>
          </div>
        \`;
      });

      if (!html) {
        html = '<div class="empty-state">No stories match the current filters.</div>';
      }

      container.innerHTML = html;
    }

    function initFilters() {
      const epicFilter = document.getElementById('epicFilter');
      EPICS_DATA.forEach(epicData => {
        const option = document.createElement('option');
        option.value = epicData.epic.name;
        option.textContent = epicData.epic.name;
        epicFilter.appendChild(option);
      });

      // Add listeners for view mode radio buttons
      document.querySelectorAll('input[name="view"]').forEach(radio => {
        radio.addEventListener('change', () => {
          renderStats();
          renderEpics();
        });
      });

      document.getElementById('epicFilter').addEventListener('change', renderEpics);
      document.getElementById('statusFilter').addEventListener('change', renderEpics);
      document.getElementById('expertiseFilter').addEventListener('change', renderEpics);
      document.getElementById('searchInput').addEventListener('input', renderEpics);
    }

    // Initialize
    renderStats();
    renderEpics();
    initFilters();
  </script>
</body>
</html>`;
}

function main() {
  console.log('🎨 Generating HTML dashboard...\n');

  const epics = readEpics();
  const html = generateHTML(epics);

  fs.writeFileSync(OUTPUT_FILE, html, 'utf-8');

  const activeCount = epics.filter(e => e._epicLocation === 'active').length;
  const backlogCount = epics.filter(e => e._epicLocation === 'backlog').length;

  console.log('✅ Dashboard generated!');
  console.log(`   File: ${OUTPUT_FILE}`);
  console.log(`   Active Epics: ${activeCount}`);
  console.log(`   Backlog Epics: ${backlogCount}`);
  console.log(`   Total Stories: ${epics.reduce((sum, e) => sum + e.epic.stories.length, 0)}\n`);
  console.log('💡 Open with: npm run epic:dashboard');
  console.log('   Use the view toggle in the dashboard to switch between Active/Backlog/All\n');
}

main();
