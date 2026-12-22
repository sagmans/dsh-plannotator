# Changelog

All notable changes to this project are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.4.1] - 2026-12-22

### Compatibility

- Verified against DeepSeek Harness `0.3.0-rc.4`, the release the registry
  serves as `latest`, while keeping earlier verified lines including
  `0.2.2-rc.5` and `0.3.0-rc.2`. Moved harness `devDependencies` to `0.3.0-rc.4`
  with `cordis` `4.2.1` and `schemastery` `3.20.1`.

### Security

- The tag release workflow and `mise.toml` move to Node `24.24.0` for the
  December 2026 LTS security release; the runtime note in `AGENTS.md` updates
  to match.
- Development installs temporarily exempt the exact versions of DeepSeek Harness
  `0.3.0-rc.4` and its locked dependencies (15 packages) from the seven-day
  release-age window, with the owner's approval. Remove the waiver on or after
  `2026-12-24 11:57 UTC`, when the youngest entry
  (`@deepseek-ai/dsh-error@0.3.0-rc.4`) clears the window.

## [0.4.0] - 2026-12-16

### Compatibility

- Verified against DeepSeek Harness `0.3.0-rc.2`, the release the registry
  serves as `latest`. Added the `>=0.3.0-0 <0.4.0-0` range alternative to
  `dsh.compatibility.dsh` and the harness peers, widened the `cordis` and
  `schemastery` peers to `>=4.0.2 <4.3.0-0` and `>=3.18.2 <3.21.0-0`, and moved
  harness `devDependencies` to `0.3.0-rc.2` with `cordis` `4.2.0` and
  `schemastery` `3.20.0`. Earlier verified lines stay admitted.

### Security

- The tag release workflow moves to Node `24.22.3` and `uv` `0.13.8`, matching
  `mise.toml`.
- Development installs temporarily exempt the exact versions of DeepSeek Harness
  `0.3.0-rc.2` and its locked dependencies (18 packages) from the seven-day
  release-age window, with the owner's approval. Remove the waiver on or after
  `2026-12-21 08:33 UTC`, when the youngest entry
  (`@deepseek-ai/dsh-session-data@0.3.0-rc.2`) clears the window.
- Retired the temporary release-age waiver for `0.2.2-rc.5` and its
  dependencies after every exempt version cleared the seven-day window.

## [0.3.1] - 2026-11-21

### Fixed

- The tag release workflow installs its pinned managed Python before the
  release checks run. The repository forbids implicit interpreter downloads, so
  a fresh runner had none, and the `0.3.0` run stopped before publishing.

## [0.3.0] - 2026-11-20

Not published: the release workflow could not find its managed Python.
Its changes ship in 0.3.1; the signed tag remains unchanged.

### Fixed

- Release-helper checks require uv-managed Python, including when the shell
  environment does not provide the usual Python path.

### Compatibility

- Support Node.js 22, 24 and 26: `engines.node` is now `>=22.19.0`, and
  typecheck plus tests pass on Node 22.19.0, 24.21.0 and 26.11.1. Development
  types move to `@types/node` 26.6.4.
- The supported harness line keeps its span, from `0.1.5-rc.1` up to `0.3.0`,
  but is now spelled as one alternative per line, each bounded at `-0`. npm
  refused the `0.1.7` and `0.2.0` prerelease hosts under the single
  `>=0.1.5-rc.1 <0.3.0` span and nested a second framework copy. The harness
  gate also read that bare `<0.3.0` as admitting `0.3.0` release candidates. The
  matrix guard now rejects a range either reader would misread.
- Verified against DeepSeek Harness `0.2.1-rc.2` and `0.2.1-rc.3`. The harness
  `devDependencies` compile against `0.2.1-rc.3`, which ships the same cordis
  `4.0.5` and schemastery `3.18.5` as `0.2.1-rc.2`. The supported range already
  admits `0.2.1-rc.3`, so it and the peers do not change. The published package
  is unchanged.
