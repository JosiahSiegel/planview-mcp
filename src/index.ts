#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
  ErrorCode,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { PlanviewClient } from './planviewClient.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Validate required environment variables
if (!process.env.PLANVIEW_BASE_URL) {
  console.error('Error: PLANVIEW_BASE_URL is required');
  console.error('Example: PLANVIEW_BASE_URL=https://yourcompany.pvcloud.com/planview');
  process.exit(1);
}

if (!process.env.PLANVIEW_STORAGE_STATE) {
  console.error('Error: PLANVIEW_STORAGE_STATE is required');
  console.error('\nRun the following command to authenticate:');
  console.error('  OKTA_USERNAME=your@email.com npm run okta-login');
  console.error('\nThen set PLANVIEW_STORAGE_STATE=planview-auth.json in your .env file');
  process.exit(1);
}

// Initialize Planview client (passwordless only)
const planviewClient = new PlanviewClient({
  baseUrl: process.env.PLANVIEW_BASE_URL,
  storageStatePath: process.env.PLANVIEW_STORAGE_STATE,
});

// Create MCP server
const server = new Server(
  {
    name: 'planview-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      resources: {},
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'planview_get_work_items',
        description: 'Get a list of work items from Planview with optional filters',
        inputSchema: {
          type: 'object',
          properties: {
            filters: {
              type: 'object',
              description: 'Optional filters to apply (e.g., {"status": "Active"})',
            },
          },
        },
      },
      {
        name: 'planview_get_work_item',
        description: 'Get details of a specific work item by ID',
        inputSchema: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'The work item ID',
            },
          },
          required: ['id'],
        },
      },
      {
        name: 'planview_update_work_item',
        description: 'Update a work item with new data',
        inputSchema: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'The work item ID',
            },
            data: {
              type: 'object',
              description: 'The data to update (e.g., {"status": "Completed", "notes": "Task finished"})',
            },
          },
          required: ['id', 'data'],
        },
      },
      {
        name: 'planview_get_projects',
        description: 'Get a list of projects from Planview with optional filters',
        inputSchema: {
          type: 'object',
          properties: {
            filters: {
              type: 'object',
              description: 'Optional filters to apply',
            },
          },
        },
      },
      {
        name: 'planview_get_project',
        description: 'Get details of a specific project by ID',
        inputSchema: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'The project ID',
            },
          },
          required: ['id'],
        },
      },
      {
        name: 'planview_execute_request',
        description: 'Execute a custom API request to Planview. Useful for advanced operations not covered by other tools.',
        inputSchema: {
          type: 'object',
          properties: {
            method: {
              type: 'string',
              description: 'HTTP method (GET, POST, PUT, PATCH, DELETE)',
              enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
            },
            endpoint: {
              type: 'string',
              description: 'API endpoint path (e.g., "/public-api/v1/work")',
            },
            data: {
              type: 'object',
              description: 'Optional request body data',
            },
          },
          required: ['method', 'endpoint'],
        },
      },
      {
        name: 'planview_get_current_user',
        description: 'Get information about the currently authenticated user',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: args } = request.params;

    switch (name) {
      case 'planview_get_work_items': {
        const filters = args && typeof args === 'object' && 'filters' in args ? args.filters as Record<string, any> : undefined;
        const result = await planviewClient.getWorkItems(filters);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'planview_get_work_item': {
        if (!args?.id) {
          throw new McpError(ErrorCode.InvalidParams, 'id is required');
        }
        const result = await planviewClient.getWorkItem(args.id as string);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'planview_update_work_item': {
        if (!args?.id || !args?.data) {
          throw new McpError(ErrorCode.InvalidParams, 'id and data are required');
        }
        const result = await planviewClient.updateWorkItem(
          args.id as string,
          args.data as Record<string, any>
        );
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'planview_get_projects': {
        const filters = args && typeof args === 'object' && 'filters' in args ? args.filters as Record<string, any> : undefined;
        const result = await planviewClient.getProjects(filters);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'planview_get_project': {
        if (!args?.id) {
          throw new McpError(ErrorCode.InvalidParams, 'id is required');
        }
        const result = await planviewClient.getProject(args.id as string);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'planview_execute_request': {
        if (!args?.method || !args?.endpoint) {
          throw new McpError(ErrorCode.InvalidParams, 'method and endpoint are required');
        }
        const result = await planviewClient.executeRequest(
          args.method as string,
          args.endpoint as string,
          args.data
        );
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'planview_get_current_user': {
        const result = await planviewClient.getCurrentUser();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      default:
        throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
    }
  } catch (error) {
    if (error instanceof McpError) {
      throw error;
    }

    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Error executing tool ${request.params.name}:`, errorMessage);

    return {
      content: [
        {
          type: 'text',
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// List available resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: 'planview://dashboard',
        name: 'Planview Dashboard',
        description: 'Current user dashboard data and metrics',
        mimeType: 'application/json',
      },
      {
        uri: 'planview://my-work',
        name: 'My Work Items',
        description: 'Work items assigned to the current user',
        mimeType: 'application/json',
      },
    ],
  };
});

// Handle resource reads
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  try {
    switch (uri) {
      case 'planview://dashboard': {
        const user = await planviewClient.getCurrentUser();
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(user, null, 2),
            },
          ],
        };
      }

      case 'planview://my-work': {
        // Note: This may need to be adjusted based on actual API
        const workItems = await planviewClient.getWorkItems();
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(workItems, null, 2),
            },
          ],
        };
      }

      default:
        throw new McpError(ErrorCode.InvalidRequest, `Unknown resource: ${uri}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Error reading resource ${uri}:`, errorMessage);
    throw new McpError(ErrorCode.InternalError, `Failed to read resource: ${errorMessage}`);
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Planview MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error in main():', error);
  process.exit(1);
});
