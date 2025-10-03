import axios, { AxiosInstance } from 'axios';
import { promises as fs } from 'fs';

interface PlanviewConfig {
  baseUrl: string;
  storageStatePath: string;
}

interface BrowserCookie {
  name: string;
  value: string;
}

/**
 * Parse cookie string from browser storage state
 * Format: "name1=value1; name2=value2"
 */
function parseCookieString(cookieString: string): BrowserCookie[] {
  const cookies: BrowserCookie[] = [];
  const parts = cookieString.split(';').map(s => s.trim());

  for (const part of parts) {
    const [name, ...valueParts] = part.split('=');
    if (name && valueParts.length > 0) {
      cookies.push({
        name: name.trim(),
        value: valueParts.join('=').trim(),
      });
    }
  }

  return cookies;
}

/**
 * Format cookies for HTTP Cookie header
 */
function formatCookieHeader(cookies: BrowserCookie[]): string {
  return cookies.map(c => `${c.name}=${c.value}`).join('; ');
}

export class PlanviewClient {
  private config: PlanviewConfig;
  private axiosInstance: AxiosInstance;

  constructor(config: PlanviewConfig) {
    // Validate configuration
    if (!config.storageStatePath) {
      throw new Error('storageStatePath is required');
    }

    this.config = config;

    this.axiosInstance = axios.create({
      baseURL: this.config.baseUrl,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add interceptor to handle authentication
    this.axiosInstance.interceptors.request.use(async (config) => {
      const cookieString = await this.loadCookiesFromStorageState();
      const cookies = parseCookieString(cookieString);
      config.headers.Cookie = formatCookieHeader(cookies);
      return config;
    });

    console.error('[Planview] Passwordless authentication via Okta Verify');
  }

  /**
   * Load cookies from Playwright storage state file
   */
  private async loadCookiesFromStorageState(): Promise<string> {
    try {
      const storageStateContent = await fs.readFile(this.config.storageStatePath, 'utf-8');
      const storageState = JSON.parse(storageStateContent);

      if (!storageState.cookies || !Array.isArray(storageState.cookies)) {
        throw new Error('Invalid storage state format: missing cookies array');
      }

      // Filter cookies for Planview domain
      const planviewDomain = new URL(this.config.baseUrl).hostname;
      const planviewCookies = storageState.cookies.filter((cookie: any) =>
        cookie.domain?.includes(planviewDomain) || cookie.domain?.includes('pvcloud.com')
      );

      if (planviewCookies.length === 0) {
        throw new Error(`No cookies found for ${planviewDomain} in storage state. Run 'npm run okta-login' to authenticate.`);
      }

      // Format as cookie string
      return planviewCookies.map((c: any) => `${c.name}=${c.value}`).join('; ');
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to load storage state from ${this.config.storageStatePath}: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Get work items from Planview
   */
  async getWorkItems(filters?: Record<string, any>): Promise<any> {
    const response = await this.axiosInstance.get('/public-api/v1/work', {
      params: filters,
    });
    return response.data;
  }

  /**
   * Get a specific work item by ID
   */
  async getWorkItem(id: string): Promise<any> {
    const response = await this.axiosInstance.get(`/public-api/v1/work/${id}`);
    return response.data;
  }

  /**
   * Update a work item
   */
  async updateWorkItem(id: string, data: Record<string, any>): Promise<any> {
    const response = await this.axiosInstance.patch(`/public-api/v1/work/${id}`, data);
    return response.data;
  }

  /**
   * Get projects from Planview
   */
  async getProjects(filters?: Record<string, any>): Promise<any> {
    const response = await this.axiosInstance.get('/public-api/v1/projects', {
      params: filters,
    });
    return response.data;
  }

  /**
   * Get project details
   */
  async getProject(id: string): Promise<any> {
    const response = await this.axiosInstance.get(`/public-api/v1/projects/${id}`);
    return response.data;
  }

  /**
   * Execute custom API request
   */
  async executeRequest(method: string, endpoint: string, data?: any): Promise<any> {
    const response = await this.axiosInstance.request({
      method,
      url: endpoint,
      data,
    });
    return response.data;
  }

  /**
   * Get current user info
   */
  async getCurrentUser(): Promise<any> {
    const response = await this.axiosInstance.get('/api/user/current');
    return response.data;
  }
}
