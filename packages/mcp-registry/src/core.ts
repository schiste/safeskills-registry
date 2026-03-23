const DEFAULT_VISIBLE_STATUSES = ['pending', 'vetted', 'deprecated'];

export const DEFAULT_SERVER_NAME = '@aescut/mcp-registry';
export const DEFAULT_SERVER_TITLE = 'Aescut Registry';
export const DEFAULT_SERVER_VERSION = '0.1.0';
export const DEFAULT_SERVER_INSTRUCTIONS =
  'Use this server to inspect Aescut registry entries before installing or invoking a skill or MCP server.';

export const SUPPORTED_PROTOCOL_VERSIONS = [
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
] as const;

export type JsonRpcId = string | number | null;

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: JsonRpcId;
  method: string;
  params?: unknown;
}

export interface JsonRpcSuccess {
  jsonrpc: '2.0';
  id: JsonRpcId;
  result: unknown;
}

export interface JsonRpcError {
  jsonrpc: '2.0';
  id: JsonRpcId;
  error: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

interface Maintainer {
  id: string;
  name: string;
  slug: string;
  type?: string;
  status?: string;
  isVerified?: boolean;
  websiteUrl?: string;
  gitHubUrl?: string;
}

interface Tag {
  id: string;
  name: string;
  slug: string;
}

interface SkillPermission {
  permission: string;
}

interface AssessmentCriterion {
  id: string;
  name: string;
  description?: string;
  weight?: number;
  category?: string;
}

interface SkillAssessment {
  criterion: AssessmentCriterion | string;
  score: '1' | '2' | '3' | '4' | '5';
  notes?: string;
}

interface SkillStats {
  stars?: number;
  forks?: number;
  averageRating?: number;
  totalRatings?: number;
}

interface SkillGithub {
  repoOwner?: string;
  repoName?: string;
  subPath?: string;
  language?: string;
  topics?: string[];
  lastPush?: string;
  defaultBranch?: string;
}

export interface Skill {
  id: string;
  name: string;
  slug: string;
  description: string;
  category?: Category | string;
  tags?: Array<Tag | string>;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  requiredPermissions?: SkillPermission[];
  assessments?: SkillAssessment[];
  assessmentSummary?: string;
  gitHubUrl?: string;
  license?: string;
  maintainer?: Maintainer | string;
  skillType?: 'official' | 'custom';
  kind: 'skill' | 'mcp-server';
  stats?: SkillStats;
  github?: SkillGithub;
  status: 'draft' | 'pending' | 'vetted' | 'deprecated';
  createdAt: string;
  updatedAt: string;
}

interface PaginatedResponse<T> {
  docs: T[];
  totalDocs: number;
  totalPages: number;
  page: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  nextPage?: number | null;
}

export interface ToolDefinition {
  name: string;
  description: string;
  annotations?: Record<string, unknown>;
  inputSchema: Record<string, unknown>;
}

export type ToolResult = {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
};

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

interface SearchArgs {
  query: string;
  limit?: number;
  statuses?: string[];
  kinds?: string[];
  riskLevels?: string[];
  categorySlug?: string;
}

interface CheckRiskArgs {
  slug: string;
  intended_action?: string;
}

interface RegistryClientOptions {
  cmsUrl: string;
  cmsApiKey?: string;
  cacheTtlMs: number;
  fetchTimeoutMs: number;
  exposedStatuses: string[];
  fetchImpl?: typeof fetch;
}

export interface RegistryRuntimeOptions extends Partial<RegistryClientOptions> {
  cmsUrl: string;
  serverName?: string;
  serverTitle?: string;
  serverVersion?: string;
  instructions?: string;
}

export function createRuntimeOptionsFromEnv(
  env: Record<string, string | undefined>,
  overrides: Partial<RegistryRuntimeOptions> = {},
): RegistryRuntimeOptions {
  return {
    cmsUrl: overrides.cmsUrl || env.SAFE_SKILLS_CMS_URL || env.CMS_URL || 'http://localhost:3333',
    cmsApiKey: overrides.cmsApiKey ?? env.SAFE_SKILLS_CMS_API_KEY ?? env.CMS_API_KEY,
    cacheTtlMs: overrides.cacheTtlMs ?? parsePositiveInt(env.SAFE_SKILLS_MCP_CACHE_TTL_MS, 30_000),
    fetchTimeoutMs: overrides.fetchTimeoutMs ?? parsePositiveInt(env.SAFE_SKILLS_MCP_FETCH_TIMEOUT_MS, 30_000),
    exposedStatuses: overrides.exposedStatuses ?? parseCsv(env.SAFE_SKILLS_MCP_STATUSES, DEFAULT_VISIBLE_STATUSES),
    fetchImpl: overrides.fetchImpl,
    serverName: overrides.serverName ?? DEFAULT_SERVER_NAME,
    serverTitle: overrides.serverTitle ?? DEFAULT_SERVER_TITLE,
    serverVersion: overrides.serverVersion ?? DEFAULT_SERVER_VERSION,
    instructions: overrides.instructions ?? DEFAULT_SERVER_INSTRUCTIONS,
  };
}

class AescutRegistryClient {
  private readonly cmsUrl: string;
  private readonly cmsApiKey?: string;
  private readonly cacheTtlMs: number;
  private readonly fetchTimeoutMs: number;
  private readonly exposedStatuses: string[];
  private readonly fetchImpl: typeof fetch;
  private skillsCache?: CacheEntry<Skill[]>;
  private categoriesCache?: CacheEntry<Category[]>;

