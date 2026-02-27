---
name: PPTX
slug: pptx
source: https://github.com/anthropics/skills/tree/main/skills/pptx
author: Anthropic
submittedBy: safeskills
submittedAt: 2026-02-27
category: Document Creation
---

## Description

Full PowerPoint lifecycle management — reading, editing, and creating .pptx files. Uses markitdown for text extraction, XML unpack/edit/repack workflow for editing, and pptxgenjs (Node.js) for creation from scratch. Includes extensive design guidance and mandatory QA workflow.

## Permissions Required

- File System (Read/Write)
- Code Execution (Node.js — pptxgenjs, Python — markitdown, LibreOffice for PDF conversion)

## Notes

Heavy skill with multiple execution paths. QA workflow requires converting slides to images via LibreOffice and pdftoppm, then visual inspection via subagents. Design guidance emphasizes avoiding "AI slop" aesthetics. Requires LibreOffice, Poppler, and both Node.js and Python runtimes.
