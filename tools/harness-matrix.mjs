#!/usr/bin/env node
/**
 * Harness matrix guard.
 *
 * The plugin runs inside a harness it does not ship: its peers accept the whole
 * compatible line, and its sources compile against one verified release of it.
 * A tree where the declared range, the verified list, and that release disagree
 * is how a profile ends up resolving this bundle's own copy of a harness module
 * beside the host's.
 *
 * The range is read twice, because two readers apply it. The harness gates
 * rows with `semver.satisfies(runtimeVersion, range, { includePrerelease: true })`,
 * which admits prereleases anywhere inside the range, so every upper bound ends
 * at `-0` to keep the next line's release candidates out. npm's own resolver
 * admits a prerelease only through a comparator naming its own `X.Y.Z` tuple,
 * so one span across lines resolves a second, older framework copy onto a
 * prerelease host's tree; each line therefore gets a `>=lower <upper-0`
 * alternative of its own, joined by `||`. A verified release has to pass both
 * readers, and a row that must pin names a release from the verified list.
 *
 * The default mode checks the matrix offline. --check-registry also reads the
 * release the registry serves as latest, so a harness that moves past the
 * verified list fails on schedule rather than at a user's install.
 *
 * Usage: node tools/harness-matrix.mjs [--manifest <path>] [--check-registry]
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

/** X.Y.Z with optional dot-separated prerelease identifiers, as semver spells them. */
const VERSION_PATTERN = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/u

/** The one spelling a compatible-range alternative takes: an inclusive lower and an exclusive upper bound. */
const RANGE_ALTERNATIVE_PATTERN = /^>=(\S+) <(\S+)$/u

/** The separator semver reads between the alternatives of one range. */
const ALTERNATIVE_SEPARATOR = '||'

/**
 * The prerelease an upper bound carries so it also refuses the bound's own
 * prereleases: `<0.3.0` admits `0.3.0-rc.1` wherever prereleases are read,
 * `<0.3.0-0` does not, because `0` is the lowest prerelease semver orders.
 */
const LOWEST_PRERELEASE = '0'

/** The registry document whose `latest` dist-tag the harness must have verified. */
const REGISTRY_URL = 'https://registry.npmjs.org/@deepseek-ai%2Fdsh'

/**
 * How long the registry read may take before it fails: the pre-push hook runs
 * this check, so a stalled network must end the read, not hang the push.
 */
const REGISTRY_TIMEOUT_MS = 30_000

/** The workspace file that owns the quarantine this check must agree with. */
const WORKSPACE_FILE = 'pnpm-workspace.yaml'

/** The quarantine setting, in minutes, as pnpm reads it from the workspace file. */
const RELEASE_AGE_PATTERN = /^minimumReleaseAge:\s*(\d+)\s*$/mu

const ISO_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T/u
const MS_PER_MINUTE = 60_000

/**
 * The end of the release-age window for a publish time, or undefined when the
 * quarantine or the time cannot be read: callers fail closed so an unread
 * window never excuses an unverified release.
 */
function releaseAgeEnd(publishedAt) {
  const age = RELEASE_AGE_PATTERN.exec(readFileSync(join(ROOT, WORKSPACE_FILE), 'utf8'))
  if (age === null || Number(age[1]) <= 0) return undefined
  if (typeof publishedAt !== 'string' || !ISO_TIMESTAMP_PATTERN.test(publishedAt)) {
    return undefined
  }
  const published = Date.parse(publishedAt)
  if (Number.isNaN(published)) return undefined
  return published + Number(age[1]) * MS_PER_MINUTE
}

/** Records a problem unless an unverified latest is still inside release-age quarantine. */
function checkUnverifiedLatest(latest, publishedAt, problemList) {
  const ageEnd = releaseAgeEnd(publishedAt)
  if (ageEnd === undefined) {
    problemList.push(`cannot read the release-age window for ${latest}`)
    return
  }
  if (Date.now() < ageEnd) {
    console.log(
      `harness-matrix: registry latest ${latest} is not verified; ` +
        `the bump is due when its release-age window ends at ${new Date(ageEnd).toISOString()}`,
    )
    return
  }
  problemList.push(`the harness publishes ${latest} as latest, which is not a verified release`)
  console.error(
    'harness-matrix: add it to dsh.compatibility.dshReleases, raise the harness devDependencies and any row that names a release, then dogfood; RELEASE.md owns the procedure',
  )
}

