---
name: Doc Co-Authoring
slug: doc-coauthoring
source: https://github.com/anthropics/skills/tree/main/skills/doc-coauthoring
author: Anthropic
submittedBy: safeskills
submittedAt: 2026-02-27
category: Communication & Writing
---

## Description

Guides users through a structured workflow for co-authoring documentation, proposals, technical specs, and decision docs. Three-stage process: Context Gathering, Refinement & Structure, and Reader Testing (using sub-agents for blind review).

## Permissions Required

- File System (Write)
- External Integrations (optional — Slack, Google Drive, SharePoint for context gathering)
- Subagent Spawning (for Reader Testing stage)

## Notes

Primarily a conversational workflow skill. File system writes are limited to creating the document artifact. May optionally access external integrations (Slack, Drive) if connectors are enabled, to pull context during the gathering phase.
