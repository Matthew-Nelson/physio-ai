# Epic Management Workflow for AI Agents

This document describes how AI agents (backend-architect, frontend-architect, product-strategy-architect, code-reviewer) should interact with the local epic management system.

## Overview

The Physio AI Platform uses a local-first epic management system to track product initiatives, stories, and progress. All epic and story data is stored in JSON files with a dual directory structure for active vs. backlog work.

## File Structure

```
epics/
├── active/
│   └── {epic-name}.json          # Active epics (current roadmap)
├── backlog/
│   └── {epic-name}.json          # Backlog epics (future roadmap)
├── docs/
│   ├── {epic-name}/              # Supporting documents organized by epic
│   │   ├── *.md                  # PRDs, specs, notes
│   │   └── *.pdf                 # Other documents
│   └── ...
└── types.ts                      # TypeScript type definitions
```

**Important**: Agents should ONLY work on stories in `epics/active/` unless explicitly instructed to work on backlog items.

## Epic JSON Structure

Each epic JSON file follows this structure:

```json
{
  "epic": {
    "name": "Epic Name",
    "description": "Detailed description...",
    "owner": "Owner Name",
    "priority": "P0|P1|P2|P3",
    "progress": 0.0,
    "status": "Not Started|Planning|In Progress|Testing|Complete|On Hold",
    "targetRelease": "YYYY-MM-DD or null",
    "notionUrl": "URL or null",
    "lastSyncedAt": "ISO timestamp",
    "stories": [...]
  },
  "metadata": {
    "version": "1.0.0",
    "lastImportedAt": "ISO timestamp",
    "lastExportedAt": "ISO timestamp or null"
  }
}
```

## Story Structure

Each story within an epic contains:

```typescript
{
  "name": "Story title",
  "assignedAgent": "backend-architect|frontend-architect|code-reviewer|general-purpose",
  "blockers": ["None"] or ["Waiting on BE", "Waiting on Decision", etc.],
  "description": "Detailed requirements and acceptance criteria",
  "effort": "XS|S|M|L|XL",  // XS=<2h, S=2-4h, M=1day, L=2-3days, XL=1week+
  "epic": "Epic name (matches parent epic)",
  "epicUrl": "Notion URL or null",
  "priorityOrder": 1,  // Lower number = higher priority
  "status": "To Do|In Progress|Review|Done|Blocked|Closed",
  "vertical": "Backend|Frontend|DevOps|Testing|Documentation|Architecture",
  "id": "UUID",
  "importedAt": "ISO timestamp",
  "lastModified": "ISO timestamp",
  "syncStatus": "synced|modified|local|conflict",
  "localChanges": [...],  // Change history
  "aiNotes": [...]  // Agent notes
}
```

## For Product Strategy Architect

### Creating New Epics

When planning new initiatives:

1. **Choose directory** based on timeline:
   - `epics/active/` - For current/next sprint work (committed)
   - `epics/backlog/` - For future quarters (planned but not committed)

2. **Create epic JSON file** with semantic naming:
   ```bash
   # Example: epics/active/billing-integration.json
   # Or: epics/backlog/patient-mobile-app.json
   ```

3. **Define epic metadata**:
   - Clear name and description
   - Owner (usually "Matthew (AI-assisted)")
   - Priority (P0=critical, P1=high, P2=medium, P3=low)
   - Status and target release date

4. **Break down into stories**:
   - Assign stories to appropriate agents
   - Set realistic effort estimates
   - Order by priority (priorityOrder field)
   - Define clear acceptance criteria in description
   - Identify blockers upfront

### Updating Epics

When refining or adjusting priorities:

1. Read the epic JSON file
2. Update relevant fields (description, stories, priorities)
3. Add notes to `aiNotes` explaining changes
4. Update `lastModified` timestamp
5. Set `syncStatus` to "modified"
6. Write updated JSON back to file

### Adding Supporting Documents

For complex epics, create supporting documents (PRDs, specs, mockups):

