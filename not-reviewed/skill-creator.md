---
name: Skill Creator
slug: skill-creator
source: https://github.com/anthropics/skills/tree/main/skills/skill-creator
author: Anthropic
submittedBy: safeskills
submittedAt: 2026-02-27
category: Developer Tools
---

## Description

Creates new skills, modifies existing skills, and measures skill performance through structured evaluation. Workflow: draft skill, write test prompts, spawn parallel subagent runs (with-skill vs baseline), grade results, iterate, and optimize trigger descriptions.

## Permissions Required

- File System (Read/Write)
- Code Execution (Python — eval scripts, aggregation, viewer generation)
- Subagent Spawning (parallel test runs, grading, comparison)
- Browser (opening eval viewer HTML)

## Notes

Complex meta-skill that orchestrates multiple subagents in parallel for A/B testing. Runs Python scripts for benchmarking and generates HTML review UIs. The description optimization loop uses a train/test split approach. High autonomy — spawns many parallel processes.
