# Deployment

## Branch Model

- `main` deploys the MCP worker to the staging environment.
- `production` deploys the MCP worker to the production environment.

Treat `production` as a protected release branch. Changes should land on `main` first, be verified in staging, then be promoted to `production`.

## Cloudflare Worker Environments

The worker is defined in [workers/mcp-registry/wrangler.jsonc](../workers/mcp-registry/wrangler.jsonc) with two environments:

- `staging` -> `aescut-registry-mcp-staging`
- `production` -> `aescut-registry-mcp`

## GitHub Actions

The deploy workflow lives in [../.github/workflows/deploy-mcp-worker.yml](../.github/workflows/deploy-mcp-worker.yml).

It deploys automatically when:

- code is pushed to `main` for staging
- code is pushed to `production` for production

Production should use GitHub's protected `production` environment with required reviewers.

## Required GitHub Secrets

Add these secrets to both the `staging` and `production` GitHub environments:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Use environment-specific values where appropriate.

## Required Cloudflare Secrets / Vars

Set these on each Wrangler environment:

Secrets:

- `CMS_API_KEY` or `SAFE_SKILLS_CMS_API_KEY`
- `MCP_AUTH_TOKEN`

Vars:

- `CMS_URL` or `SAFE_SKILLS_CMS_URL`
- `ALLOWED_ORIGINS`

Recommended production posture:

- keep `MCP_AUTH_TOKEN` enabled
- keep `ALLOWED_ORIGINS` narrow
- point production at a production CMS, not staging
- use a distinct CMS API key per environment

## Repository Hardening

- CODEOWNERS requires review by the repository owner for the deployment-critical paths.
- `Validate` runs on PRs and on pushes to `main` and `production`.
- `Deploy MCP Worker` is concurrency-protected and environment-gated.

## Suggested Promotion Flow

1. Merge changes into `main`.
2. Let GitHub Actions deploy staging automatically.
3. Verify `/health`, MCP `initialize`, `tools/list`, and a real `search_skills` call against staging.
4. Merge or fast-forward `main` into `production`.
5. Approve the protected production deployment.
