# Releasing Aescut Packages

This repository ships the Aescut install surface across several package ecosystems.

## Distribution Matrix

These commands all resolve to the same npm-published JavaScript packages:

- `npx -y @aescut/install`
- `pnpm dlx @aescut/install`
- `yarn dlx @aescut/install`
- `bunx @aescut/install`
- `volta run npx -y @aescut/install`

That means there is no separate publish step for `pnpm`, `yarn`, `bun`, or `volta`. The source of truth is the npm release of:

- `@aescut/install`
- `@aescut/mcp-registry`

Additional package-manager surfaces are generated from release artifacts:

- Homebrew formula from the npm tarballs
- Winget manifests from a Windows release ZIP containing `aescut-install.exe`

## Release Order

1. Bump versions as needed.
2. Run validation:
   - `pnpm --filter @aescut/install type-check`
   - `pnpm --filter @aescut/mcp-registry type-check`
   - `pnpm --filter @aescut/mcp-registry-worker type-check`
   - `pnpm vitest run packages/mcp-registry/src/index.test.ts`
3. Publish npm packages:
   - `npm publish` in `packages/mcp-registry`
   - `npm publish` in `packages/install`
4. Generate the Homebrew formula from the published npm tarballs.
5. Build the Windows release ZIP containing `aescut-install.exe`.
6. Generate the Winget manifests from that Windows release ZIP.
7. Publish or submit ecosystem-specific metadata:
   - Homebrew tap update
   - Winget manifest submission

## Homebrew

Generate the formula with:

```bash
node infra/scripts/generate-homebrew-formula.mjs \
  --install-url https://registry.npmjs.org/@aescut/install/-/install-0.1.0.tgz \
  --install-sha256 <install-sha256> \
  --registry-url https://registry.npmjs.org/@aescut/mcp-registry/-/mcp-registry-0.1.0.tgz \
  --registry-sha256 <registry-sha256>
```

See [../Formula/README.md](../Formula/README.md).

## Winget

Generate manifests with:

```bash
node infra/scripts/generate-winget-manifests.mjs \
  --package-version 0.1.0 \
  --installer-url https://github.com/schiste/safeskills-registry/releases/download/v0.1.0/aescut-install-windows-x64.zip \
  --installer-sha256 <installer-sha256>
```

The script writes manifests under `Winget/manifests/`.

See [../Winget/README.md](../Winget/README.md).

## Important Constraint

Winget is not another way to publish the npm tarball. It is a Windows package channel and should point to a Windows release asset. Keep the npm release and the Windows release asset aligned by version.
