# Aescut Installer

One-command installer for the Aescut registry MCP server and the Aescut Guard policy bundle.

## What It Does

- writes a generic install bundle for any AI agent
- can optionally patch a Claude Desktop config directly
- optionally installs the bundled `aescut-guard` skill into a local Codex skills directory
- supports dry runs and custom config paths

## Usage

```bash
npx -y @aescut/install
```

Equivalent launchers:

```bash
pnpm dlx @aescut/install
yarn dlx @aescut/install
bunx @aescut/install
volta run npx -y @aescut/install
```

Homebrew:

```bash
brew install aescut/tap/aescut
aescut-install --launcher system-bin
```

Winget:

```powershell
winget install --id Aescut.AescutInstaller -e
```

The Winget manifest is generated at release time from a Windows ZIP that contains `aescut-install.exe`. See [../../Winget/README.md](../../Winget/README.md).

The Homebrew formula is generated from the published npm tarballs for both `@aescut/install` and `@aescut/mcp-registry` using [infra/scripts/generate-homebrew-formula.mjs](../../infra/scripts/generate-homebrew-formula.mjs).

Useful flags:

- `--client generic|claude-desktop`
- `--launcher npx|pnpm-dlx|yarn-dlx|bunx|volta-npx|system-bin`
- `--config-path /absolute/path/to/config.json`
- `--bundle-dir /absolute/path/to/bundle`
- `--cms-url https://cms.aescut.dev`
- `--cms-api-key <key>`
- `--dry-run`
- `--print`
- `--skip-guard`

## What Gets Written

```json
{
  "mcpServers": {
    "aescut-registry": {
      "command": "npx",
      "args": ["-y", "@aescut/mcp-registry"],
      "env": {
        "SAFE_SKILLS_CMS_URL": "https://cms.aescut.dev"
      }
    }
  }
}
```

The generic bundle also includes:

- `aescut-guard.md` for system prompts and policy instructions
- `aescut-guard.skill.md` for agents that support skill-style local bundles
- `README.md` with generic install guidance

## Launcher Mapping

- `npx` writes `command: "npx"` with `args: ["-y", "@aescut/mcp-registry"]`
- `pnpm-dlx` writes `command: "pnpm"` with `args: ["dlx", "@aescut/mcp-registry"]`
- `yarn-dlx` writes `command: "yarn"` with `args: ["dlx", "@aescut/mcp-registry"]`
- `bunx` writes `command: "bunx"` with `args: ["@aescut/mcp-registry"]`
- `volta-npx` writes `command: "volta"` with `args: ["run", "npx", "-y", "@aescut/mcp-registry"]`
- `system-bin` writes `command: "aescut-mcp-registry"` with no args and is the right choice after a Homebrew install
