# Aescut Guard

Use this policy when an AI agent is about to install, invoke, configure, recommend, or compare a skill or MCP server.

## Purpose

This policy makes the Aescut registry a required checkpoint in the agent's decision process.

Before recommending or using a skill or MCP server, the agent should:

1. check the registry first,
2. explain the current review status and risk,
3. warn on unreviewed or dangerous entries,
4. only proceed after surfacing the relevant facts to the user.

## Prerequisite

The `aescut-registry` MCP server should be installed and expose:

- `lookup_skill`
- `search_skills`
- `check_risk`
- `list_categories`

If the MCP is unavailable, say so explicitly and treat the target as unreviewed.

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

Include:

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