  constructor(options: RegistryClientOptions) {
    this.cmsUrl = options.cmsUrl;
    this.cmsApiKey = options.cmsApiKey;
    this.cacheTtlMs = options.cacheTtlMs;
    this.fetchTimeoutMs = options.fetchTimeoutMs;
    this.exposedStatuses = options.exposedStatuses;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async getSkills(forceRefresh = false): Promise<Skill[]> {
    if (!forceRefresh && this.skillsCache && this.skillsCache.expiresAt > Date.now()) {
      return this.skillsCache.value;
    }

    const params: Record<string, string> = {
      depth: '2',
      limit: '100',
      sort: '-updatedAt',
    };

    if (this.exposedStatuses.length > 0) {
      params['where[status][in]'] = this.exposedStatuses.join(',');
    }

    const skills = await this.fetchAllPages<Skill>('skills', params);
    this.skillsCache = {
      expiresAt: Date.now() + this.cacheTtlMs,
      value: skills,
    };
    return skills;
  }

  async getCategories(forceRefresh = false): Promise<Category[]> {
    if (!forceRefresh && this.categoriesCache && this.categoriesCache.expiresAt > Date.now()) {
      return this.categoriesCache.value;
    }

    const categories = await this.fetchAllPages<Category>('categories', {
      depth: '1',
      limit: '100',
      sort: 'name',
    });

    this.categoriesCache = {
      expiresAt: Date.now() + this.cacheTtlMs,
      value: categories,
    };

    return categories;
  }

  async lookupSkill(slug: string): Promise<Skill | undefined> {
    const needle = normalize(slug);
    const skills = await this.getSkills();
    return skills.find(skill => normalize(skill.slug) === needle);
  }

  async listCategories(): Promise<Array<Category & { skillCount: number }>> {
    const [categories, skills] = await Promise.all([this.getCategories(), this.getSkills()]);
    return categories.map(category => ({
      ...category,
      skillCount: skills.filter(skill => getCategorySlug(skill) === category.slug).length,
    }));
  }

  async searchSkills(args: SearchArgs): Promise<Array<{ skill: Skill; score: number }>> {
    const query = normalize(args.query);
    const requestedStatuses = parseRequestedValues(args.statuses, this.exposedStatuses);
    const requestedKinds = parseRequestedValues(args.kinds, []);
    const requestedRiskLevels = parseRequestedValues(args.riskLevels, []);
    const categorySlug = args.categorySlug ? normalize(args.categorySlug) : '';
    const limit = clampNumber(args.limit ?? 10, 1, 25);

    const skills = await this.getSkills();
    return skills
      .filter(skill => requestedStatuses.length === 0 || requestedStatuses.includes(skill.status))
      .filter(skill => requestedKinds.length === 0 || requestedKinds.includes(skill.kind))
      .filter(skill => requestedRiskLevels.length === 0 || requestedRiskLevels.includes(skill.riskLevel))
      .filter(skill => !categorySlug || normalize(getCategorySlug(skill)) === categorySlug)
      .map(skill => ({ skill, score: scoreSkill(skill, query) }))
      .filter(entry => entry.score > 0)
      .sort((a, b) => b.score - a.score || b.skill.updatedAt.localeCompare(a.skill.updatedAt))
      .slice(0, limit);
  }

  private async fetchAllPages<T>(endpoint: string, params: Record<string, string>): Promise<T[]> {
    const docs: T[] = [];
    let page = 1;
    const maxPages = 100;

    while (page <= maxPages) {
      const response = await this.fetchApi<PaginatedResponse<T>>(endpoint, {
        ...params,
        page: String(page),
      });

      docs.push(...response.docs);

      if (!response.hasNextPage) {
        return docs;
      }

      page = response.nextPage ?? page + 1;
    }

    throw new Error(`CMS API pagination exceeded ${maxPages} pages for ${endpoint}`);
  }

  private async fetchApi<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(`/api/${endpoint}`, this.cmsUrl);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value) url.searchParams.set(key, value);
      }
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.cmsApiKey) {
      headers.Authorization = `users API-Key ${this.cmsApiKey}`;
    }

    const maxRetries = 2;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.fetchTimeoutMs);

      try {
        const response = await this.fetchImpl(url, {
          headers,
          signal: controller.signal,
        });

        if (!response.ok) {
          if (response.status >= 500 && attempt < maxRetries) {
            await sleep(250 * 2 ** attempt);
            continue;
          }
          throw new Error(`CMS API error ${response.status} ${response.statusText} for ${endpoint}`);
        }

        return (await response.json()) as T;
      } catch (error) {
        if (attempt < maxRetries && isRetryableFetchError(error)) {
          await sleep(250 * 2 ** attempt);
          continue;
        }

        if (error instanceof Error && error.name === 'AbortError') {
          throw new Error(`CMS API timeout after ${this.fetchTimeoutMs}ms for ${endpoint}`);
        }

        throw error;
      } finally {
        clearTimeout(timeout);
      }
    }

    throw new Error(`CMS API failed after ${maxRetries + 1} attempts for ${endpoint}`);
  }
}