/**
 * One version split into its release tuple and prerelease identifiers.
 * @throws Error when the value is not a plain semver version.
 */
function parseVersion(value) {
  const match = VERSION_PATTERN.exec(value ?? '')
  if (match === null) throw new Error(`unsupported version: ${String(value)}`)
  return {
    numbers: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease:
      match[4] === undefined
        ? []
        : match[4].split('.').map((part) => (/^\d+$/u.test(part) ? Number(part) : part)),
  }
}

/** Orders two prerelease identifiers: numeric before alphanumeric, each by its own kind. */
function compareIdentifiers(left, right) {
  if (typeof left === 'number' && typeof right === 'number') return left - right
  if (typeof left === 'number') return -1
  if (typeof right === 'number') return 1
  // Plain branches, not a nested ternary: lizard misreads `a < b ? x : y` as
  // an open block, and the pre-push complexity check then fails this file.
  if (left === right) return 0
  if (left < right) return -1
  return 1
}

/** Orders two parsed versions with semver's rule that a prerelease precedes its release. */
function compareParsed(a, b) {
  for (let index = 0; index < a.numbers.length; index += 1) {
    if (a.numbers[index] !== b.numbers[index]) return a.numbers[index] - b.numbers[index]
  }
  if (a.prerelease.length === 0) return b.prerelease.length === 0 ? 0 : 1
  if (b.prerelease.length === 0) return -1
  for (let index = 0; index < Math.max(a.prerelease.length, b.prerelease.length); index += 1) {
    // A shorter identifier list that matches so far is the earlier prerelease.
    if (a.prerelease[index] === undefined) return -1
    if (b.prerelease[index] === undefined) return 1
    const order = compareIdentifiers(a.prerelease[index], b.prerelease[index])
    if (order !== 0) return order
  }
  return 0
}

/** Whether two parsed versions share one X.Y.Z tuple. */
function sameTuple(a, b) {
  return a.numbers.every((number, index) => number === b.numbers[index])
}

/**
 * The compatible range as bounded alternatives, or undefined when any
 * alternative is not spelled `>=lower <upper` or names an unreadable version.
 */
function parseRange(declared) {
  const alternatives = []
  for (const part of String(declared ?? '').split(ALTERNATIVE_SEPARATOR)) {
    const match = RANGE_ALTERNATIVE_PATTERN.exec(part.trim())
    if (match === null) return undefined
    try {
      alternatives.push({ lower: parseVersion(match[1]), upper: parseVersion(match[2]) })
    } catch {
      return undefined
    }
  }
  return alternatives
}

/**
 * Whether the range admits one version, the way node-semver's `satisfies`
 * answers it: with `includePrerelease`, as the harness gate reads it, any
 * version inside an alternative; without it, as npm's peer resolution reads it,
 * a prerelease only when a bound of that alternative names its own tuple.
 */
function satisfiesRange(alternatives, version, includePrerelease) {
  const parsed = parseVersion(version)
  return alternatives.some(
    ({ lower, upper }) =>
      compareParsed(parsed, lower) >= 0 &&
      compareParsed(parsed, upper) < 0 &&
      (parsed.prerelease.length === 0 ||
        includePrerelease ||
        [lower, upper].some((bound) => bound.prerelease.length > 0 && sameTuple(bound, parsed))),
  )
}

/** Spells a parsed version back the way the manifest writes it. */
function formatVersion(version) {
  return (
    version.numbers.join('.') +
    (version.prerelease.length === 0 ? '' : `-${version.prerelease.join('.')}`)
  )
}

const argv = process.argv.slice(2)
/** A spec drives fixture manifests through these rules; every run defaults to this checkout. */
const manifestAt = argv.indexOf('--manifest')
const manifestPath =
  manifestAt >= 0 && argv[manifestAt + 1] !== undefined
    ? argv[manifestAt + 1]
    : join(ROOT, 'package.json')

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const compatibility = manifest.dsh?.compatibility?.dsh
const releases = Object.keys(manifest.dsh?.compatibility?.dshReleases ?? {})
const problems = []

