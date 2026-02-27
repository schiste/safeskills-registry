---
name: XLSX
slug: xlsx
source: https://github.com/anthropics/skills/tree/main/skills/xlsx
author: Anthropic
submittedBy: safeskills
submittedAt: 2026-02-27
category: Document Creation
---

## Description

Excel file creation, editing, and analysis. Uses pandas for data analysis and openpyxl for formulas/formatting. Includes financial modeling standards (color coding, number formatting), formula construction rules, and a mandatory recalculation step via LibreOffice.

## Permissions Required

- File System (Read/Write)
- Code Execution (Python — pandas, openpyxl, LibreOffice for recalculation)

## Notes

Enforces industry-standard financial modeling conventions (blue text for inputs, black for formulas, yellow backgrounds for key assumptions). Mandatory formula verification via `scripts/recalc.py` which uses LibreOffice. Emphasizes Excel formulas over hardcoded Python calculations.
