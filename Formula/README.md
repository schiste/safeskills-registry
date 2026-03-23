# Homebrew Formula

The Homebrew formula for Aescut is generated at release time after both npm packages are published:

- `@aescut/install`
- `@aescut/mcp-registry`

Generate the formula with:

```bash
node infra/scripts/generate-homebrew-formula.mjs \
  --install-url https://registry.npmjs.org/@aescut/install/-/install-0.1.0.tgz \
  --install-sha256 <install-sha256> \
  --registry-url https://registry.npmjs.org/@aescut/mcp-registry/-/mcp-registry-0.1.0.tgz \
  --registry-sha256 <registry-sha256>
```

That command writes `Formula/aescut.rb`.
