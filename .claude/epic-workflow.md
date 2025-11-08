# Epic Management Workflow for AI Agents

This document describes how AI agents (backend-architect, frontend-architect, product-strategy-architect, code-reviewer) should interact with the local epic management system.

## Overview

The Physio AI Platform uses a local-first epic management system to track product initiatives, stories, and progress. All epic and story data is stored in JSON files under `epics/active/` and `epics/archived/`.

## File Structure

```
epics/
├── active/
│   └── {epic-name}.json          # Active epics with stories
├── archived/
│   └── {epic-name}.json          # Completed or cancelled epics
└── types.ts                      # TypeScript type definitions
```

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

1. **Create epic JSON file** in `epics/active/` with semantic naming:
   ```bash
   # Example: epics/active/billing-integration.json
   ```

2. **Define epic metadata**:
   - Clear name and description
   - Owner (usually "Matthew (AI-assisted)")
   - Priority (P0=critical, P1=high, P2=medium, P3=low)
   - Status and target release date

3. **Break down into stories**:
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

### Story Assignment Guidelines

- **backend-architect**: API design, database schema, GraphQL resolvers, migrations, caching, jobs, security
- **frontend-architect**: React components, Next.js pages, forms, validation integration, UI/UX, accessibility
- **code-reviewer**: Test coverage, code quality, security reviews, refactoring tasks
- **general-purpose**: Documentation, research, configuration, tooling

## For Work Agents (Backend/Frontend Architect)

### Checking Your Assigned Work

At the start of any session:

```bash
# Read epic JSON files directly
cat epics/active/*.json | grep -A 30 "\"assignedAgent\": \"backend-architect\""

# Or use CLI tools
npm run epic:list -- --agent backend-architect
npm run epic:dashboard  # Opens HTML view
```

### Starting Work on a Story

1. **Read the epic JSON** containing your story
2. **Check blockers** - ensure story is unblocked before starting
3. **Update status** from "To Do" to "In Progress"
4. **Add AI note** documenting what you're working on:

```json
{
  "timestamp": "2025-11-08T12:00:00.000Z",
  "agent": "backend-architect",
  "note": "Starting implementation of Zod schemas for Cases domain. Creating case.schema.ts with CreateCaseSchema, UpdateCaseSchema, and CloseCaseSchema."
}
```

5. **Update metadata**:
   - Set `lastModified` to current ISO timestamp
   - Set `syncStatus` to "modified"

6. **Write updated JSON** back to file

### During Work

Add progress notes to `aiNotes` as you complete sub-tasks:

```json
{
  "timestamp": "2025-11-08T14:30:00.000Z",
  "agent": "backend-architect",
  "note": "Completed CreateCaseSchema with validation for insuranceProvider, diagnosisCode, and dateOfInjury. Added 15 unit tests. Moving on to UpdateCaseSchema."
}
```

### Completing a Story

1. **Update status** to "Done"
2. **Add completion summary** to `aiNotes`:

```json
{
  "timestamp": "2025-11-08T16:00:00.000Z",
  "agent": "backend-architect",
  "note": "Completed P1 validation for Cases domain. Implemented 3 schemas (Create, Update, Close) with 45 unit tests. Integrated into case resolvers with proper error handling. All tests passing."
}
```

3. **Log the change** to `localChanges`:

```json
{
  "timestamp": "2025-11-08T16:00:00.000Z",
  "agent": "backend-architect",
  "field": "status",
  "oldValue": "In Progress",
  "newValue": "Done",
  "notes": "Completed Cases domain validation with full test coverage and resolver integration."
}
```

4. **Update metadata**:
   - Set `lastModified` to current timestamp
   - Set `syncStatus` to "modified"

5. **Write updated JSON** back to file

### Handling Blockers

If you encounter a blocker during work:

1. **Update status** to "Blocked"
2. **Update blockers array** with specific blocker type(s):
   - "Waiting on BE" - Backend work needed first
   - "Waiting on FE" - Frontend work needed first
   - "Waiting on Decision" - Product/architectural decision required
   - "Blocked" - General blocker
   - Custom description - Be specific

3. **Add detailed note** to `aiNotes`:

```json
{
  "timestamp": "2025-11-08T15:00:00.000Z",
  "agent": "frontend-architect",
  "note": "Blocked on P1 Cases validation. No Case forms exist in the UI yet. Need product decision on Case management UI design before validation can be implemented."
}
```

4. **Alert the user** to the blocker so they can make decisions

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

1. **Check assignments regularly** - Look for new or updated stories
2. **Update status promptly** - Don't let status lag behind reality
3. **Document thoroughly** - Future sessions rely on your notes
4. **Communicate blockers** - Alert user immediately when blocked
5. **Complete fully** - Don't mark Done unless truly finished
6. **Test your work** - Ensure changes work before marking complete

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
