#!/usr/bin/env node

import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

import {
  createRegistryRuntime,
  createRuntimeOptionsFromEnv,
  rpcError,
} from './core.js';

export * from './core.js';

const RUNTIME = createRegistryRuntime(createRuntimeOptionsFromEnv(process.env));

async function processInputLine(line: string) {
  const trimmed = line.trim();
  if (!trimmed) return;

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (error) {
    writeMessage(rpcError(null, -32700, `Parse error: ${error instanceof Error ? error.message : String(error)}`));
    return;
  }

  const response = await RUNTIME.handlePayload(parsed);
  if (response) writeMessage(response);
}

function writeMessage(message: unknown) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function isMainModule() {
  const argv = process.argv[1];
  return Boolean(argv) && import.meta.url === pathToFileURL(argv).href;
}

export function startServer() {
  const rl = createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  rl.on('line', line => {
    processInputLine(line).catch(error => {
      console.error(`[aescut-mcp-registry] ${error instanceof Error ? error.stack || error.message : String(error)}`);
    });
  });

  rl.on('close', () => {
    process.exit(0);
  });
}

if (isMainModule()) {
  startServer();
}
