---
description: Complete open and late timesheets (project)
---

Fill in all overdue Planview timesheets with 8 hours per weekday (Monday-Friday, 40 hours per week total) using Playwright MCP browser automation tools.

## Instructions

1. **Setup**: Read the PLANVIEW_BASE_URL from .mcp.json in the current working directory

2. **Navigate**: Use browser_navigate to go to the Planview URL (authentication is handled via planview-auth.json storage state from npm run okta-login)

3. **Wait for Dashboard**: Wait 10-15 seconds for the page to load and authentication to complete (Okta may require push approval)

4. **Check Overdue Count**: Take a snapshot and check the "Overdue Timesheets" tile count
   - If count is 0, report success and exit
   - If count > 0, click the tile to view the list

5. **Process Each Timesheet**: For each overdue timesheet in the list:
   - Click the timesheet link to open it
   - Wait for the timesheet page to load
   - Identify weekday columns (Mon-Fri only, ignore Sat/Sun)
   - Find the pinned work item row (the first row with input fields, often marked as "pinned")
   - For each weekday field in that row:
     - Type "8" into the input field
     - **Important**: Press Tab key after EACH field to trigger the blur event and save the value
   - Wait 2 seconds for the page to update the total
   - Verify the total matches expected hours (8 × number of weekdays in the period)
   - Click "Sign and Submit" button
   - Click "Yes" on the confirmation dialog
   - **Expected behavior**: The page will navigate and may show "Execution context was destroyed" - this is NORMAL after submission
   - Wait 3 seconds for navigation to complete
   - Navigate back to the dashboard

6. **Verify Completion**:
   - Return to the dashboard
   - Check that "Overdue Timesheets" count is now 0
   - Report success with number of timesheets completed

## Tools to Use
- browser_navigate
- browser_click
- browser_type
- browser_press_key (for Tab)
- browser_wait_for
- browser_snapshot

## Error Handling
- If "Execution context was destroyed" occurs after clicking "Yes", this is expected behavior (page navigation)
- If no pinned work item is found, look for the first work item in the timesheet
- If authentication fails, instruct the user to run: npm run okta-login
- Take snapshots before and after each major step to verify state
