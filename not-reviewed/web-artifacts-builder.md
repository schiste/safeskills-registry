---
name: Web Artifacts Builder
slug: web-artifacts-builder
source: https://github.com/anthropics/skills/tree/main/skills/web-artifacts-builder
author: Anthropic
submittedBy: safeskills
submittedAt: 2026-02-27
category: Developer Tools
---

## Description

Suite of tools for creating elaborate, multi-component Claude.ai HTML artifacts using React 18, TypeScript, Vite, Parcel, Tailwind CSS, and shadcn/ui. Initializes project scaffolds, develops components, and bundles everything into a single self-contained HTML file.

## Permissions Required

- File System (Read/Write)
- Code Execution (Node.js — npm install, Vite, Parcel bundling)
- Network (npm package downloads)

## Notes

Runs `init-artifact.sh` to scaffold full React projects with 40+ pre-installed shadcn/ui components. Bundles via Parcel into single HTML artifacts. Requires Node 18+. The init script installs significant npm dependencies. Design guidelines emphasize avoiding "AI slop" aesthetics.