const alternatives = parseRange(compatibility)
if (alternatives === undefined) {
  problems.push(
    'dsh.compatibility.dsh must declare ">=lower <upper" alternatives joined by "||", found ' +
      String(compatibility),
  )
} else {
  // A bare upper bound admits the next line's release candidates to the
  // harness gate, which then mounts the plugin on a line no gate has seen.
  for (const { upper } of alternatives) {
    if (upper.prerelease.length !== 1 || upper.prerelease[0] !== Number(LOWEST_PRERELEASE)) {
      problems.push(
        'dsh.compatibility.dsh bounds a line at <' +
          formatVersion(upper) +
          ", which the harness gate reads as admitting that line's prereleases; bound it at <" +
          upper.numbers.join('.') +
          '-' +
          LOWEST_PRERELEASE,
      )
    }
  }
}
if (releases.length === 0) {
  problems.push('dsh.compatibility.dshReleases must name at least one verified release')
}
if (alternatives !== undefined) {
  for (const release of releases) {
    if (!satisfiesRange(alternatives, release, true)) {
      problems.push(
        `verified release ${release} lies outside the compatible range ${compatibility}`,
      )
    } else if (!satisfiesRange(alternatives, release, false)) {
      // npm reads the same range for the peers and would refuse the host's own
      // release, resolving a second framework copy beside it.
      problems.push(
        'verified release ' +
          release +
          ' is a prerelease npm peer resolution refuses under ' +
          compatibility +
          '; give its X.Y.Z tuple an alternative of its own',
      )
    }
  }
}

/** Harness packages are the ones this plugin can only borrow from the profile. */
const isHarnessPackage = (name) => name.startsWith('@deepseek-ai/dsh-')

// A row either accepts the whole compatible line or names one verified release.
// Accepting the range is what lets a profile satisfy the peer from its own
// harness copy; naming a release nests this bundle's copy of it instead.
for (const field of ['dependencies', 'peerDependencies']) {
  for (const [name, declared] of Object.entries(manifest[field] ?? {})) {
    if (!isHarnessPackage(name)) continue
    if (declared !== compatibility && !releases.includes(declared)) {
      problems.push(
        field +
          ' ' +
          name +
          ' declares ' +
          declared +
          ', which is neither the compatible range ' +
          String(compatibility) +
          ' nor a verified release',
      )
    }
  }
}

// An aliased install carries the release of the line no range can reach.
for (const [name, declared] of Object.entries(manifest.dependencies ?? {})) {
  if (!String(declared).startsWith('npm:')) continue
  const aliased = /^npm:(.+)@([^@]+)$/u.exec(String(declared))
  if (aliased === null || !releases.includes(aliased[2])) {
    problems.push(
      'aliased dependency ' +
        name +
        ' declares ' +
        declared +
        ', whose version is not a verified release',
    )
  }
}

const compiled = Object.entries(manifest.devDependencies ?? {}).filter(([name]) =>
  isHarnessPackage(name),
)
if (compiled.length === 0) problems.push('the manifest compiles against no harness package')
const compiledVersions = new Set(compiled.map(([, declared]) => declared))
if (compiledVersions.size !== 1) {
  problems.push(`the harness devDependencies name ${compiledVersions.size} versions, not one`)
}
for (const version of compiledVersions) {
  if (!releases.includes(version)) {
    problems.push(
      'the harness devDependencies compile against ' +
        version +
        ', which is not a verified release',
    )
  }
}

if (argv.includes('--check-registry')) {
  let response
  try {
    response = await fetch(REGISTRY_URL, { signal: AbortSignal.timeout(REGISTRY_TIMEOUT_MS) })
  } catch (error) {
    // A timeout or network failure is a problem to report, not a crash: the
    // hook reads the exit status and the message names the cause.
    problems.push(
      `the registry read of ${REGISTRY_URL} failed after at most ${REGISTRY_TIMEOUT_MS} ms: ${error?.name ?? 'Error'}: ${error?.message ?? error}`,
    )
  }
  if (response === undefined) {
    // The catch above already recorded the failure.
  } else if (!response.ok) {
    problems.push(`the registry read failed with HTTP ${response.status}`)
  } else {
    const metadata = await response.json()
    const latest = metadata['dist-tags']?.latest
    if (typeof latest !== 'string') {
      problems.push('the registry answered no latest dist-tag')
    } else if (!releases.includes(latest)) {
      checkUnverifiedLatest(latest, metadata.time?.[latest], problems)
    } else {
      console.log(`harness-matrix: registry latest ${latest} is verified`)
    }
  }
}

if (problems.length > 0) {
  console.error('harness-matrix: the matrix is inconsistent')
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}
console.log(
  'harness-matrix: ok (' +
    releases.length +
    ' verified, compiled ' +
    [...compiledVersions].join(', ') +
    ')',
)
