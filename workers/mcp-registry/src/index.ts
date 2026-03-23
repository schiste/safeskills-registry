import {
  createRegistryRuntime,
  createRuntimeOptionsFromEnv,
  rpcError,
  SUPPORTED_PROTOCOL_VERSIONS,
} from '../../../packages/mcp-registry/src/core.js';

interface Env {
  SAFE_SKILLS_CMS_URL?: string;
  CMS_URL?: string;
  SAFE_SKILLS_CMS_API_KEY?: string;
  CMS_API_KEY?: string;
  SAFE_SKILLS_MCP_CACHE_TTL_MS?: string;
  SAFE_SKILLS_MCP_FETCH_TIMEOUT_MS?: string;
  SAFE_SKILLS_MCP_STATUSES?: string;
  MCP_AUTH_TOKEN?: string;
  ALLOWED_ORIGINS?: string;
}

let runtimeCache: ReturnType<typeof createRegistryRuntime> | undefined;
let runtimeKey = '';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/health') {
      return json({
        ok: true,
        endpoint: '/mcp',
        transport: 'streamable-http',
      });
    }

    if (url.pathname !== '/mcp') {
      return json({ error: 'Not found' }, 404);
    }

    const originError = validateOrigin(request, env);
    if (originError) return originError;

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(request, env),
      });
    }

    if (request.method === 'GET' || request.method === 'DELETE') {
      return methodNotAllowed(request, env);
    }

    if (request.method !== 'POST') {
      return methodNotAllowed(request, env);
    }

    const authError = verifyAuth(request, env);
    if (authError) return authError;

    const protocolVersion = negotiateProtocolVersion(request, env);
    if (protocolVersion instanceof Response) return protocolVersion;

    let payload: unknown;
    try {
      payload = await request.json();
    } catch (error) {
      return jsonRpcHttpError(
        request,
        env,
        protocolVersion,
        400,
        rpcError(null, -32700, `Parse error: ${error instanceof Error ? error.message : String(error)}`),
      );
    }

    if (isClientResponse(payload)) {
      return new Response(null, {
        status: 202,
        headers: buildBaseHeaders(request, env, protocolVersion),
      });
    }

    const runtime = getRuntime(env);
    const response = await runtime.handlePayload(payload);

    if (response === null) {
      return new Response(null, {
        status: 202,
        headers: buildBaseHeaders(request, env, protocolVersion),
      });
    }

    return new Response(JSON.stringify(response), {
      status: 200,
      headers: buildJsonHeaders(request, env, protocolVersion),
    });
  },
};

function getRuntime(env: Env) {
  const key = JSON.stringify({
    cmsUrl: env.SAFE_SKILLS_CMS_URL || env.CMS_URL || '',
    cmsApiKey: env.SAFE_SKILLS_CMS_API_KEY || env.CMS_API_KEY || '',
    cacheTtlMs: env.SAFE_SKILLS_MCP_CACHE_TTL_MS || '',
    fetchTimeoutMs: env.SAFE_SKILLS_MCP_FETCH_TIMEOUT_MS || '',
    statuses: env.SAFE_SKILLS_MCP_STATUSES || '',
  });

  if (!runtimeCache || key !== runtimeKey) {
    runtimeCache = createRegistryRuntime(createRuntimeOptionsFromEnv(envToRecord(env)));
    runtimeKey = key;
  }

  return runtimeCache;
}

function validateOrigin(request: Request, env: Env): Response | null {
  const origin = request.headers.get('Origin');
  if (!origin) return null;

  const allowedOrigins = parseCsv(env.ALLOWED_ORIGINS);
  const requestOrigin = new URL(request.url).origin;
  if (origin === requestOrigin || allowedOrigins.includes(origin)) {
    return null;
  }

  return jsonRpcHttpError(
    request,
    env,
    request.headers.get('MCP-Protocol-Version') || undefined,
    403,
    rpcError(null, -32001, `Forbidden origin: ${origin}`),
  );
}

function verifyAuth(request: Request, env: Env): Response | null {
  if (!env.MCP_AUTH_TOKEN) return null;

  const auth = request.headers.get('Authorization');
  if (auth === `Bearer ${env.MCP_AUTH_TOKEN}`) {
    return null;
  }

  return jsonRpcHttpError(
    request,
    env,
    request.headers.get('MCP-Protocol-Version') || undefined,
    401,
    rpcError(null, -32001, 'Unauthorized'),
  );
}

function negotiateProtocolVersion(request: Request, env: Env): string | Response {
  const header = request.headers.get('MCP-Protocol-Version');
  if (!header) {
    return '2025-03-26';
  }

  if (!SUPPORTED_PROTOCOL_VERSIONS.includes(header as (typeof SUPPORTED_PROTOCOL_VERSIONS)[number])) {
    return new Response(JSON.stringify(rpcError(null, -32600, `Unsupported MCP protocol version: ${header}`)), {
      status: 400,
      headers: buildJsonHeaders(request, env),
    });
  }

  return header;
}

function methodNotAllowed(request: Request, env: Env) {
  return new Response(JSON.stringify(rpcError(null, -32601, `Method not allowed: ${request.method}`)), {
    status: 405,
    headers: {
      ...buildJsonHeaders(request, env),
      Allow: 'POST, OPTIONS',
    },
  });
}

function isClientResponse(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return false;
  }

  const candidate = payload as Record<string, unknown>;
  return candidate.jsonrpc === '2.0' && typeof candidate.method !== 'string' && ('result' in candidate || 'error' in candidate);
}

function buildBaseHeaders(request: Request, env: Env, protocolVersion?: string): HeadersInit {
  const headers: Record<string, string> = {
    'Cache-Control': 'no-store',
    ...buildCorsHeaders(request, env),
  };

  if (protocolVersion) {
    headers['MCP-Protocol-Version'] = protocolVersion;
  }

  return headers;
}

function buildJsonHeaders(request: Request, env: Env, protocolVersion?: string): HeadersInit {
  return {
    ...buildBaseHeaders(request, env, protocolVersion),
    'Content-Type': 'application/json; charset=utf-8',
  };
}

function buildCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  if (!origin) return {};

  const allowedOrigins = parseCsv(env.ALLOWED_ORIGINS);
  const requestOrigin = new URL(request.url).origin;
  if (origin !== requestOrigin && !allowedOrigins.includes(origin)) {
    return {};
  }

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'accept, authorization, content-type, last-event-id, mcp-protocol-version, mcp-session-id',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function jsonRpcHttpError(
  request: Request,
  env: Env,
  protocolVersion: string | undefined,
  status: number,
  payload: unknown,
) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: buildJsonHeaders(request, env, protocolVersion),
  });
}

function parseCsv(value: string | undefined) {
  return (value || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function envToRecord(env: Env): Record<string, string | undefined> {
  return {
    SAFE_SKILLS_CMS_URL: env.SAFE_SKILLS_CMS_URL,
    CMS_URL: env.CMS_URL,
    SAFE_SKILLS_CMS_API_KEY: env.SAFE_SKILLS_CMS_API_KEY,
    CMS_API_KEY: env.CMS_API_KEY,
    SAFE_SKILLS_MCP_CACHE_TTL_MS: env.SAFE_SKILLS_MCP_CACHE_TTL_MS,
    SAFE_SKILLS_MCP_FETCH_TIMEOUT_MS: env.SAFE_SKILLS_MCP_FETCH_TIMEOUT_MS,
    SAFE_SKILLS_MCP_STATUSES: env.SAFE_SKILLS_MCP_STATUSES,
  };
}