export const TOOLS: ToolDefinition[] = [
  {
    name: 'lookup_skill',
    description:
      'Look up one Aescut registry entry by slug and return its review status, risk level, permissions, maintainer, and assessment data.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        slug: {
          type: 'string',
          description: 'Registry slug, for example "mcp-fetch" or "mcp-builder".',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'search_skills',
    description:
      'Search the Aescut registry by query text with optional filters for status, kind, risk level, and category.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: {
          type: 'string',
          description: 'Free-text search query over skill name, slug, description, tags, maintainer, and permissions.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 25,
          description: 'Maximum number of results to return. Defaults to 10.',
        },
        statuses: {
          type: 'array',
          description: 'Optional status filter.',
          items: {
            type: 'string',
            enum: ['pending', 'vetted', 'deprecated'],
          },
        },
        kinds: {
          type: 'array',
          description: 'Optional kind filter.',
          items: {
            type: 'string',
            enum: ['skill', 'mcp-server'],
          },
        },
        riskLevels: {
          type: 'array',
          description: 'Optional risk-level filter.',
          items: {
            type: 'string',
            enum: ['low', 'medium', 'high', 'critical'],
          },
        },
        categorySlug: {
          type: 'string',
          description: 'Optional category slug filter.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'check_risk',
    description:
      'Given a registry slug and optional intended action, return a conservative recommendation such as allow, review, avoid, or block.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        slug: {
          type: 'string',
          description: 'Registry slug to evaluate.',
        },
        intended_action: {
          type: 'string',
          description: 'Optional plain-language description of what the agent plans to do with the skill.',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'list_categories',
    description: 'List Aescut categories with descriptions and current skill counts.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
  },
];

