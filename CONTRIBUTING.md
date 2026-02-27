# Contributing to Safe Skills Registry

Thanks for helping build a safer AI skills ecosystem! Here's how to submit a skill for review.

## Submitting a Skill for Review

1. Fork this repository
2. Create a new `.md` file in the `not-reviewed/` directory
3. Use the template below
4. Open a Pull Request

### Review Request Template

```markdown
---
name: Skill Name
slug: skill-name
source: https://github.com/org/repo/tree/main/skills/skill-name
author: Author or Organization
submittedBy: your-github-username
submittedAt: YYYY-MM-DD
category: One of: Design & Creative, Document Creation, Communication & Writing, Developer Tools, Security, Data & Analytics
---

## Description

A brief description of what the skill does and when it triggers.

## Permissions Required

List the permissions/capabilities this skill needs when active:

- File System (Read/Write)
- Code Execution
- Network
- etc.

## Notes

Any additional context about the skill that reviewers should know.
```

### Naming Convention

Use the skill's slug as the filename: `not-reviewed/skill-name.md`

## What Happens Next

1. A maintainer will triage your submission
2. The skill will be assessed against our security criteria in the Safe Skills CMS
3. Once reviewed, the card moves to `reviewed/` with assessment scores
4. The review results are published on [safe-skills.com](https://safe-skills.com)

## Guidelines

- One skill per file
- Link to the **original source** — don't copy skill content into this repo
- Be honest about the permissions the skill requires
- If you're the skill author, that's great! Self-submissions are welcome