- Verified against DeepSeek Harness `0.2.1-rc.5`, the release the registry
  serves as `latest`. The harness `devDependencies` compile against it, with the
  same cordis `4.0.5` and schemastery `3.18.5`. The supported range already
  admits it, so it and the peers do not change. Its packages are exempt from the
  one-week release-age window until 2026-11-05 13:48 UTC. The published package
  is unchanged.
- Verified against DeepSeek Harness `0.2.2-rc.1`, the release the registry
  serves as `latest`. Its packages and the framework releases it pins are
  inside the one-week window, so each exact version is exempt until
  2026-11-11 09:02 UTC. The harness `devDependencies` compile against it with
  cordis `4.1.0` and schemastery `3.19.0`, so their peers now admit those
  minors. The release is a prerelease of a tuple the range had no alternative
  for, so the `0.2.1` line is bounded at `0.2.2-0` and the `0.2.2` line gets
  its own alternative. The version stays `0.2.0`; the next release publishes
  the wider peers.
- Verified against DeepSeek Harness `0.2.2-rc.5`, the release the registry
  serves as `latest`. The harness `devDependencies` compile against it with the
  same cordis `4.1.0` and schemastery `3.19.0`. The supported range already
  admits it, so it and the peers do not change. The published package is
  unchanged.
- The matrix spec reads the shipped range and verified releases from
  `package.json` alone, so a harness bump no longer edits a second copy of them.
- The cordis and schemastery peers stop below their next minor:
  `>=4.0.2 <4.2.0-0` and `>=3.18.2 <3.20.0-0`. The caret ranges also admitted
  `4.2` and `3.20`, which no verified harness ships.

### Changed

- Pin repository tooling in `mise.toml`, `packageManager`, and
  `pyproject.toml`/`uv.lock`, enforce fail-closed Python (`ruff` format/lint,
  `mypy`) and shell (`shellcheck`, `shfmt`) checks across `pre-commit` and
  `pnpm run check`, verify tool floors before `pre-push` dependency install,
  and force online `pnpm audit` at `pre-push`. The published package is
  unchanged.
- The pre-push hook now stops a step that hangs. Network reads, installs, test
  suites, builds and daemon calls each run under a limit. At the limit, the push
  fails and names the step and the elapsed time. The limits are constants at the
  top of each check.
- The harness matrix guard gives up on the registry read after 10 seconds and
  reports the cause, so a stalled network cannot hang a push. The published
  package is unchanged.
- Checks no longer run as GitHub workflows. The daily hosted harness-matrix job
  is removed; the `pre-push` hook now reads the harness registry on every push
  and warns, without blocking, when its `latest` is not a verified release. The
  release workflow still publishes tags. The published package is unchanged.
- Development checks lint and format the code with Biome `2.6.3`: the pre-commit
  hook checks the staged files, and `pnpm run check` checks the whole tree on
  every push. The code was reformatted once to the existing style. The published
  modules behave the same.
- Every release now waits out the one-week release-age window. The temporary
  exemptions for the 0.2.1-rc.2 harness set and its framework releases are
  removed, because each entry has aged past the window. The published package is
  unchanged.
- Agent guidance now requires signed version tags, matching GitHub releases,
  publication approval, and npm readback so published versions keep a complete
  source and release record without accidental republication.
- An admin's signed `v*` tag push now publishes automatically. The `npm-release`
  environment no longer waits for a maintainer approval, because the admin-only
  tag ruleset already makes the tag push the release decision.
- Development tooling moves to `@types/node` 26.6.5 and `tsx` 4.23.15. The
  published package is unchanged.
- Development builds use TypeScript 7.0.2. The published modules behave the
  same; the compiler now writes rewritten relative import paths and string
  literal types in declarations with single quotes.
- `AGENTS.md` states the trunk-based delivery flow: changes land by a signed
  push to `main`, not through a pull request.
- `README.md` states the trunk-based delivery flow: changes land by a signed
  push to `main`, not through a pull request.
- `RELEASE.md` states the trunk-based delivery flow: a harness matrix bump lands
  on `main`, and the release tag goes on the candidate commit.

### Security

