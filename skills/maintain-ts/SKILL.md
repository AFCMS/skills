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

1. Record the original clone's path, target remote, and base branch. Use the published `master`, falling back to the repository's default branch. Prepare changes in scratch checkouts or worktrees from the published tip. Use the project's Node and pnpm versions and identify its main GitHub Actions CI workflow.
2. Run `pnpm outdated --format json` once from the project root, adding `--recursive` at a workspace root to include all members. Capture the JSON in a temporary file and show only the packages and versions you need. Exit status `1` with a valid findings report is expected. Check diagnostics for registry or configuration errors. [pnpm outdated](https://pnpm.io/cli/outdated)
3. Compare npm package candidates with resolved versions. Preserve the repository's dependency policies, version specifier conventions, and workspace catalogs. If a major must be deferred, check for a newer minor or patch in the current major. Reuse metadata across workspace packages.

### Match Node types

For existing `@types/node` declarations, use the applicable `engines.node` range. When it is absent, take `version` from the `node` entry in `devEngines.runtime`, which can be an object or an array. Use the shared root declaration for workspace packages that share its runtime. Choose the lowest supported Node major when a range spans majors. Keep the current types major when the declaration gives no usable major. [pnpm manifest fields](https://pnpm.io/package_json#devenginesruntime)

Reuse a stable candidate in the target major from `outdated` when available. Otherwise look up each target major once. With `node_major` set to the chosen major, this `jq` example prints one version even when the CLI returns an array.

```bash
set -o pipefail
pnpm view "@types/node@$node_major" version --json |
  jq -er --arg major "$node_major" '[. | arrays[], strings
    | select(test("^[0-9]+\\.[0-9]+\\.[0-9]+$") and split(".")[0] == $major)]
    | max_by(split(".") | map(tonumber)) // error("no stable release in the requested major")'
```

Constrain the specifier to that major so a fresh install stays within it. Correct an existing mismatch in either direction when the change serves Node alignment and leaves peer validation passing.

## Resolve and check peers

Keep both batches in scratch until every proposed lockfile passes peer validation. An unresolved missing or incompatible peer in either batch ends the whole run, including an otherwise passing batch. Report the packages and ranges before any commit, push, or PR. The gate covers draft PRs too.

1. Use `pnpm peers check --lockfile-only` on the baseline lockfile when present and on each regenerated lockfile. In a workspace, use `pnpm -r peers check --lockfile-only`. Verify that the intended lockfile exists before interpreting the result. This reads the selected resolution without installing packages. [pnpm peers](https://pnpm.io/cli/peers)
2. Review the relevant migrations and apply dependency changes in batches. In scratch, remove the applicable lockfiles and any generated `node_modules` for the project and its members. Regenerate with `pnpm install --lockfile-only --no-frozen-lockfile --ignore-scripts` and check that the lockfile resolves the intended versions. Reuse the pnpm store.
3. If a conflict appears, look up the reported packages' requirements with `pnpm view '<name>@<version>' peerDependencies --json` and try compatible upgrades together. Peer repairs must come from published upgrades, including for conflicts already present on the base. Keep the project's peer rules in effect.

On pnpm versions without `peers check`, add `--strict-peer-dependencies` to the fresh lockfile resolution. For baseline diagnostics only, use `pnpm install --resolution-only --no-frozen-lockfile --no-strict-peer-dependencies --ignore-scripts --reporter=ndjson` in scratch where supported. Read the `pnpm:peer-dependency-issues` events and confirm the baseline resolutions stayed the same before attributing a conflict to the baseline. A frozen install can succeed with incompatible peers.

## Apply and verify

1. Install each peer-clean candidate with `pnpm install --frozen-lockfile` for testing. Run the main GitHub Actions workflow's code checks locally in one representative configuration. If there is no main CI workflow, run the project's documented checks. A local, single-platform Docker build is optional when a Dockerfile is present. Leave deployments to the repository's existing automation, which may run after ordinary Git pushes and PR creation.
2. If a non-peer install or code check fails, reproduce it on the unchanged base with the original lockfile and isolate any update responsible. Split batches only when needed to isolate failures or defer migrations. An upgrade or inseparable group is easy when its compatibility fixes change fewer than 10 lines of hand-written source, tests, or behavior configuration. Count additions, removals, and replacements. Exclude dependency version edits and generated files. Include qualifying major upgrades in the easy batch. Repeat resolution and peer validation when a batch's dependency inputs or base change.

## Push easy updates and sync the original clone

Require every applicable check to pass on the final easy batch and peer validation to pass for both planned batches. If the easy batch has changes, commit it as `chore: update dependencies`. Stage maintenance files by path and inspect the staged diff before every commit. Add `Co-Authored-By: codex <codex@openai.com>` to every Codex commit.

1. Fast-forward the local base in the original clone to the candidate commit before pushing. Use `git worktree list --porcelain` to find where the branch is checked out and `git merge --ff-only --no-autostash <commit>` there. Import the commit from the maintenance checkout first if the object is in a separate clone. If the base is not checked out, use a non-forced fetch of the candidate in the original clone, for example `git -C "$original" fetch --no-tags "$maintenance_checkout" "HEAD:refs/heads/$base"`.
2. Check that the local base SHA equals the candidate SHA. If local commits or working-tree edits blocked the fast-forward, keep the candidate local and report the blocker. Otherwise push the exact candidate directly to the selected remote base with a normal fast-forward push. If branch protection rejects it, keep the commit local.
3. After success, run `git -C "$original" fetch --no-tags "$remote" "refs/heads/$base"` and verify that the local base ref matches `FETCH_HEAD`. If the remote advanced, fast-forward safely again and verify. Preserve the original checkout's current branch and local edits.

## Open the deferred PR

Prepare remaining upgrades and migration fixes on top of the planned base before committing either batch. Use the published base for planning if the easy push is already known to be blocked. If the expected base changes, regenerate the deferred lockfile and rerun peer and code checks on the actual published base before committing it. Once peer validation passes, push the branch and open one PR against the base. Describe the version changes, migration work, and check results. Use a draft for unfinished migrations or non-peer checks that failed or could not be run. If publication is blocked, keep the local work and report the blocker.

After opening the PR, add or update its entry in `AGENTS_TODO.md` at the root of the user's repository checkout. Include the PR link and a bullet list of migration pain points with affected packages, what needs to change, and next steps. Preserve existing notes and keep this file local and out of all commits.
