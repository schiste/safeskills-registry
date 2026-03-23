import { describe, expect, it } from 'vitest';
import { assessRisk, createRegistryRuntime, scoreSkill } from './index';

const baseSkill = {
  id: 'skill-1',
  name: 'MCP Fetch',
  slug: 'mcp-fetch',
  description: 'Fetches remote content and converts it to markdown.',
  category: { id: 'cat-1', name: 'Developer Tools', slug: 'developer-tools' },
  tags: [{ id: 'tag-1', name: 'mcp', slug: 'mcp' }],
  riskLevel: 'medium' as const,
  requiredPermissions: [{ permission: 'Network (HTTP)' }],
  assessments: [],
  kind: 'mcp-server' as const,
  status: 'vetted' as const,
  createdAt: '2026-03-01T00:00:00.000Z',
  updatedAt: '2026-03-10T00:00:00.000Z',
};

describe('scoreSkill', () => {
  it('prefers exact slug matches', () => {
    expect(scoreSkill(baseSkill, 'mcp-fetch')).toBeGreaterThan(100);
  });

  it('finds permission and description matches', () => {
    expect(scoreSkill(baseSkill, 'network')).toBeGreaterThan(0);
    expect(scoreSkill(baseSkill, 'markdown')).toBeGreaterThan(0);
  });
});

describe('assessRisk', () => {
  it('returns review for a medium-risk vetted skill with network access', () => {
    expect(assessRisk(baseSkill, 'fetch documentation')).toMatchObject({
      recommendation: 'review',
      riskLevel: 'medium',
      status: 'vetted',
    });
  });

  it('blocks deprecated critical entries', () => {
    const riskySkill = {
      ...baseSkill,
      slug: 'critical-admin-tool',
      riskLevel: 'critical' as const,
      status: 'deprecated' as const,
      requiredPermissions: [
        { permission: 'IAM Admin' },
        { permission: 'Cloud Resources (Write)' },
      ],
    };

    expect(assessRisk(riskySkill, 'deploy infrastructure')).toMatchObject({
      recommendation: 'block',
      riskLevel: 'critical',
      status: 'deprecated',
    });
  });
});

describe('createRegistryRuntime', () => {
  it('returns initialize and tools/list responses', async () => {
    const runtime = createRegistryRuntime({
      cmsUrl: 'https://cms.aescut.dev',
      fetchImpl: fetch,
    });

    await expect(
      runtime.handlePayload({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-11-25' },
      }),
    ).resolves.toMatchObject({
      jsonrpc: '2.0',
      id: 1,
      result: {
        protocolVersion: '2025-11-25',
        serverInfo: {
          name: '@aescut/mcp-registry',
        },
      },
    });

    await expect(
      runtime.handlePayload({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/list',
      }),
    ).resolves.toMatchObject({
      jsonrpc: '2.0',
      id: 2,
      result: {
        tools: expect.arrayContaining([
          expect.objectContaining({ name: 'lookup_skill' }),
          expect.objectContaining({ name: 'check_risk' }),
        ]),
      },
    });
  });
});
