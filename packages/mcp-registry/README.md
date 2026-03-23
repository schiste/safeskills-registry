# Aescut Registry MCP

Publishable stdio MCP server for querying the Aescut registry.

The server talks to the existing Payload CMS API instead of querying the backing database directly.

## Tools

- `lookup_skill`: fetch one registry entry by slug
- `search_skills`: search pending, vetted, and deprecated entries
- `check_risk`: summarize whether a skill should be allowed, reviewed, or blocked for an intended action
- `list_categories`: browse registry categories with skill counts

## Runtime Environment

- `SAFE_SKILLS_CMS_URL` or `CMS_URL`: Payload base URL, default `http://localhost:3333`
- `SAFE_SKILLS_CMS_API_KEY` or `CMS_API_KEY`: optional admin API key for private deployments
- `SAFE_SKILLS_MCP_CACHE_TTL_MS`: in-memory cache TTL, default `30000`
- `SAFE_SKILLS_MCP_FETCH_TIMEOUT_MS`: per-request timeout, default `30000`
- `SAFE_SKILLS_MCP_STATUSES`: comma-separated statuses to expose, default `pending,vetted,deprecated`

## Local Run

```bash
pnpm --filter @aescut/mcp-registry build
node packages/mcp-registry/dist/index.js
```

## Published Run

```bash
npx -y @aescut/mcp-registry
```

Equivalent launchers:

```bash
pnpm dlx @aescut/mcp-registry
yarn dlx @aescut/mcp-registry
bunx @aescut/mcp-registry
volta run npx -y @aescut/mcp-registry
aescut-mcp-registry
```

## Example MCP Config

```json
{
  "mcpServers": {
    "aescut-registry": {
      "command": "node",
      "args": [
        "/absolute/path/to/aescut/packages/mcp-registry/dist/index.js"
      ],
      "env": {
        "SAFE_SKILLS_CMS_URL": "http://localhost:3333"
      }
    }
  }
}
```

## One-Command Install

Use the dedicated installer package when you want to write a client config automatically:

```bash
npx -y @aescut/install
```

That installer now writes a generic install bundle for any AI agent, can optionally patch a supported client config, and can also install the bundled Aescut Guard skill into a local Codex skills directory.

## Cloudflare Deployment

A stateless Streamable HTTP transport is provided in [../../workers/mcp-registry](../../workers/mcp-registry). It reuses the same registry core and is ready to deploy with Wrangler once `CMS_URL` and optional `CMS_API_KEY`/`MCP_AUTH_TOKEN` secrets are set.

## Notes

- The server is read-only.
- Draft entries are excluded by default.
- The `check_risk` recommendation is heuristic and intentionally conservative for `pending`, `deprecated`, `high`, and `critical` entries.
- A companion policy skill is available at [../../skills/aescut-guard/SKILL.md](../../skills/aescut-guard/SKILL.md) to encourage agents to consult the registry before using or recommending skills and MCP servers.