export function createRegistryRuntime(options: RegistryRuntimeOptions) {
  const resolvedOptions: RegistryRuntimeOptions = {
    cacheTtlMs: 30_000,
    fetchTimeoutMs: 30_000,
    exposedStatuses: DEFAULT_VISIBLE_STATUSES,
    serverName: DEFAULT_SERVER_NAME,
    serverTitle: DEFAULT_SERVER_TITLE,
    serverVersion: DEFAULT_SERVER_VERSION,
    instructions: DEFAULT_SERVER_INSTRUCTIONS,
    ...options,
  };

  const registry = new AescutRegistryClient({
    cmsUrl: resolvedOptions.cmsUrl,
    cmsApiKey: resolvedOptions.cmsApiKey,
    cacheTtlMs: resolvedOptions.cacheTtlMs ?? 30_000,
    fetchTimeoutMs: resolvedOptions.fetchTimeoutMs ?? 30_000,
    exposedStatuses: resolvedOptions.exposedStatuses ?? DEFAULT_VISIBLE_STATUSES,
    fetchImpl: resolvedOptions.fetchImpl,
  });

  async function handleToolCall(name: string, rawArgs: unknown): Promise<ToolResult> {
    try {
      switch (name) {
        case 'lookup_skill': {
          const args = asObject(rawArgs);
          const slug = requireString(args.slug, 'slug');
          const skill = await registry.lookupSkill(slug);

          if (!skill) {
            return toolError(`Skill not found for slug "${slug}".`);
          }

          return toolSuccess({
            skill: serializeSkill(skill),
          });
        }

        case 'search_skills': {
          const args = asObject(rawArgs);
          const query = requireString(args.query, 'query');
          const matches = await registry.searchSkills({
            query,
            limit: optionalNumber(args.limit),
            statuses: optionalStringArray(args.statuses, 'statuses'),
            kinds: optionalStringArray(args.kinds, 'kinds'),
            riskLevels: optionalStringArray(args.riskLevels, 'riskLevels'),
            categorySlug: optionalString(args.categorySlug),
          });

          return toolSuccess({
            query,
            total: matches.length,
            results: matches.map(({ skill, score }) => ({
              score,
              skill: serializeSkillSummary(skill),
            })),
          });
        }

        case 'check_risk': {
          const args = asObject(rawArgs);
          const slug = requireString(args.slug, 'slug');
          const intendedAction = optionalString(args.intended_action);
          const skill = await registry.lookupSkill(slug);

          if (!skill) {
            return toolError(`Skill not found for slug "${slug}".`);
          }

          return toolSuccess({
            skill: serializeSkillSummary(skill),
            intendedAction: intendedAction || null,
            assessment: assessRisk(skill, intendedAction),
          });
        }

        case 'list_categories': {
          const categories = await registry.listCategories();
          return toolSuccess({
            total: categories.length,
            categories,
          });
        }

        default:
          return toolError(`Unknown tool "${name}".`);
      }
    } catch (error) {
      return toolError(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleMessage(message: JsonRpcRequest): Promise<JsonRpcSuccess | JsonRpcError | null> {
    if (!message || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
      return rpcError(null, -32600, 'Invalid Request');
    }

    switch (message.method) {
      case 'initialize': {
        const params = asObject(message.params);
        const requestedVersion = optionalString(params.protocolVersion) || SUPPORTED_PROTOCOL_VERSIONS[0];
        const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requestedVersion as (typeof SUPPORTED_PROTOCOL_VERSIONS)[number])
          ? requestedVersion
          : SUPPORTED_PROTOCOL_VERSIONS[0];

        return rpcSuccess(message.id ?? null, {
          protocolVersion,
          capabilities: {
            tools: {},
          },
          serverInfo: {
            name: resolvedOptions.serverName,
            title: resolvedOptions.serverTitle,
            version: resolvedOptions.serverVersion,
          },
          instructions: resolvedOptions.instructions,
        });
      }

      case 'notifications/initialized':
        return null;

      case 'ping':
        return rpcSuccess(message.id ?? null, {});

      case 'tools/list':
        return rpcSuccess(message.id ?? null, { tools: TOOLS });

      case 'tools/call': {
        const params = asObject(message.params);
        const name = requireString(params.name, 'name');
        const result = await handleToolCall(name, params.arguments ?? {});
        return rpcSuccess(message.id ?? null, result);
      }

      default:
        if (message.id === undefined) return null;
        return rpcError(message.id, -32601, `Method not found: ${message.method}`);
    }
  }

  async function handlePayload(payload: unknown) {
    if (Array.isArray(payload)) {
      const responses = await Promise.all(payload.map(item => handleMessage(item as JsonRpcRequest)));
      const batch = responses.filter(
        (response): response is JsonRpcSuccess | JsonRpcError => response !== null,
      );
      return batch.length > 0 ? batch : null;
    }

    return handleMessage(payload as JsonRpcRequest);
  }

  return {
    tools: TOOLS,
    handleToolCall,
    handleMessage,
    handlePayload,
  };
}

export function scoreSkill(skill: Skill, query: string): number {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return 0;

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return 0;

  const slug = normalize(skill.slug);
  const name = normalize(skill.name);
  const description = normalize(skill.description);
  const summary = normalize(skill.assessmentSummary || '');
  const category = normalize(getCategoryName(skill));
  const maintainer = normalize(getMaintainerName(skill));
  const permissions = normalize((skill.requiredPermissions || []).map(item => item.permission).join(' '));
  const tags = normalize((skill.tags || []).map(tag => (typeof tag === 'string' ? tag : tag.name)).join(' '));
  const haystack = [slug, name, description, summary, category, maintainer, permissions, tags].join(' ');

  let score = 0;
  if (slug === normalizedQuery) score += 120;
  if (name === normalizedQuery) score += 100;
  if (slug.includes(normalizedQuery)) score += 80;
  if (name.includes(normalizedQuery)) score += 70;
  if (description.includes(normalizedQuery)) score += 30;
  if (summary.includes(normalizedQuery)) score += 20;
  if (permissions.includes(normalizedQuery)) score += 15;
  if (tags.includes(normalizedQuery)) score += 15;
  if (category.includes(normalizedQuery)) score += 10;
  if (maintainer.includes(normalizedQuery)) score += 10;

  let tokenHits = 0;
  for (const token of tokens) {
    if (haystack.includes(token)) {
      tokenHits += 1;
      score += 8;
    }
  }

  if (tokenHits === tokens.length) score += 20;
  if (skill.status === 'vetted') score += 5;
  if (skill.status === 'deprecated') score -= 10;

  return score;
}

export function assessRisk(skill: Skill, intendedAction?: string) {
  const statusPenalty =
    skill.status === 'deprecated' ? 5 :
    skill.status === 'pending' ? 3 :
    0;

  const riskPenalty =
    skill.riskLevel === 'critical' ? 6 :
    skill.riskLevel === 'high' ? 4 :
    skill.riskLevel === 'medium' ? 2 :
    0;

  const action = normalize(intendedAction || '');
  const actionSensitivity =
    /(delete|destroy|admin|deploy|publish|execute|run|shell|token|credential|secret|write|modify|install|approve)/.test(action) ? 3 :
    /(read|list|search|inspect|view|lookup|summarize|query)/.test(action) ? 1 :
    0;

  const permissions = (skill.requiredPermissions || []).map(item => item.permission);
  const sensitivePermissions = permissions.filter(permission =>
    /(write|oauth|token|credential|secret|iam|admin|deploy|payment|email|filesystem|file system|shell|exec|database read\/write|cloud resources|messaging|drive access)/i.test(permission),
  );

  const score = statusPenalty + riskPenalty + actionSensitivity + Math.min(sensitivePermissions.length, 3);

  let recommendation: 'allow' | 'review' | 'avoid' | 'block';
  if (skill.status === 'deprecated' || skill.riskLevel === 'critical' || score >= 9) {
    recommendation = 'block';
  } else if (skill.riskLevel === 'high' || score >= 6) {
    recommendation = 'avoid';
  } else if (skill.status === 'pending' || skill.riskLevel === 'medium' || score >= 3) {
    recommendation = 'review';
  } else {
    recommendation = 'allow';
  }

  const reasons: string[] = [];
  if (skill.status === 'pending') reasons.push('The entry is pending review, not yet vetted.');
  if (skill.status === 'deprecated') reasons.push('The entry is deprecated and should not be adopted for new usage.');
  if (skill.riskLevel === 'high' || skill.riskLevel === 'critical') {
    reasons.push(`The registry marks this entry as ${skill.riskLevel} risk.`);
  }
  if (sensitivePermissions.length > 0) {
    reasons.push(`Sensitive permissions were detected: ${sensitivePermissions.join(', ')}.`);
  }
  if (intendedAction && actionSensitivity >= 3) {
    reasons.push('The intended action looks state-changing or privileged, so the recommendation is stricter.');
  }
  if (reasons.length === 0) {
    reasons.push('No major risk escalators were detected beyond the baseline registry metadata.');
  }

  const nextSteps =
    recommendation === 'allow' ? ['Proceed with normal review and standard user confirmation.'] :
    recommendation === 'review' ? ['Inspect the source repository.', 'Confirm the requested permissions are necessary.', 'Require explicit user confirmation before use.'] :
    recommendation === 'avoid' ? ['Prefer a lower-risk alternative.', 'If you must continue, require explicit approval and inspect the code first.'] :
    ['Do not use this entry for the intended action without a human override and deeper audit.'];

  return {
    recommendation,
    status: skill.status,
    riskLevel: skill.riskLevel,
    sensitivePermissions,
    reasons,
    nextSteps,
  };
}

export function rpcSuccess(id: JsonRpcId, result: unknown): JsonRpcSuccess {
  return {
    jsonrpc: '2.0',
    id,
    result,
  };
}

export function rpcError(id: JsonRpcId, code: number, message: string, data?: unknown): JsonRpcError {
  return {
    jsonrpc: '2.0',
    id,
    error: {
      code,
      message,
      ...(data === undefined ? {} : { data }),
    },
  };
}

function toolSuccess(payload: unknown): ToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(payload, null, 2),
      },
    ],
    isError: false,
  };
}

