# Planview MCP Server

MCP server for Planview Enterprise One with Okta Verify passwordless authentication and AI-powered browser automation.

## Features

- 🔐 Passwordless Okta Verify authentication
- 📊 Planview API access (work items, projects, users)
- 🤖 Automated timesheet completion via `/complete-timesheets`
- 🔧 Custom API request execution

## Quick Start

### 1. Install Dependencies

```bash
# Clone this repository
git clone <your-repo-url>
cd planview-mcp

# Install npm dependencies
npm install

# Install Playwright browser
npx playwright install chromium

# Configure MCP servers (Planview + Playwright)
cp .mcp.json.example .mcp.json
```

**Note**: Playwright MCP is automatically installed by Claude when it loads `.mcp.json` (via `npx @playwright/mcp@latest`)

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
PLANVIEW_BASE_URL=https://yourcompany.pvcloud.com/planview
PLANVIEW_STORAGE_STATE=planview-auth.json
OKTA_USERNAME=your.email@company.com
```

### 3. Authenticate

```bash
npm run okta-login
```

Approve the Okta Verify push notification on your phone.

### 4. Build and Start

```bash
npm run build
```

Restart Claude Code to load the MCP servers.

## Architecture

### Two MCP Servers (Both Required)

**Planview MCP** (this repo)
- Planview API access
- Authentication via `planview-auth.json`

**Playwright MCP** (auto-installed via `.mcp.json`)
- Browser automation tools
- Used by `/complete-timesheets` command

### Authentication Flow

1. Run `npm run okta-login` → creates `planview-auth.json`
2. Planview MCP uses session for API calls
3. Playwright MCP uses session for browser automation

## Usage

### MCP Tools

| Tool | Description |
|------|-------------|
| `planview_get_work_items` | Get work items with filters |
| `planview_get_work_item` | Get work item by ID |
| `planview_update_work_item` | Update work item |
| `planview_get_projects` | Get projects with filters |
| `planview_get_project` | Get project by ID |
| `planview_get_current_user` | Get current user info |
| `planview_execute_request` | Custom API request |

### Slash Commands

**`/complete-timesheets`**

Automatically fills all overdue timesheets with 8 hours/day (40 hours/week):

1. Navigates to Planview using stored auth
2. Opens "Overdue Timesheets"
3. Fills 8 hours for each weekday (Mon-Fri)
4. Submits and confirms all timesheets

## Configuration

### Local Project Setup (Recommended)

`.mcp.json`:
```json
{
  "mcpServers": {
    "planview": {
      "command": "node",
      "args": ["dist/index.js"],
      "env": {
        "PLANVIEW_BASE_URL": "https://yourcompany.pvcloud.com/planview",
        "PLANVIEW_STORAGE_STATE": "planview-auth.json"
      }
    },
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    }
  }
}
```

### Global Setup

Add to Claude Code MCP settings with absolute paths:

```json
{
  "mcpServers": {
    "planview": {
      "command": "node",
      "args": ["/absolute/path/to/planview-mcp/dist/index.js"],
      "env": {
        "PLANVIEW_BASE_URL": "https://yourcompany.pvcloud.com/planview",
        "PLANVIEW_STORAGE_STATE": "/absolute/path/to/planview-mcp/planview-auth.json"
      }
    },
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    }
  }
}
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Authentication errors | `npm run okta-login` |
| Browser automation fails | Verify Playwright MCP in `.mcp.json` |
| API 404 errors | Check `PLANVIEW_BASE_URL` |
| Okta login stuck | `HEADLESS=false npm run okta-login` |

## Development

```bash
# Watch mode
npm run dev

# Build
npm run build

# Start server
npm start
```

## API Documentation

Planview Swagger UI: `https://yourcompany.pvcloud.com/planview/swagger/index.html`

## Security

Never commit:
- `.env` (credentials)
- `planview-auth.json` (session cookies)
- `.mcp.json` (local config)

All excluded via `.gitignore`.

## License

MIT
