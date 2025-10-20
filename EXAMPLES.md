# Planview MCP - Usage Examples

This document provides practical examples of using the Planview MCP server with Claude Code.

## Table of Contents
- [Timesheet Management](#timesheet-management)
- [Work Item Management](#work-item-management)
- [Project Management](#project-management)
- [Custom API Requests](#custom-api-requests)
- [Automation Workflows](#automation-workflows)

---

## Timesheet Management

### Auto-Complete All Overdue Timesheets

The easiest way to complete timesheets is using the slash command:

```
/complete-timesheets
```

This will automatically:
- Navigate to Planview
- Find all overdue timesheets
- Fill in 8 hours per weekday (Mon-Fri)
- Sign and submit each timesheet
- Verify completion

**What happens behind the scenes:**
1. Reads your Planview URL from `.mcp.json`
2. Uses Playwright MCP to control a browser
3. Authenticates using your saved session (`planview-auth.json`)
4. Fills in timesheet fields
5. Handles confirmation dialogs
6. Verifies all timesheets are submitted

### Manual Timesheet Completion

If you want more control, you can ask Claude to complete timesheets with specific hours:

```
Claude, please complete my timesheet for the week of Oct 6-12 with:
- Mon-Thu: 8 hours each on Project Maintenance
- Fri: 6 hours on Project Maintenance, 2 hours on Project ABC
```

Claude will use Playwright MCP tools to:
- Navigate to the specific timesheet
- Fill in the hours as specified
- Submit the timesheet

### Check Timesheet Status

```
Claude, show me a list of all my timesheets from the past month
```

Claude will use browser automation to navigate to your timesheet list and extract the information.

---

## Work Item Management

### List Your Active Work Items

```
Claude, get my active work items from Planview
```

Claude will use:
```javascript
mcp__planview__planview_get_work_items({ filters: { status: "Active" } })
```

### Get Details of a Specific Work Item

```
Claude, show me details for work item ID 12345
```

Claude will use:
```javascript
mcp__planview__planview_get_work_item({ id: "12345" })
```

### Update a Work Item

```
Claude, update work item 12345 to set status to "In Progress" and add note "Started implementation"
```

Claude will use:
```javascript
mcp__planview__planview_update_work_item({
  id: "12345",
  data: {
    status: "In Progress",
    notes: "Started implementation"
  }
})
```

---

## Project Management

### List All Projects

```
Claude, get a list of all active projects in Planview
```

Claude will use:
```javascript
mcp__planview__planview_get_projects({ filters: { status: "Active" } })
```

### Get Project Details

```
Claude, show me full details for project "Enterprise Migration"
```

Claude will:
1. Search for the project by name
2. Get the project ID
3. Fetch detailed information using the API

---

## Custom API Requests

### Execute a Custom Planview API Call

If you need to access an API endpoint not covered by the standard tools:

```
Claude, make a GET request to /public-api/v1/resources endpoint in Planview
```

Claude will use:
```javascript
mcp__planview__planview_execute_request({
  method: "GET",
  endpoint: "/public-api/v1/resources"
})
```

### Advanced: Custom Filters

```
Claude, get all work items created in the last 7 days assigned to me
```

Claude will construct the appropriate API filter and execute the request.

---

## Automation Workflows

### Weekly Timesheet Routine

Create a custom slash command for your weekly routine:

**.claude/commands/weekly-timesheet.md:**
```markdown
---
description: Complete this week's timesheet
---

Complete my current week's timesheet with the standard allocation:
- Monday-Thursday: 8 hours each on Primary Project
- Friday: 4 hours on Primary Project, 4 hours on Secondary Project

Use Playwright MCP to navigate to Planview and fill in the timesheet.
```

Then just run: `/weekly-timesheet`

### Monthly Project Status Report

Create a command to generate monthly reports:

**.claude/commands/monthly-report.md:**
```markdown
---
description: Generate monthly project status report
---

1. Get all my work items from Planview for the past month
2. Get all my completed timesheets from the past month
3. Summarize:
   - Total hours worked
   - Hours per project
   - Work items completed
   - Work items in progress
4. Format as a markdown report
```

Run: `/monthly-report`

### Batch Work Item Updates

```
Claude, for all my work items with status "In Review", update them to "Approved" if they were created more than 7 days ago
```

Claude will:
1. Get all your work items with "In Review" status
2. Filter by creation date
3. Update each matching item
4. Report the results

---

## Best Practices

### 1. Always Authenticate First

Before using Planview MCP, make sure you've authenticated:
```bash
npm run okta-login
```

### 2. Check Your Configuration

Verify `.mcp.json` has the correct settings:
```json
{
  "mcpServers": {
    "planview": {
      "command": "node",
      "args": ["dist/index.js"],
      "env": {
        "PLANVIEW_BASE_URL": "https://yourcompany.pvcloud.com/planview",
        "PLANVIEW_STORAGE_STATE": "planview-auth.json",
        "OKTA_USERNAME": "your.email@company.com"
      }
    },
    "playwright": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@playwright/mcp@latest"]
    }
  }
}
```

### 3. Rebuild After Changes

After modifying the MCP server code:
```bash
npm run build
# Then restart Claude Code
```

### 4. Use Descriptive Requests

Instead of:
```
Get items
```

Use:
```
Get all active work items assigned to me from Planview
```

### 5. Combine Multiple Operations

```
Claude, complete all my overdue timesheets, then generate a summary of hours worked this month
```

Claude will:
1. Use `/complete-timesheets` command
2. Fetch timesheet data
3. Generate the summary

---

## Troubleshooting Examples

### Authentication Expired

**Problem:**
```
Error: No cookies found for planview domain
```

**Solution:**
```bash
npm run okta-login
```

### Timesheet Automation Fails

**Problem:**
Timesheet automation stops midway

**Solution:**
1. Check browser automation is working:
   ```
   Claude, navigate to Planview and take a screenshot
   ```

2. Re-authenticate:
   ```bash
   npm run okta-login
   ```

3. Try manual completion:
   ```
   Claude, manually complete my timesheet for week of [date]
   ```

### API Returns Empty Data

**Problem:**
Work items query returns empty

**Solution:**
1. Verify you have access to the data in Planview web UI
2. Check your filters:
   ```
   Claude, get work items without any filters
   ```

3. Test with execute_request:
   ```
   Claude, make a GET request to /public-api/v1/work and show me the response
   ```

---

## Advanced Tips

### 1. Chain Commands

```
Claude, /complete-timesheets and then send me a summary email of what was completed
```

### 2. Schedule Regular Tasks

Create project-specific commands in `.claude/commands/` for recurring tasks.

### 3. Debug API Calls

```
Claude, make a GET request to /public-api/v1/work and show me the full response structure
```

Use this to understand available fields and filters.

### 4. Combine with Other MCP Servers

If you have other MCP servers configured (e.g., for Slack, Email):

```
Claude, complete my timesheets and send a Slack message to #team when done
```

### 5. Export Data

```
Claude, get all my work items from Planview and save them to a CSV file
```

---

## Example Conversations

### Example 1: Daily Standup Prep

**You:**
```
Claude, help me prepare for standup. Show me:
1. What I worked on yesterday (check my timesheet)
2. My active work items
3. Any blockers or overdue items
```

**Claude will:**
- Use browser automation to check yesterday's timesheet
- Get active work items via API
- Identify overdue items
- Format a standup-ready summary

### Example 2: End of Sprint Report

**You:**
```
Claude, generate an end-of-sprint report:
1. All work items I completed this sprint
2. Total hours worked
3. Breakdown by project
4. Save to sprint-report.md
```

**Claude will:**
- Query work items with completion dates in sprint range
- Get timesheet data
- Aggregate by project
- Generate markdown report

### Example 3: Quick Timesheet Check

**You:**
```
Do I have any overdue timesheets?
```

**Claude will:**
- Navigate to Planview
- Check the overdue timesheets count
- Report the status

---

## Contributing Examples

Found a useful workflow? Share it!

1. Create a `.claude/commands/` file for your workflow
2. Add it to this examples document
3. Submit a pull request

## Support

- **Documentation:** [README.md](README.md)
- **Issues:** [GitHub Issues](https://github.com/yourusername/planview-mcp/issues)
- **Planview API Docs:** `https://yourcompany.pvcloud.com/planview/swagger/index.html`