function toolError(message: string): ToolResult {
  return {
    content: [
      {
        type: 'text',
        text: message,
      },
    ],
    isError: true,
  };
}

function serializeSkill(skill: Skill) {
  return {
    id: skill.id,
    name: skill.name,
    slug: skill.slug,
    description: skill.description,
    status: skill.status,
    kind: skill.kind,
    skillType: skill.skillType ?? null,
    riskLevel: skill.riskLevel,
    category: {
      name: getCategoryName(skill),
      slug: getCategorySlug(skill),
    },
    maintainer: skill.maintainer ? {
      name: getMaintainerName(skill),
      slug: getMaintainerSlug(skill),
    } : null,
    requiredPermissions: (skill.requiredPermissions || []).map(item => item.permission),
    assessments: (skill.assessments || []).map(item => ({
      criterion: typeof item.criterion === 'string' ? item.criterion : item.criterion.name,
      score: item.score,
      notes: item.notes || null,
    })),
    assessmentSummary: skill.assessmentSummary || null,
    gitHubUrl: skill.gitHubUrl || null,
    license: skill.license || null,
    stats: skill.stats || null,
    github: skill.github || null,
    tags: (skill.tags || []).map(tag => (typeof tag === 'string' ? tag : { name: tag.name, slug: tag.slug })),
    updatedAt: skill.updatedAt,
    createdAt: skill.createdAt,
  };
}

