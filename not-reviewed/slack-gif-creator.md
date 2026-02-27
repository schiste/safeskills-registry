---
name: Slack GIF Creator
slug: slack-gif-creator
source: https://github.com/anthropics/skills/tree/main/skills/slack-gif-creator
author: Anthropic
submittedBy: safeskills
submittedAt: 2026-02-27
category: Design & Creative
---

## Description

Creates Slack-optimized animated GIFs with utilities for frame assembly, platform validation, and smooth motion effects. Supports emoji GIFs (128x128) and message GIFs (480x480) with configurable FPS, color palettes, and easing functions.

## Permissions Required

- File System (Write)
- Code Execution (Python — PIL/Pillow)

## Notes

Uses PIL primitives (circles, polygons, lines, rectangles) for custom frame-by-frame animation. Includes GIFBuilder utility, validators for Slack constraints, and easing functions (bounce, elastic). Optimization strategies for file size reduction. No network access required.
