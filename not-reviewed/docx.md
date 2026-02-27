---
name: DOCX
slug: docx
source: https://github.com/anthropics/skills/tree/main/skills/docx
author: Anthropic
submittedBy: safeskills
submittedAt: 2026-02-27
category: Document Creation
---

## Description

Manages Word document creation, editing, and analysis for .docx files. Uses the `docx` npm package for creation and an XML unpack/edit/repack workflow (Python) for editing existing documents with tracked changes and comments.

## Permissions Required

- File System (Read/Write)
- Code Execution (Node.js, Python)

## Notes

Two execution paths: JavaScript (`docx` npm package) for creation, Python scripts for XML-level editing. The XML workflow unpacks .docx files, edits raw XML, then repacks — gives fine-grained control but requires careful handling. Uses `pandoc` for text extraction.
