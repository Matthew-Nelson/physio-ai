# Epic Management System

Local, AI-first product management for Physio AI Platform

## Overview

This directory contains the **local-first epic management system** that replaces Notion MCP for product planning and tracking. All epics and stories are stored as JSON files that AI agents can read and update directly, with zero token overhead and full git version control.

## Directory Structure

```
epics/
├── README.md              # This file
├── types.ts               # TypeScript type definitions
├── active/                # Active epics (current roadmap - committed work)
│   └── *.json            # One file per epic
├── backlog/               # Backlog epics (future roadmap - planned work)
│   └── *.json            # One file per epic
├── docs/                  # Supporting documents (PRDs, specs, mockups)
│   ├── {epic-name}/       # Documents organized by epic
│   │   ├── *.md          # Markdown documents
│   │   └── *.pdf         # Other supporting files
│   └── ...
├── raw/                   # Original Notion CSV exports (archived)
│   ├── Stories_*.csv
│   └── Epics_*.csv
├── dashboard.html         # Beautiful HTML dashboard (generated)
└── STATUS.md              # Markdown report (generated)
```

## Quick Start

### View Current Epics & Stories

```bash
# Open visual dashboard (with in-browser view toggle)
npm run epic:dashboard
# Click "Active" to see current work, "Backlog" for future work, or "All" for everything

# View in terminal
npm run epic:list

# Generate markdown report
npm run epic:report
```

**Dashboard Features:**
- **View Toggle**: Switch between Active/Backlog/All epics instantly (no reload needed)
- **Document Links**: Click to view PRDs, specs, and mockups linked to epics/stories
- **Filters**: Filter by epic, status, agent, or search term
- **Live Stats**: Automatically update based on selected view

### One-Time Import from Notion

```bash
# 1. Export Stories and Epics as CSV from Notion
# 2. Place CSVs in epics/raw/
# 3. Run import
npm run epic:import
```

## For Product Managers

### Managing Active vs. Backlog Epics

**Active Epics** (`epics/active/`):
- Committed work for current sprint/quarter
- Resourced and scheduled for delivery
- Agents should work on these stories

**Backlog Epics** (`epics/backlog/`):
- Future work for next 2-3 quarters
- Validated but not yet resourced
- Used for roadmap planning

**Promoting from Backlog to Active:**
```bash
# When ready to commit resources to a backlog epic
mv epics/backlog/patient-mobile-app.json epics/active/
```

### Creating a New Epic

Create a new JSON file in `epics/active/` (or `epics/backlog/` for future work) with this structure:

```json
{
  "epic": {
    "name": "Feature Name",
    "description": "Detailed description of this epic",
    "owner": "Matthew (AI-assisted)",
    "priority": "P0",
    "progress": 0.0,
    "status": "Planning",
    "targetRelease": "2025-03-01",
    "notionUrl": null,
    "lastSyncedAt": "2025-11-07T...",
    "stories": []
  },
  "metadata": {
    "version": "1.0.0",
    "lastImportedAt": "2025-11-07T...",
    "lastExportedAt": null
  }
}
```

**Field Reference:**
- `priority`: P0 (critical) | P1 (high) | P2 (medium) | P3 (low)
- `status`: Not Started | Planning | In Progress | Testing | Complete | On Hold
- `progress`: 0.0 to 1.0 (decimal percentage)
- `targetRelease`: YYYY-MM-DD or null

### Adding Stories to an Epic

Add stories to the `stories` array in the epic JSON:

```json
{
  "name": "Implement user authentication",
  "assignedAgent": "backend-architect",
  "blockers": ["None"],
  "description": "Add JWT-based authentication with refresh tokens. Must support HIPAA audit logging.",
  "effort": "M",
  "epic": "Authentication System",
  "epicUrl": null,
  "priorityOrder": 1,
  "status": "To Do",
  "vertical": "Backend",
  "id": "generated-uuid",
  "importedAt": "2025-11-07T...",
  "lastModified": "2025-11-07T...",
  "syncStatus": "synced",
  "localChanges": [],
  "aiNotes": []
}
```

**Story Field Reference:**
- `assignedAgent`: backend-architect | frontend-architect | code-reviewer | general-purpose | null
- `blockers`: Array of blocker types (see below) or ["None"]
- `effort`: XS (<2h) | S (2-4h) | M (1 day) | L (2-3 days) | XL (1+ week)
- `status`: To Do | In Progress | Review | Done | Blocked | Closed
- `vertical`: Backend | Frontend | DevOps | Testing | Documentation | Architecture
- `priorityOrder`: Numeric (lower = higher priority, e.g., 1, 2, 3...)

