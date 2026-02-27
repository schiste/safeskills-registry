---
name: Web App Testing
slug: webapp-testing
source: https://github.com/anthropics/skills/tree/main/skills/webapp-testing
author: Anthropic
submittedBy: safeskills
submittedAt: 2026-02-27
category: Developer Tools
---

## Description

Python-based toolkit for testing local web applications using Playwright browser automation. Manages server lifecycles via `scripts/with_server.py`, supports multiple concurrent servers, and follows a reconnaissance-then-action pattern (navigate, stabilize, inspect, act).

## Permissions Required

- File System (Read/Write)
- Code Execution (Python — Playwright)
- Network (localhost server management)
- Browser Automation (Playwright — headless browser control)

## Notes

Starts and manages local development servers, then automates browser interactions. Uses `page.wait_for_load_state('networkidle')` before inspecting DOM. The `with_server.py` helper abstracts server lifecycle. Operates on localhost only — no external network access.