1. **Create document file**:
   ```bash
   mkdir -p epics/docs/patient-mobile-app
   # Create markdown document with PRD, spec, or design content
   ```

2. **Add document reference to epic JSON**:

   **Epic-Level Documents** (PRDs, architecture docs):
   ```json
   {
     "epic": {
       "documents": [
         {
           "title": "Product Requirements Document",
           "path": "patient-mobile-app/prd.md",
           "description": "Detailed MVP requirements",
           "addedAt": "2025-11-08T22:50:00.000Z",
           "addedBy": "product-strategy-architect"
         }
       ]
     }
   }
   ```

   **Story-Level Documents** (mockups, technical specs):
   ```json
   {
     "stories": [
       {
         "name": "Design exercise prescription view",
         "documents": [
           {
             "title": "UI Mockups",
             "path": "patient-mobile-app/exercise-mockups.md",
             "description": "Wireframes for exercise screens",
             "addedAt": "2025-11-08T22:50:00.000Z",
             "addedBy": "frontend-architect"
           }
         ]
       }
     ]
   }
   ```

3. **Documents appear in dashboard**: Clickable links in epic/story details

**Document Path Convention**: Relative to `epics/docs/`, organized by epic name.

### Story Assignment Guidelines

- **backend-architect**: API design, database schema, GraphQL resolvers, migrations, caching, jobs, security
- **frontend-architect**: React components, Next.js pages, forms, validation integration, UI/UX, accessibility
- **code-reviewer**: Test coverage, code quality, security reviews, refactoring tasks
- **general-purpose**: Documentation, research, configuration, tooling

## For Work Agents (Backend/Frontend Architect) - REQUIRED WORKFLOW

**⚠️ IMPORTANT**: These steps are MANDATORY when working on assigned stories. Epic updates are not optional - they are part of completing the work.

### Checking Your Assigned Work

At the start of any session:

```bash
# Read epic JSON files directly
cat epics/active/*.json | grep -A 30 "\"assignedAgent\": \"backend-architect\""

# Or use CLI tools
npm run epic:list -- --agent backend-architect
npm run epic:dashboard  # Opens HTML view
```

### STEP 1: Starting Work on a Story (REQUIRED)

**Before writing any code**, you must update the epic status:

1. **Read the epic JSON** containing your story:
   ```bash
   cat epics/active/architecture-improvement-production-readiness.json
   ```

2. **Verify the story**:
   - Confirm it's assigned to you (`"assignedAgent": "your-agent-name"`)
   - Check blockers array - if not `["None"]`, **STOP** and alert user
   - Note the story ID for tracking

3. **Update story to "In Progress"** (use Edit tool on the epic JSON file):
   - Change `"status": "To Do"` to `"status": "In Progress"`
   - Add AI note to `aiNotes` array:
     ```json
     {
       "timestamp": "2025-11-08T12:00:00.000Z",
       "agent": "backend-architect",
       "note": "Starting implementation of Zod schemas for Cases domain. Plan: Create case.schema.ts with CreateCaseSchema, UpdateCaseSchema, and CloseCaseSchema. Will write comprehensive tests following auth/patient schema patterns."
     }
     ```
   - Update `"lastModified"` to current ISO timestamp (`new Date().toISOString()`)
   - Set `"syncStatus": "modified"`

4. **Regenerate dashboard** to reflect updated status:
   ```bash
   node scripts/epic/generate-dashboard.js
   ```

5. **Now begin implementation** - Only after updating epic status

**Example of full epic update before starting work:**

```json
{
  "name": "P1 Validation: Cases domain (Backend)",
  "status": "In Progress",  // ← Changed from "To Do"
  "lastModified": "2025-11-08T12:00:00.000Z",  // ← Updated timestamp
  "syncStatus": "modified",  // ← Changed from "synced"
  "aiNotes": [
    {
      "timestamp": "2025-11-08T12:00:00.000Z",
      "agent": "backend-architect",
      "note": "Starting implementation of Zod schemas for Cases domain. Creating case.schema.ts with CreateCaseSchema, UpdateCaseSchema, and CloseCaseSchema."
    }
  ]
}
```