- Exempted the exact `0.2.2-rc.5` harness packages from the one-week
  release-age window, with the owner's approval. The youngest entry leaves the
  window on 2026-11-25 12:54 UTC; remove the exemption then.
- Retired the temporary release-age waiver for `0.2.2-rc.1` and its
  dependencies after every exempt version cleared the seven-day window.

- The release workflow no longer uses a dependency cache in either job. A tag
  build publishes to npm, so a cache that another run wrote could have poisoned
  the published artefact. The published package is unchanged.
- Development installs resolve `zod` `4.6.7` through a scoped
  `pnpm-workspace.yaml` override, clearing GHSA-mrhx-c7xc-m3w5 (oversized
  constrained collections exhaust memory during validation). The harness pins
  `zod` `4.4.3` exactly, so the override moves it up a minor within the same
  major. The published package is unchanged.
- The daily harness-matrix job runs on Node.js `24.22.1` (was `24.20.0`), and
  both release jobs pin `24.22.1` instead of the runner's floating `24`.
  `24.22.1` is the 24.x security release that fixes CVE-2026-111497 (Brotli
  decoder out-of-bounds write) and CVE-2026-105483 and CVE-2026-106069 (TLS
  hostname check bypass). An exact pin means the release can no longer verify or
  publish on an unpatched cached runtime. Checks and tests pass on `24.22.1`.
  The published package is unchanged.

## [0.2.0] - 2026-09-30

### Added

- `AGENTS.md` records this repository's operating map: the supported harness
  line, the releases verified against it, the command surface, the module
  layout, and the release and security boundaries. Every agent working here had
  been rediscovering those from the sources on each task, so the guidance now
  sits beside the code it describes and stays checkable against it.

### Changed

- The plugin now serves the whole `>=0.1.5-rc.1 <0.3.0` harness range. The
  former `<0.2.0` ceiling excluded the 0.2.0 line, and the harness disables a
  row whose range does not admit its own version, so a profile on `0.2.0-rc.2`
  would have dropped this bundle's commands without a browser ever opening.
- `0.2.0-rc.2` joins `0.1.5-rc.2`, `0.1.5-rc.3`, and `0.1.7-rc.2` in
  `dsh.compatibility.dshReleases`: every pinned harness package resolves at that
  version, the gates pass against it, and a session driven from the packed
  tarball on the `0.2.0-rc.2` launcher mounts this row with no disable notice.
  The clone's terminal surface did not start — the sibling bundles that supply
  it still name `<0.1.6` peers — so no model reply was observed on this line
  yet. `node tools/harness-matrix.mjs` guards the list against the declared
  range, the peers, and the release the sources compile against, and CI runs it
  on every change.

### Fixed

- The release helper now acts on a supported npm 12 and answers npm's browser
  approval. npm 12 answers a version-qualified view with a one-element list
  where npm 11 answers with the object itself, and the metadata check demanded
  an object, so the helper refused a supported npm and the failure read as
  corrupt registry data rather than a shape difference. The wrapper opened a
  terminal for npm's browser prompt but never wrote to it, so npm printed its
  authentication URL and then waited for a keypress that never came: the read
  stalled until the window closed and the operator was never given the chance to
  approve.

## [0.1.0] - 2026-09-22

### Added

- `/plannotator-plan [file.md]` — review the newest plan of the session, or a
  markdown file, in the browser.
- `/plannotator-review [options] [PR_URL]` — review the working tree, a branch
  range, or a pull request.
- `/plannotator-annotate <file|folder|URL>` — annotate a document, a folder, or
  a web page.
- `/plannotator-last` — annotate the newest assistant message.
- A reviewer's feedback reaches the model as a steering message, so the agent
  can act on it in the same turn.

[Unreleased]: https://github.com/sagmans/dsh-plannotator/compare/v0.4.1...HEAD
[0.4.1]: https://github.com/sagmans/dsh-plannotator/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/sagmans/dsh-plannotator/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/sagmans/dsh-plannotator/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/sagmans/dsh-plannotator/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/sagmans/dsh-plannotator/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/sagmans/dsh-plannotator/releases/tag/v0.1.0
