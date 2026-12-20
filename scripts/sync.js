// Copies documents from a source repository into this one, as described by the
// source repository's docs-manifest.yaml. See README.md for the format.

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const yaml = require('js-yaml');
const picomatch = require('picomatch');

const OWNERSHIP_FILE = 'ownership.json';
// A manifest must not be able to replace site code or workflows.
const CONTENT_ROOTS = ['oss/', 'cloud/', 'i18n/', 'static/'];
const GLOB_CHARS = /[*?[\]{}()!]/;

const isGlob = (pattern) => GLOB_CHARS.test(pattern);

function literalPrefix(pattern) {
  const wildcard = pattern.search(GLOB_CHARS);
  return wildcard < 0 ? pattern : pattern.slice(0, pattern.lastIndexOf('/', wildcard) + 1);
}

// An exact path beats any glob, then the longest literal prefix, then the longest pattern.
function compareSpecificity(a, b) {
  return (
    isGlob(a) - isGlob(b) ||
    literalPrefix(b).length - literalPrefix(a).length ||
    b.length - a.length
  );
}

function resolveDestination(file, pattern, destination) {
  let target = destination.replace(/^\/+/, '');
  if (target.endsWith('/')) {
    target += isGlob(pattern) ? file.slice(literalPrefix(pattern).length) : path.posix.basename(file);
  } else if (isGlob(pattern)) {
    throw new Error(`"${pattern}": the destination of a glob must end with "/", got "${destination}"`);
  } else if (!path.posix.extname(target)) {
    target += path.posix.extname(file);
  }
  if (path.posix.normalize(target) !== target || !CONTENT_ROOTS.some((root) => target.startsWith(root))) {
    throw new Error(`"${pattern}": destination "${destination}" is outside ${CONTENT_ROOTS.join(', ')}`);
  }
  return target;
}

// Returns a Map of destination -> source file.
function plan(manifest, files) {
  const entries = Object.entries(manifest.map || {})
    .map(([pattern, destinations]) => ({
      pattern,
      destinations: [].concat(destinations),
      matches: picomatch(pattern, { dot: true }),
      used: false,
    }))
    .sort((a, b) => compareSpecificity(a.pattern, b.pattern));
  const excluded = picomatch(manifest.exclude || [], { dot: true });

  const result = new Map();
  for (const file of files) {
    const matching = entries.filter((entry) => entry.matches(file));
    matching.forEach((entry) => { entry.used = true; });
    if (matching.length === 0 || excluded(file)) continue;
    const { pattern, destinations } = matching[0];
    for (const destination of destinations) {
      const target = resolveDestination(file, pattern, destination);
      if (result.has(target)) {
        throw new Error(`"${target}" is the destination of both "${result.get(target)}" and "${file}"`);
      }
      result.set(target, file);
    }
  }

  const unused = entries.filter((entry) => !entry.used).map((entry) => entry.pattern);
  if (unused.length > 0) throw new Error(`Patterns match no file: ${unused.join(', ')}`);
  return result;
}

function listFiles(sourceDir) {
  return execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: sourceDir,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
    .split('\0')
    // Skips files deleted from the working tree, and symlinks.
    .filter((file) => file && fs.lstatSync(path.join(sourceDir, file), { throwIfNoEntry: false })?.isFile());
}

function removeWithEmptyParents(docsDir, file) {
  fs.rmSync(path.join(docsDir, file), { force: true });
  for (let dir = path.dirname(file); dir !== '.'; dir = path.dirname(dir)) {
    const absolute = path.join(docsDir, dir);
    if (fs.existsSync(absolute)) {
      if (fs.readdirSync(absolute).length > 0) return;
      fs.rmdirSync(absolute);
    }
  }
}

function sync({ sourceDir, docsDir, manifestPath }) {
  const manifest = yaml.load(fs.readFileSync(manifestPath, 'utf8')) || {};
  const { owner } = manifest;
  if (typeof owner !== 'string' || !owner) throw new Error('The manifest has no "owner"');

  const planned = plan(manifest, listFiles(sourceDir));
  const ownershipPath = path.join(docsDir, OWNERSHIP_FILE);
  const ownership = JSON.parse(fs.readFileSync(ownershipPath, 'utf8'));

  // Everything is checked before the first write, so a failed run changes nothing.
  const conflicts = [...planned.keys()].flatMap((target) => {
    const current = Object.hasOwn(ownership, target) ? ownership[target] : undefined;
    if (current === owner) return [];
    if (current) return [`${target} (owned by "${current}")`];
    return fs.existsSync(path.join(docsDir, target)) ? [`${target} (belongs to the docs repository)`] : [];
  });
  if (conflicts.length > 0) {
    throw new Error(`"${owner}" cannot overwrite files it does not own:\n  ${conflicts.join('\n  ')}`);
  }

  const stale = Object.keys(ownership).filter((file) => ownership[file] === owner && !planned.has(file));
  for (const file of stale) {
    removeWithEmptyParents(docsDir, file);
    delete ownership[file];
  }
  for (const [target, file] of planned) {
    fs.mkdirSync(path.dirname(path.join(docsDir, target)), { recursive: true });
    fs.copyFileSync(path.join(sourceDir, file), path.join(docsDir, target));
    ownership[target] = owner;
  }

  const sorted = Object.fromEntries(Object.entries(ownership).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(ownershipPath, `${JSON.stringify(sorted, null, 2)}\n`);
  return { owner, copied: planned.size, removed: stale.length };
}

if (require.main === module) {
  const { values } = parseArgs({
    options: {
      source: { type: 'string' },
      manifest: { type: 'string', default: 'docs-manifest.yaml' },
    },
  });
  if (!values.source) {
    console.error('Usage: npm run sync -- --source <repository> [--manifest <path in it>]');
    process.exit(2);
  }
  try {
    const { owner, copied, removed } = sync({
      sourceDir: values.source,
      docsDir: path.join(__dirname, '..'),
      manifestPath: path.resolve(values.source, values.manifest),
    });
    console.log(`${owner}: ${copied} files copied, ${removed} removed`);
  } catch (error) {
    console.error(`Sync failed: ${error.message}`);
    process.exit(1);
  }
}

module.exports = { plan, sync };