**Blocker Types:**
- `"None"` - No blockers
- `"Waiting on BE"` - Backend work required
- `"Waiting on FE"` - Frontend work required
- `"Waiting on Decision"` - Product/design decision needed
- `"Blocked"` - General blocker

### Adding Supporting Documents

Link PRDs, specs, mockups, and other documents to epics or stories:

**1. Create document in `epics/docs/`:**
```bash
# Organize by epic name
mkdir -p epics/docs/patient-mobile-app
echo "# PRD content..." > epics/docs/patient-mobile-app/prd.md
```

**2. Add document reference to epic JSON:**

**Epic-Level Documents** (PRDs, architecture docs):
```json
{
  "epic": {
    "name": "Patient Mobile App",
    "documents": [
      {
        "title": "Product Requirements Document",
        "path": "patient-mobile-app/prd.md",
        "description": "MVP requirements and success metrics",
        "addedAt": "2025-11-08T22:50:00.000Z",
        "addedBy": "product-strategy-architect"
      }
    ],
    "stories": [...]
  }
}
```

**Story-Level Documents** (mockups, technical specs):
```json
{
  "name": "Design exercise prescription view",
  "documents": [
    {
      "title": "UI Mockups",
      "path": "patient-mobile-app/exercise-mockups.md",
      "description": "Wireframes for mobile exercise screens",
      "addedAt": "2025-11-08T22:50:00.000Z",
      "addedBy": "frontend-architect"
    }
  ]
}
```

**3. View in dashboard:**
- Documents appear as clickable links in the epic/story details
- Click "View →" to open the document

### Using the Product-Strategy-Architect Agent

Ask the product-strategy-architect agent to help with:
- Creating new epics from high-level requirements
- Breaking down epics into stories
- Prioritizing work across epics
- Defining acceptance criteria
- Estimating effort

Example:
```
User: "I want to add a billing system for insurance claims"
Claude (product-strategy-architect):
  - Creates new epic JSON file
  - Breaks down into stories
  - Assigns to appropriate agents
  - Sets priorities and effort estimates
```

## For AI Work Agents

### Backend-Architect & Frontend-Architect

**Check Your Work:**
```bash
# See your assigned stories
npm run epic:list -- --agent backend-architect

# View dashboard
npm run epic:dashboard
```

**Read Epic JSON:**
```javascript
const fs = require('fs');
const epic = JSON.parse(fs.readFileSync('epics/active/my-epic.json', 'utf-8'));

// Find your stories
const myStories = epic.epic.stories.filter(s =>
  s.assignedAgent === 'backend-architect' &&
  s.status === 'To Do'
);
```

**Update Story Status:**

When you start work:
```javascript
story.status = "In Progress";
story.lastModified = new Date().toISOString();
story.syncStatus = "modified";
story.aiNotes.push({
  timestamp: new Date().toISOString(),
  agent: "backend-architect",
  note: "Starting implementation. Created domain repository and GraphQL schema."
});
```

When you finish:
```javascript
story.status = "Done";
story.lastModified = new Date().toISOString();
story.syncStatus = "modified";
story.localChanges.push({
  timestamp: new Date().toISOString(),
  agent: "backend-architect",
  field: "status",
  oldValue: "In Progress",
  newValue: "Done",
  notes: "Completed implementation with full test coverage"
});
story.aiNotes.push({
  timestamp: new Date().toISOString(),
  agent: "backend-architect",
  note: "Implementation complete. Added repository, resolvers, tests. All tests passing."
});

// Save the file
fs.writeFileSync('epics/active/my-epic.json', JSON.stringify(epicData, null, 2));
```

**After Making Changes:**
```bash
# Regenerate dashboard
npm run epic:dashboard

# Regenerate report
npm run epic:report

# Commit to git
git add epics/
git commit -m "Updated story status for [epic name]"
```

### Using the Helper Library

For complex operations, use the epic helper library:

```javascript
const {
  getMyStories,
  getNextStory,
  updateStoryStatus,
  addAINote
} = require('./scripts/epic/epic-helpers.js');

// Get all your stories
const myStories = getMyStories('backend-architect');

// Get next story to work on
const next = getNextStory('backend-architect');

// Update status
updateStoryStatus(storyId, 'In Progress', 'backend-architect', 'Starting work');

// Add a note
addAINote(storyId, 'backend-architect', 'Completed schema design');
```

## Workflow Examples

### Scenario 1: User Requests New Feature

**User:** "I want to add appointment reminders via SMS"

