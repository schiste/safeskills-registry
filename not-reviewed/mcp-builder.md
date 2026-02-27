---
name: MCP Builder
slug: mcp-builder
source: https://github.com/anthropics/skills/tree/main/skills/mcp-builder
author: Anthropic
submittedBy: safeskills
submittedAt: 2026-02-27
category: Developer Tools
---

## Description

Guide for creating high-quality MCP (Model Context Protocol) servers that enable LLMs to interact with external services through well-designed tools. Covers research, implementation, testing, and evaluation across TypeScript and Python.

## Permissions Required

- File System (Read/Write)
- Code Execution (Node.js/npm, Python/pip)
- Network (fetching API docs, SDK READMEs, MCP spec)

## Notes

Creates full project scaffolds with package.json/pyproject.toml, installs dependencies, runs builds, and tests with MCP Inspector. The built servers themselves will interact with external APIs. Four-phase process: research, implementation, review/test, evaluation creation.
