---
name: PDF
slug: pdf
source: https://github.com/anthropics/skills/tree/main/skills/pdf
author: Anthropic
submittedBy: safeskills
submittedAt: 2026-02-27
category: Document Creation
---

## Description

Comprehensive PDF manipulation through Python libraries. Supports reading/extraction (pdfplumber, OCR), file manipulation (merge, split, rotate, watermark), creation (reportlab), security (password protection, encryption), and form filling.

## Permissions Required

- File System (Read/Write)
- Code Execution (Python — pypdf, pdfplumber, reportlab)

## Notes

Relies on three main Python packages: pypdf for basic operations, pdfplumber for content extraction, and reportlab for PDF generation. References supplementary docs (REFERENCE.md, FORMS.md) for advanced features. Warns against Unicode subscript/superscript characters in ReportLab.