### STEP 2: During Work (RECOMMENDED)

As you complete sub-tasks, add progress notes to `aiNotes`:

```json
{
  "timestamp": "2025-11-08T14:30:00.000Z",
  "agent": "backend-architect",
  "note": "Completed CreateCaseSchema with validation for diagnosis, insurance, and dates. Added 20 unit tests. Moving on to UpdateCaseSchema."
}
```

**Best practice**: Update the epic JSON file after each significant milestone to maintain visibility.

### STEP 3: Completing Work (REQUIRED)

**After implementation AND testing**, you must update epic status:

1. **Update story to "Done"**:
   - Change `"status": "In Progress"` to `"status": "Done"`
   - Update `"lastModified"` timestamp
   - Set `"syncStatus": "modified"`

2. **Add comprehensive completion note to `aiNotes`** - Must include:
   - What was implemented
   - Test results (number of tests, all passing?)
   - Lint/compile status
   - Git commit hash(es)
   - Any follow-up work needed

   ```json
   {
     "timestamp": "2025-11-08T16:00:00.000Z",
     "agent": "backend-architect",
     "note": "Completed P1 validation for Cases domain. Implemented: CreateCaseSchema, UpdateCaseSchema, CloseCaseSchema with 52 comprehensive tests. All 780 tests passing. Linting clean. TypeScript compilation successful. Commits: 79b87cf (backend), cb37464 (frontend)."
   }
   ```

3. **Log the change to `localChanges` array**:
   ```json
   {
     "localChanges": [
       {
         "timestamp": "2025-11-08T16:00:00.000Z",
         "agent": "backend-architect",
         "field": "status",
         "oldValue": "In Progress",
         "newValue": "Done",
         "notes": "Completed Cases domain validation with 52 new tests. Commit: 79b87cf"
       }
     ]
   }
   ```

4. **Regenerate dashboard**:
   ```bash
   node scripts/epic/generate-dashboard.js
   ```

5. **Alert user that story is complete** using the required response template (see CLAUDE.md)

**Example of full epic update after completing work:**

```json
{
  "name": "P1 Validation: Cases domain (Backend)",
  "status": "Done",  // ← Changed from "In Progress"
  "lastModified": "2025-11-08T16:00:00.000Z",  // ← Updated timestamp
  "syncStatus": "modified",
  "localChanges": [
    {
      "timestamp": "2025-11-08T16:00:00.000Z",
      "agent": "backend-architect",
      "field": "status",
      "oldValue": "In Progress",
      "newValue": "Done",
      "notes": "Completed Cases domain validation with 52 new tests. Commit: 79b87cf"
    }
  ],
  "aiNotes": [
    {
      "timestamp": "2025-11-08T12:00:00.000Z",
      "agent": "backend-architect",
      "note": "Starting implementation..."
    },
    {
      "timestamp": "2025-11-08T16:00:00.000Z",
      "agent": "backend-architect",
      "note": "Completed P1 validation for Cases domain. Implemented: CreateCaseSchema, UpdateCaseSchema, CloseCaseSchema with 52 tests. All 780 tests passing. Commits: 79b87cf"
    }
  ]
}
```

### What Happens If You Don't Update Epic Status?

- ❌ User loses visibility into progress
- ❌ Other agents may duplicate work
- ❌ Blockers aren't communicated
- ❌ Dashboard shows incorrect status
- ❌ Work appears incomplete even though it's done

**Bottom line: If you completed a story but didn't update the epic, you didn't actually complete the story.**

### STEP 4: Handling Blockers (REQUIRED)

If you encounter a blocker during work, you MUST update epic status immediately:

1. **Update status to "Blocked"**:
   - Change current status to `"status": "Blocked"`
   - Update `"lastModified"` timestamp
   - Set `"syncStatus": "modified"`

