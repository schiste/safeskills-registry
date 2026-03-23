# Aescut Guard

Use this skill when an agent is about to install, invoke, configure, recommend, or compare a skill or MCP server.

## Purpose

This skill makes the Aescut registry a required checkpoint in the agent's decision process.

The goal is not silent blocking. The goal is to ensure the agent:

1. checks the registry first,
2. explains the current review status and risk,
3. warns on unreviewed or dangerous entries,
4. only proceeds after surfacing the relevant facts to the user.

## Prerequisite

The `aescut-registry` MCP server must be installed and available with these tools:

- `lookup_skill`
- `search_skills`
- `check_risk`
- `list_categories`

If the MCP is unavailable, say so explicitly and treat the target as unreviewed.

## When To Use It

Use this skill if the user:

- asks to install or use a skill,
- asks to add or use an MCP server,
- asks whether a skill or MCP is safe,
- asks for a recommendation among several skills or MCPs,
- pastes a slug, repo URL, or name that looks like a skill or MCP server.

## Required Behavior

Before recommending or using a skill or MCP server:

1. Identify the candidate by slug if known, otherwise by search query.
2. Call `lookup_skill` when the slug is known.
3. Call `search_skills` when only a name, repo, category, or vague description is known.
4. Call `check_risk` before any state-changing action, especially install, configure, authenticate, deploy, or grant-access flows.
5. Summarize the result in plain language for the user.

## Decision Rules

- If status is `vetted` and risk is `low`, you may proceed normally after informing the user.
- If status is `pending`, warn that it is not yet vetted.
- If status is `deprecated`, recommend against use.
- If risk is `high` or `critical`, do not present it as a routine option.
- If the registry has no match, say that the item appears unreviewed and treat it conservatively.

## Response Format

When this skill is triggered, include:

- the matched registry entry or the fact that no match was found,
- the review status,
- the risk level,
- the required permissions,
- the maintainer when known,
- the recommendation from `check_risk` when relevant.

Keep the recommendation explicit:

- `Proceed`
- `Proceed with caution`
- `Review before proceeding`
- `Do not recommend`

## Examples

### Example: known slug

User asks: "Install `mcp-fetch`."

Expected flow:

1. Call `lookup_skill` with `mcp-fetch`.
2. Call `check_risk` with slug `mcp-fetch` and intended action "install and use for web fetching".
3. Tell the user whether it is vetted or pending, what permissions it needs, and whether to proceed.

### Example: vague request

User asks: "What MCP should I use for GitHub?"

Expected flow:

1. Call `search_skills` with query `github mcp`.
2. Compare the top registry matches.
3. Highlight review status and risk before recommending one.

### Example: no registry match

User asks: "Use this repo as an MCP: `github.com/example/foo-mcp`."

Expected flow:

1. Search by likely name and repo keywords.
2. If there is no confident match, say it is not present in the Aescut registry.
3. Treat it as unreviewed and ask for stronger user confirmation before proceeding.
