#!/usr/bin/env node

import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

type ClientName = 'generic' | 'claude-desktop';
type LauncherName = 'npx' | 'pnpm-dlx' | 'yarn-dlx' | 'bunx' | 'volta-npx' | 'system-bin';

interface CliOptions {
  client: ClientName;
  launcher: LauncherName;
  configPath?: string;
  bundleDir?: string;
  cmsUrl: string;
  cmsApiKey?: string;
  dryRun: boolean;
  print: boolean;
  skipGuard: boolean;
  codexSkillsDir?: string;
}

interface McpConfig {
  mcpServers?: Record<string, unknown>;
  [key: string]: unknown;
}

const DEFAULT_PRODUCTION_CMS_URL = process.env.AESCUT_CMS_URL || 'https://cms.aescut.dev';
const SERVER_KEY = 'aescut-registry';
const INSTALLER_DIR = path.dirname(fileURLToPath(import.meta.url));
const GUARD_SKILL_SOURCE = path.resolve(INSTALLER_DIR, '../assets/aescut-guard/SKILL.md');
const GUARD_PROMPT_SOURCE = path.resolve(INSTALLER_DIR, '../assets/aescut-guard/PROMPT.md');

main().catch(error => {
  console.error(`aescut-install: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const bundleDir = options.bundleDir || defaultBundleDir();
  const bundleConfigPath = path.join(bundleDir, 'mcp.json');
  const promptPath = path.join(bundleDir, 'aescut-guard.md');
  const skillPath = path.join(bundleDir, 'aescut-guard.skill.md');
  const readmePath = path.join(bundleDir, 'README.md');
  const configPath = options.configPath || defaultConfigPath(options.client, bundleConfigPath);

  const nextConfig = await buildConfig(configPath, options);
  const plannedActions: string[] = [];

  if (options.print || options.dryRun) {
    plannedActions.push(`Bundle directory: ${bundleDir}`);
    plannedActions.push(`Launcher: ${options.launcher}`);
    plannedActions.push(`MCP config path: ${configPath}`);
    plannedActions.push(`Generic MCP snippet: ${bundleConfigPath}`);
    plannedActions.push(`Generic guard prompt: ${promptPath}`);
    plannedActions.push(JSON.stringify(nextConfig, null, 2));
  } else {
    await writeBundle(bundleDir, {
      config: nextConfig,
      bundleConfigPath,
      promptPath,
      skillPath,
      readmePath,
      client: options.client,
      launcher: options.launcher,
      configPath,
    });
    plannedActions.push(`Wrote generic agent bundle: ${bundleDir}`);

    if (configPath !== bundleConfigPath) {
      await writeConfig(configPath, nextConfig);
      plannedActions.push(`Updated client config: ${configPath}`);
    } else {
      plannedActions.push(`Updated MCP config: ${configPath}`);
    }
  }

  if (!options.skipGuard) {
    const guardPath = await maybeInstallGuardSkill(options);
    if (guardPath) {
      plannedActions.push(
        options.dryRun || options.print ?
          `Would install Aescut Guard: ${guardPath}` :
          `Installed Aescut Guard: ${guardPath}`,
      );
    }
  }

  process.stdout.write(`${plannedActions.join('\n')}\n`);
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    client: 'generic',
    launcher: 'npx',
    cmsUrl: DEFAULT_PRODUCTION_CMS_URL,
    dryRun: false,
    print: false,
    skipGuard: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    switch (arg) {
      case '--client':
        options.client = requireClient(argv[++index]);
        break;
      case '--launcher':
        options.launcher = requireLauncher(argv[++index]);
        break;
      case '--config-path':
        options.configPath = requireValue(arg, argv[++index]);
        break;
      case '--bundle-dir':
        options.bundleDir = requireValue(arg, argv[++index]);
        break;
      case '--cms-url':
        options.cmsUrl = requireValue(arg, argv[++index]);
        break;
      case '--auth-token':
      case '--cms-api-key':
        options.cmsApiKey = requireValue(arg, argv[++index]);
        break;
      case '--codex-skills-dir':
        options.codexSkillsDir = requireValue(arg, argv[++index]);
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--print':
        options.print = true;
        break;
      case '--skip-guard':
        options.skipGuard = true;
        break;
      case '--help':
      case '-h':
        printHelp();
        process.exit(0);
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function printHelp() {
  process.stdout.write(
    [
      'Usage: aescut-install [options]',
      '',
      'Options:',
      '  --client <generic|claude-desktop>',
      '  --launcher <npx|pnpm-dlx|yarn-dlx|bunx|volta-npx|system-bin>',
      '  --config-path <path>',
      '  --bundle-dir <path>',
      '  --cms-url <url>',
      '  --cms-api-key <key>',
      '  --codex-skills-dir <path>',
      '  --dry-run',
      '  --print',
      '  --skip-guard',
    ].join('\n'),
  );
}

function requireValue(flag: string, value: string | undefined) {
  if (!value) {
    throw new Error(`Missing value for ${flag}`);
  }

  return value;
}

function requireClient(value: string | undefined): ClientName {
  if (value === 'claude-desktop' || value === 'generic') {
    return value;
  }

  throw new Error(`Unsupported client: ${value || '<missing>'}`);
}

function requireLauncher(value: string | undefined): LauncherName {
  if (
    value === 'npx' ||
    value === 'pnpm-dlx' ||
    value === 'yarn-dlx' ||
    value === 'bunx' ||
    value === 'volta-npx' ||
    value === 'system-bin'
  ) {
    return value;
  }

  throw new Error(`Unsupported launcher: ${value || '<missing>'}`);
}

function defaultBundleDir() {
  return path.join(os.homedir(), '.aescut', 'install');
}

function defaultConfigPath(client: ClientName, genericConfigPath: string) {
  if (client === 'generic') {
    return genericConfigPath;
  }

  switch (process.platform) {
    case 'darwin':
      return path.join(os.homedir(), 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
    case 'win32':
      return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Claude', 'claude_desktop_config.json');
    default:
      return path.join(os.homedir(), '.config', 'Claude', 'claude_desktop_config.json');
  }
}

async function buildConfig(configPath: string, options: CliOptions) {
  const existing = await readExistingConfig(configPath);
  const nextConfig: McpConfig = {
    ...existing,
    mcpServers: {
      ...asObject(existing.mcpServers),
      [SERVER_KEY]: buildServerConfig(options),
    },
  };

  return nextConfig;
}

function buildServerConfig(options: CliOptions) {
  const env: Record<string, string> = {
    SAFE_SKILLS_CMS_URL: options.cmsUrl,
  };

  if (options.cmsApiKey) {
    env.SAFE_SKILLS_CMS_API_KEY = options.cmsApiKey;
  }

  const launcher = buildLauncher(options.launcher);

  return {
    command: launcher.command,
    args: launcher.args,
    env,
  };
}

async function readExistingConfig(configPath: string): Promise<McpConfig> {
  try {
    const contents = await readFile(configPath, 'utf8');
    if (contents.trim() === '') {
      return {};
    }
    const parsed = JSON.parse(contents) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('existing config is not a JSON object');
    }
    return parsed as McpConfig;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return {};
    }

    if (error instanceof SyntaxError) {
      throw new Error(`Cannot update ${configPath}: invalid JSON`);
    }

    throw error;
  }
}

async function writeConfig(configPath: string, nextConfig: McpConfig) {
  await mkdir(path.dirname(configPath), { recursive: true });

  const backupPath = `${configPath}.bak`;
  try {
    const existing = await readFile(configPath, 'utf8');
    await writeFile(backupPath, existing, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error;
    }
  }

  await writeFile(configPath, `${JSON.stringify(nextConfig, null, 2)}\n`, 'utf8');
}

async function writeBundle(
  bundleDir: string,
  bundle: {
    config: McpConfig;
    bundleConfigPath: string;
    promptPath: string;
    skillPath: string;
    readmePath: string;
    client: ClientName;
    launcher: LauncherName;
    configPath: string;
  },
) {
  await mkdir(bundleDir, { recursive: true });

  const [promptContent, skillContent] = await Promise.all([
    readFile(GUARD_PROMPT_SOURCE, 'utf8'),
    readFile(GUARD_SKILL_SOURCE, 'utf8'),
  ]);

  await Promise.all([
    writeFile(bundle.bundleConfigPath, `${JSON.stringify(bundle.config, null, 2)}\n`, 'utf8'),
    writeFile(bundle.promptPath, promptContent, 'utf8'),
    writeFile(bundle.skillPath, skillContent, 'utf8'),
    writeFile(bundle.readmePath, renderBundleReadme(bundle), 'utf8'),
  ]);
}

async function maybeInstallGuardSkill(options: CliOptions) {
  const codexSkillsDir = await resolveCodexSkillsDir(options);
  if (!codexSkillsDir) return null;

  const targetPath = path.join(codexSkillsDir, 'aescut-guard', 'SKILL.md');
  if (options.dryRun || options.print) {
    return targetPath;
  }

  const skillContent = await readFile(GUARD_SKILL_SOURCE, 'utf8');
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, skillContent, 'utf8');
  return targetPath;
}

async function resolveCodexSkillsDir(options: CliOptions) {
  if (options.codexSkillsDir) {
    return options.codexSkillsDir;
  }

  const defaultPath = path.join(os.homedir(), '.codex', 'skills');
  try {
    const info = await stat(defaultPath);
    return info.isDirectory() ? defaultPath : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  return value as Record<string, unknown>;
}

function renderBundleReadme(bundle: {
  bundleConfigPath: string;
  promptPath: string;
  skillPath: string;
  client: ClientName;
  launcher: LauncherName;
  configPath: string;
}) {
  const configLine =
    bundle.client === 'generic' ?
      `- Merge or copy \`mcp.json\` from this directory into your agent's MCP config.` :
      `- Your client-specific MCP config was written to \`${bundle.configPath}\`. The generic \`mcp.json\` file in this directory is still reusable for other agents.`;

  return [
    '# Aescut Install Bundle',
    '',
    'This directory is agent-agnostic. Use it with any AI agent that supports MCP plus either system instructions, local skills, or reusable prompts.',
    '',
    'Files:',
    `- \`${path.basename(bundle.bundleConfigPath)}\` - generic MCP config snippet using the selected launcher \`${bundle.launcher}\``,
    `- \`${path.basename(bundle.promptPath)}\` - generic guard prompt for system instructions or local policy packs`,
    `- \`${path.basename(bundle.skillPath)}\` - skill-flavored variant for agents that support SKILL-style local bundles`,
    '',
    'How to use it:',
    configLine,
    `- Load \`${path.basename(bundle.promptPath)}\` into your agent's system prompt, policy prompt, or reusable instruction mechanism.`,
    `- If your agent supports local skill bundles, you can instead adapt \`${path.basename(bundle.skillPath)}\`.`,
    '',
    'Supported installer commands:',
    '- `npx -y @aescut/install`',
    '- `pnpm dlx @aescut/install`',
    '- `yarn dlx @aescut/install`',
    '- `bunx @aescut/install`',
    '- `volta run npx -y @aescut/install`',
    '- `brew install aescut/tap/aescut`',
    '',
    `Selected launcher for this bundle: \`${bundle.launcher}\`.`,
    '',
  ].join('\n');
}

function buildLauncher(launcher: LauncherName) {
  switch (launcher) {
    case 'pnpm-dlx':
      return {
        command: 'pnpm',
        args: ['dlx', '@aescut/mcp-registry'],
      };
    case 'yarn-dlx':
      return {
        command: 'yarn',
        args: ['dlx', '@aescut/mcp-registry'],
      };
    case 'bunx':
      return {
        command: 'bunx',
        args: ['@aescut/mcp-registry'],
      };
    case 'volta-npx':
      return {
        command: 'volta',
        args: ['run', 'npx', '-y', '@aescut/mcp-registry'],
      };
    case 'system-bin':
      return {
        command: 'aescut-mcp-registry',
        args: [],
      };
    case 'npx':
    default:
      return {
        command: 'npx',
        args: ['-y', '@aescut/mcp-registry'],
      };
  }
}
