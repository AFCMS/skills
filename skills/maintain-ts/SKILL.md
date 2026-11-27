---
name: maintain-ts
description: Maintain dependencies in TypeScript projects that use pnpm. Use for routine upgrades, local CI checks, and pull requests for deferred dependency migrations.
license: MIT
user-invocable: true
disable-model-invocation: true
compatibility: Requires pnpm, Git, and GitHub access for publishing.
---

# Maintain TypeScript dependencies

## Discover updates

1. Use the target repository's published `master`, falling back to its default branch. Start from the published tip in a clean checkout or worktree. Use the project's Node and pnpm versions and identify its main GitHub Actions CI workflow.
2. For a standalone project, run `pnpm outdated --format json` from the project root. For a workspace, run `pnpm --recursive outdated --format json` once from the workspace root to cover it and all members. Exit status `1` with a valid findings report is expected. Check the diagnostics for registry or configuration errors. [pnpm outdated](https://pnpm.io/cli/outdated)
3. Compare npm package candidates against the resolved versions. Preserve the repository's dependency policies, version specifier conventions, and workspace catalogs. If a major upgrade must be deferred, look for a newer minor or patch in the current major. Reuse registry lookups across workspace packages.

### Match Node types

For existing `@types/node` declarations, use the applicable `engines.node` range. When it is absent, take `version` from the `node` entry in `devEngines.runtime`, which can be an object or an array. Use the shared root declaration for workspace packages that share its runtime. Choose the lowest supported Node major when a range spans majors. Keep the current types major when the declaration gives no usable major. [pnpm manifest fields](https://pnpm.io/package_json#devenginesruntime)

Run `pnpm view @types/node versions --json` once as needed to fetch published versions. Select the newest stable version by semver in the target major, including when correcting a mismatch with the installed major. Constrain the specifier to that major so it holds on a fresh install. Report any target major with no published match.

## Apply and verify

1. Review migration notes for major releases and apply candidate versions to the manifests and catalogs in batches. For each batch you validate, remove the applicable `pnpm-lock.yaml` files and generated `node_modules` directories for the project root and workspace members in the maintenance checkout. Run `pnpm install --no-frozen-lockfile` from the project root with its usual install options. Reuse the pnpm store. Check that the regenerated lockfile resolves the intended majors.
2. Run the main GitHub Actions workflow's code checks locally with its toolchain in one representative configuration. If there is no main CI workflow, run the project's documented checks. A local, single-platform Docker build is optional when a Dockerfile is present. Leave deployments to the repository's existing automation, which may run after ordinary Git pushes and PR creation.
3. If an install or check fails, reproduce it on the unchanged base with the original lockfile and isolate any update responsible. An upgrade or inseparable group is easy when its compatibility fixes change fewer than 10 lines of hand-written source, tests, or behavior configuration. Count additions, removals, and replacements. Exclude dependency version edits and generated files. Include qualifying major upgrades and fixes in the easy batch, then verify the final batch together.

## Push easy updates

Require a passing result for every applicable check on the final easy batch, even when the unchanged base fails the same check. If the batch has changes, commit it as `chore: update dependencies` and push it directly to the selected base branch with a normal fast-forward push. If branch protection rejects the push, keep the commit local and base the deferred work on the published branch.

Stage maintenance files by path and inspect the staged diff before every commit. Include `Co-Authored-By: codex <codex@openai.com>` as a trailer on every commit made by Codex.

## Open the deferred PR

If non-trivial updates remain, branch from the published base after the easy push has been resolved. Attempt the remaining upgrades and migration fixes there, regenerate the lockfile, and run the same checks. Push the branch and open one PR against the base. Describe the version changes, migration work, and check results. Use a draft for unfinished migrations or checks that failed or could not be run. If publication is blocked, keep the local work and report the blocker.

After opening the PR, add or update its entry in `AGENTS_TODO.md` at the root of the user's repository checkout. Include the PR link and a bullet list of migration pain points with affected packages, what needs to change, and next steps. Preserve existing notes and keep this file local and out of all commits.