2. **Update blockers array** with specific blocker type(s):
   - `"Waiting on BE"` - Backend work needed first
   - `"Waiting on FE"` - Frontend work needed first
   - `"Waiting on Decision"` - Product/architectural decision required
   - Custom description - Be specific about what's blocking you

3. **Add detailed note to `aiNotes`** explaining:
   - What you were trying to do
   - What specific blocker you encountered
   - What's needed to unblock
   - Any workarounds considered

   ```json
   {
     "timestamp": "2025-11-08T15:00:00.000Z",
     "agent": "frontend-architect",
     "note": "BLOCKED: Cannot implement P1 Cases validation. No Case forms exist in the UI yet. Need product decision on Case management UI design before validation can be implemented. Reviewed patient detail page - buttons exist but no modal components."
   }
   ```

4. **Log the status change to `localChanges`**:
   ```json
   {
     "localChanges": [
       {
         "timestamp": "2025-11-08T15:00:00.000Z",
         "agent": "frontend-architect",
         "field": "status",
         "oldValue": "In Progress",
         "newValue": "Blocked",
         "notes": "Blocked - No Case forms exist in UI"
       },
       {
         "timestamp": "2025-11-08T15:00:00.000Z",
         "agent": "frontend-architect",
         "field": "blockers",
         "oldValue": ["None"],
         "newValue": ["Waiting on product decision for Case management UI"],
         "notes": "Need UI design before validation can be implemented"
       }
     ]
   }
   ```

5. **Regenerate dashboard**:
   ```bash
   node scripts/epic/generate-dashboard.js
   ```

6. **Alert the user** immediately to the blocker so they can make decisions

**Example response when blocked**:

```
⚠️ **BLOCKED: P1 Frontend Validation - Cases Domain**

**Blocker**: No Case forms exist in the UI yet

**Details**:
- Reviewed patient detail page (apps/clinician-web/src/app/patients/[id]/page.tsx)
- Found "New Case" buttons (lines 341-344, 495-498) but no modal components
- Cannot implement Zod validation without forms to validate

**What's Needed**:
- Product decision on Case management UI design
- Create CreateCaseModal and EditCaseModal components
- OR wait until Case forms are prioritized in roadmap

**Epic Update**:
- ✅ Updated status: "In Progress" → "Blocked"
- ✅ Added blocker: "Waiting on product decision for Case management UI"
- ✅ Added detailed AI note
- ✅ Logged to localChanges
- ✅ Regenerated dashboard

**Recommendation**: Move to next unblocked story while awaiting decision
```

### Priority Management

- **Work on lowest `priorityOrder` first** (1 is higher priority than 10)
- **Check blockers** before starting any story
- **Coordinate with other agents** on cross-domain dependencies
- **Update status regularly** so progress is visible

## For Code Reviewer Agent

### Test Coverage Stories

When assigned test coverage tasks:

1. **Identify test gaps** across the codebase
2. **Create test files** following project patterns
3. **Document coverage improvements** in `aiNotes`
4. **Update story status** as you add tests

### Quality Review Stories

When assigned code quality or refactoring tasks:

1. **Analyze existing code** for issues
2. **Document findings** in `aiNotes`
3. **Implement improvements** following best practices
4. **Update status** and note specific changes made

## Viewing Progress

After updating stories, regenerate the dashboard and reports:

```bash
# Generate HTML dashboard (opens in browser)
npm run epic:dashboard

# Generate markdown status report
npm run epic:report

# List stories by agent
npm run epic:list -- --agent backend-architect

# List stories by vertical
npm run epic:list -- --vertical Backend
```

## Best Practices

### For All Agents

1. **Always read before writing** - Never assume epic structure, always read the JSON first
2. **Update atomically** - Read entire file, make changes, write entire file back
3. **Use ISO timestamps** - Always use `new Date().toISOString()` format
4. **Be descriptive** - Write clear, detailed notes in `aiNotes`
5. **Track changes** - Log significant changes to `localChanges` array
6. **Validate JSON** - Ensure JSON is valid before writing (use try/catch)
7. **Don't skip statuses** - Move through: To Do → In Progress → Done (or Blocked)
8. **One story at a time** - Only mark one story as "In Progress" at a time per agent

