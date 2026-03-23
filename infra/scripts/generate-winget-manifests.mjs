#!/usr/bin/env node

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../..');
const metadataPath = path.join(repoRoot, 'infra', 'release-metadata.json');
const templateDir = path.join(repoRoot, 'packages', 'install', 'assets', 'winget');
const metadata = JSON.parse(await readFile(metadataPath, 'utf8'));

const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) {
  const key = process.argv[index];
  const value = process.argv[index + 1];
  if (!key?.startsWith('--') || !value) {
    usage();
  }
  args.set(key, value);
}

const packageVersion = args.get('--package-version');
const installerUrl = packageVersion
  ? args.get('--installer-url') || `${metadata.releaseBaseUrl}/v${packageVersion}/aescut-install-windows-x64.zip`
  : args.get('--installer-url');
const installerSha256 = args.get('--installer-sha256');
const packageIdentifier = args.get('--package-identifier') || 'Aescut.AescutInstaller';
const manifestVersion = args.get('--manifest-version') || '1.9.0';
const relativeFilePath = args.get('--relative-file-path') || 'aescut-install.exe';
const outputRoot = args.get('--output-dir') || path.join(repoRoot, 'Winget', 'manifests');

if (!packageVersion || !installerUrl || !installerSha256) {
  usage();
}

const packageLeaf = packageIdentifier.split('.').at(-1);
if (!packageLeaf) {
  throw new Error(`Invalid package identifier: ${packageIdentifier}`);
}

const versionDir = path.join(
  outputRoot,
  packageLeaf[0].toLowerCase(),
  packageIdentifier.split('.')[0],
  packageLeaf,
  packageVersion,
);

const replacements = {
  '{{MANIFEST_VERSION}}': manifestVersion,
  '{{PACKAGE_IDENTIFIER}}': packageIdentifier,
  '{{PACKAGE_VERSION}}': packageVersion,
  '{{INSTALLER_URL}}': installerUrl,
  '{{INSTALLER_SHA256}}': installerSha256,
  '{{RELATIVE_FILE_PATH}}': relativeFilePath,
  '{{REPOSITORY_URL}}': metadata.repositoryUrl,
  '{{ISSUES_URL}}': metadata.issuesUrl,
  '{{LICENSE_URL}}': metadata.licenseUrl,
};

const files = [
  ['version.yaml.template', `${packageIdentifier}.yaml`],
  ['defaultLocale.yaml.template', `${packageIdentifier}.locale.en-US.yaml`],
  ['installer.yaml.template', `${packageIdentifier}.installer.yaml`],
];

await mkdir(versionDir, { recursive: true });

for (const [templateName, outputName] of files) {
  const template = await readFile(path.join(templateDir, templateName), 'utf8');
  const rendered = Object.entries(replacements).reduce(
    (content, [needle, value]) => content.replaceAll(needle, value),
    template,
  );
  await writeFile(path.join(versionDir, outputName), rendered, 'utf8');
}

process.stdout.write(`${versionDir}\n`);

function usage() {
  process.stderr.write(
    [
      'Usage:',
      '  node infra/scripts/generate-winget-manifests.mjs \\',
      '    --package-version 0.1.0 \\',
      '    --installer-sha256 <sha256> \\',
      '    [--installer-url <release-asset-url>] \\',
      '    [--relative-file-path aescut-install.exe] \\',
      '    [--manifest-version 1.9.0] \\',
      '    [--package-identifier Aescut.AescutInstaller] \\',
      '    [--output-dir ./Winget/manifests]',
    ].join('\n'),
  );
  process.exit(1);
}
