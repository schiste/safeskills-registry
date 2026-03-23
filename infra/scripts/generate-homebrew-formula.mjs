#!/usr/bin/env node

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../..');
const metadataPath = path.join(repoRoot, 'infra', 'release-metadata.json');
const templatePath = path.join(repoRoot, 'packages', 'install', 'assets', 'homebrew', 'aescut.rb.template');
const outputPath = path.join(repoRoot, 'Formula', 'aescut.rb');

const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) {
  const key = process.argv[index];
  const value = process.argv[index + 1];
  if (!key?.startsWith('--') || !value) {
    usage();
  }
  args.set(key, value);
}

const installUrl = args.get('--install-url');
const installSha256 = args.get('--install-sha256');
const registryUrl = args.get('--registry-url');
const registrySha256 = args.get('--registry-sha256');

if (!installUrl || !installSha256 || !registryUrl || !registrySha256) {
  usage();
}

const metadata = JSON.parse(await readFile(metadataPath, 'utf8'));
const template = await readFile(templatePath, 'utf8');
const rendered = template
  .replace('{{REPOSITORY_URL}}', metadata.repositoryUrl)
  .replace('{{INSTALL_URL}}', installUrl)
  .replace('{{INSTALL_SHA256}}', installSha256)
  .replace('{{REGISTRY_URL}}', registryUrl)
  .replace('{{REGISTRY_SHA256}}', registrySha256);

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, rendered, 'utf8');

process.stdout.write(`${outputPath}\n`);

function usage() {
  process.stderr.write(
    [
      'Usage:',
      '  node infra/scripts/generate-homebrew-formula.mjs \\',
      '    --install-url https://registry.npmjs.org/@aescut/install/-/install-0.1.0.tgz \\',
      '    --install-sha256 <sha256> \\',
      '    --registry-url https://registry.npmjs.org/@aescut/mcp-registry/-/mcp-registry-0.1.0.tgz \\',
      '    --registry-sha256 <sha256>',
    ].join('\n'),
  );
  process.exit(1);
}