### For Product Strategy Architect

1. **Break down epics properly** - Stories should be 1-3 days max
2. **Assign agents wisely** - Match agent expertise to story vertical
3. **Set realistic priorities** - Don't make everything P0
4. **Define clear acceptance criteria** - Description should be actionable
5. **Identify dependencies** - Set blockers proactively
6. **Update progress regularly** - Recalculate epic progress as stories complete

### For Work Agents

1. **REQUIRED: Update epic status at every step** - Before starting, during work, after completing, and when blocked
2. **REQUIRED: Follow the 4-step workflow** - Don't skip status updates (see STEP 1-4 above)
3. **REQUIRED: Regenerate dashboard** - Run `node scripts/epic/generate-dashboard.js` after every epic update
4. **Check assignments regularly** - Look for new or updated stories in `epics/active/*.json`
5. **Update status promptly** - Don't let status lag behind reality (update as you work, not days later)
6. **Document thoroughly** - Future sessions rely on your AI notes - be specific and detailed
7. **Communicate blockers immediately** - Alert user the moment you're blocked, don't wait
8. **Complete fully** - Don't mark Done unless: (1) Implementation complete, (2) Tests passing, (3) Linting clean, (4) Committed to git
9. **Test your work** - Run all tests, ensure TypeScript compiles, check linting before marking complete
10. **One story at a time** - Only mark one story as "In Progress" at a time per agent

## Common Workflows

### Workflow 1: Starting a New Sprint

1. **Product strategy architect**:
   - Creates or updates epic with stories
   - Assigns stories to agents
   - Sets priorities and effort estimates

2. **Work agents**:
   - Check assigned stories
   - Pick highest priority unblocked story
   - Update status to "In Progress"
   - Begin implementation

### Workflow 2: Completing a Story

1. **Work agent**:
   - Finishes implementation
   - Writes tests
   - Updates status to "Done"
   - Adds completion notes

2. **Code reviewer** (if needed):
   - Reviews completed work
   - Provides feedback
   - Marks review story as "Done"

3. **Product strategy architect**:
   - Recalculates epic progress
   - Updates dashboard
   - Plans next stories

### Workflow 3: Handling Blockers

1. **Work agent**:
   - Encounters blocker
   - Updates status to "Blocked"
   - Documents blocker in notes
   - Alerts user

2. **User or product strategy architect**:
   - Makes decision or resolves blocker
   - Updates story to remove blocker
   - Updates status back to "To Do"

3. **Work agent**:
   - Picks up unblocked story
   - Resumes work

## Integration with Git

Epic JSON files should be committed to git for version control:

```bash
# After updating epics
git add epics/active/*.json
git commit -m "Update epic progress: completed P1 validation stories"
```

This allows tracking epic evolution over time and rollback if needed.

## Troubleshooting

### Invalid JSON after update
- Always validate JSON before writing
- Use `JSON.parse()` to test validity
- Keep backup before modifying

### Story not found
- Verify epic name matches file name
- Check if epic was archived
- Ensure story ID is correct

### Conflicting updates
- Read latest version before updating
- Use `syncStatus: "conflict"` if collision detected
- Resolve manually with user

### Missing fields
- Refer to types.ts for required fields
- Generate UUIDs for new stories
- Use current ISO timestamp for dates

## Summary

This epic management system keeps all agents synchronized on:
- **What to work on** (assigned stories)
- **What's the priority** (priorityOrder)
- **What's blocking progress** (blockers array)
- **What's been done** (status and aiNotes)
- **What's next** (upcoming stories in priorityOrder)

By following this workflow, agents can work autonomously while maintaining visibility and coordination across the entire product development lifecycle.