function serializeSkillSummary(skill: Skill) {
  return {
    name: skill.name,
    slug: skill.slug,
    status: skill.status,
    kind: skill.kind,
    riskLevel: skill.riskLevel,
    category: getCategoryName(skill),
    maintainer: getMaintainerName(skill) || null,
    description: skill.description,
    requiredPermissions: (skill.requiredPermissions || []).map(item => item.permission),
    updatedAt: skill.updatedAt,
  };
}

function getCategoryName(skill: Skill): string {
  if (!skill.category) return '';
  return typeof skill.category === 'string' ? skill.category : skill.category.name;
}

function getCategorySlug(skill: Skill): string {
  if (!skill.category) return '';
  return typeof skill.category === 'string' ? skill.category : skill.category.slug;
}

function getMaintainerName(skill: Skill): string {
  if (!skill.maintainer) return '';
  return typeof skill.maintainer === 'string' ? skill.maintainer : skill.maintainer.name;
}

function getMaintainerSlug(skill: Skill): string {
  if (!skill.maintainer || typeof skill.maintainer === 'string') return '';
  return skill.maintainer.slug;
}

function parsePositiveInt(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value || '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseCsv(value: string | undefined, fallback: string[]) {
  if (!value) return fallback;
  const parsed = value.split(',').map(item => item.trim()).filter(Boolean);
  return parsed.length > 0 ? parsed : fallback;
}

function parseRequestedValues(values: string[] | undefined, fallback: string[]) {
  if (!values || values.length === 0) return fallback;
  return values.map(value => normalize(value));
}

function clampNumber(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function normalize(value: string) {
  return value.toLowerCase().trim().replace(/\s+/g, ' ');
}

function isRetryableFetchError(error: unknown) {
  if (!(error instanceof Error)) return false;
  if (error.name === 'AbortError') return true;
  return error.message === 'fetch failed';
}

function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

function requireString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Expected "${fieldName}" to be a non-empty string.`);
  }
  return value;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

function optionalNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function optionalStringArray(value: unknown, fieldName: string): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) {
    throw new Error(`Expected "${fieldName}" to be an array of strings.`);
  }
  return value;
}