**Workflow:**
1. User engages product-strategy-architect agent
2. Agent creates new epic: `epics/active/appointment-reminders.json`
3. Agent breaks down into stories:
   - Backend: Twilio integration, SMS scheduling
   - Frontend: Reminder settings UI
   - Testing: End-to-end tests
4. Agent assigns stories to appropriate agents
5. User runs `npm run epic:dashboard` to review
6. User approves, agents start work

### Scenario 2: Backend Agent Implements Feature

**User:** "Implement the Twilio SMS integration story"

**Workflow:**
1. Backend-architect agent reads epic JSON
2. Finds story with `assignedAgent: "backend-architect"` and lowest `priorityOrder`
3. Updates status to "In Progress"
4. Implements feature
5. Adds notes to `aiNotes` documenting approach
6. Updates status to "Done" with completion summary
7. Saves JSON file
8. Regenerates dashboard (`npm run epic:dashboard`)
9. User sees visual progress update

### Scenario 3: Blocked by Dependencies

**Agent discovers dependency while working:**

```javascript
// Agent updates story
story.status = "Blocked";
story.blockers = ["Waiting on BE"];
story.aiNotes.push({
  timestamp: new Date().toISOString(),
  agent: "frontend-architect",
  note: "Cannot complete until backend-architect implements GET /appointments/reminders endpoint"
});
```

User sees blocker in dashboard and can prioritize backend work accordingly.

## Best Practices

### For Users

- **Keep epics focused**: Each epic should be completable in 2-6 weeks
- **Write clear descriptions**: Stories should have enough detail for agents to work autonomously
- **Set realistic effort estimates**: Use the time guidelines (XS, S, M, L, XL)
- **Review progress regularly**: Run `npm run epic:dashboard` daily/weekly
- **Commit to git**: Version control your product decisions

### For AI Agents

- **Always update status**: Keep stories current (To Do → In Progress → Done)
- **Add detailed notes**: Future sessions benefit from your documentation
- **Check priorities**: Work on lowest `priorityOrder` first
- **Respect blockers**: Don't start blocked stories
- **Regenerate dashboard**: After completing work, run `npm run epic:dashboard`

## Advanced Usage

### Filtering Stories

```bash
# Show only "To Do" stories
npm run epic:list -- --status "To Do"

# Show stories for specific epic
npm run epic:list -- --epic "Architecture Improvement"

# Show specific agent's work
npm run epic:list -- --agent backend-architect --status "In Progress"
```

### Manual JSON Editing

You can manually edit epic JSON files, but follow these rules:
- Always use valid JSON
- Generate UUIDs for new story `id` fields
- Use ISO 8601 timestamps (`new Date().toISOString()`)
- Follow the type definitions in `epics/types.ts`

### Git Integration

```bash
# See epic changes over time
git log epics/active/my-epic.json

# See what changed
git diff epics/active/my-epic.json

# Compare progress between dates
git show HEAD~10:epics/active/my-epic.json
```

## Troubleshooting

**Q: Dashboard shows old data**
- Run `npm run epic:dashboard` to regenerate

**Q: Stories not showing up**
- Check JSON is valid: `cat epics/active/*.json | python -m json.tool`
- Verify story has required fields (name, status, vertical, priorityOrder)

**Q: Want to reset from Notion**
- Export fresh CSVs
- Delete `epics/active/*.json`
- Run `npm run epic:import`

**Q: Need to share status externally**
- Use `epics/STATUS.md` (markdown report)
- Use `epics/dashboard.html` (visual dashboard)
- Both can be committed to git or shared directly

## Type Reference

See `epics/types.ts` for complete TypeScript type definitions including:
- Valid enum values for all fields
- Field descriptions
- Validation helpers
- Complete JSON schema

## Scripts Reference

| Command | Description |
|---------|-------------|
| `npm run epic:import` | Import Notion CSVs to JSON (one-time) |
| `npm run epic:list` | List epics and stories in terminal |
| `npm run epic:dashboard` | Generate and open HTML dashboard |
| `npm run epic:report` | Generate markdown status report |

All scripts are in `scripts/epic/` directory.

## Philosophy

This system is designed for **solo developers working with AI agents**:

✅ **Local-first** - No API calls, no token overhead
✅ **Git-native** - Full version control of product decisions
✅ **AI-friendly** - JSON is agents' native format
✅ **Zero-dependency** - Built-in Node.js only
✅ **Visual** - Beautiful dashboard for human review
✅ **Flexible** - Notion optional, not required

The goal is to **optimize for AI agents** while giving you (the human) excellent visibility into progress.

---

**Questions?** Check agent prompts in `.claude/agents/` for detailed integration instructions.
