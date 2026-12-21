// Copies documents from a source repository into this one, as described by the
// source repository's docs-manifest.yaml. See README.md for the format.

const { execFileSync, execSync } = require('node:child_process');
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

// Output of the manifest's generate commands, kept for the life of the process: a watching
// sync runs each command once, not on every change.
const generatedOutput = new Map();

// Returns a Map of source file -> the text its generate command appends to it.
function generate(manifest, sourceDir, files) {
  const result = new Map();
  for (const [file, command] of Object.entries(manifest.generate || {})) {
    if (!files.includes(file)) throw new Error(`"${file}" is generated but it is not a published file`);
    const key = `${path.resolve(sourceDir)}\0${command}`;
    if (!generatedOutput.has(key)) {
      generatedOutput.set(key, execSync(command, { cwd: sourceDir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
    }
    result.set(file, generatedOutput.get(key));
  }
  return result;
}

function sync({ sourceDir, docsDir, manifestPath }) {
  const manifest = yaml.load(fs.readFileSync(manifestPath, 'utf8')) || {};
  const { owner } = manifest;
  if (typeof owner !== 'string' || !owner) throw new Error('The manifest has no "owner"');

  const files = listFiles(sourceDir);
  const planned = plan(manifest, files);
  const generated = generate(manifest, sourceDir, files);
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
  let changed = stale.length;
  for (const [target, file] of planned) {
    const source = fs.readFileSync(path.join(sourceDir, file));
    const content = generated.has(file) ? Buffer.concat([source, Buffer.from(generated.get(file))]) : source;
    const destination = path.join(docsDir, target);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    // Unchanged files are left alone, so a running dev server reloads only what changed.
    if (!fs.existsSync(destination) || !fs.readFileSync(destination).equals(content)) {
      fs.writeFileSync(destination, content);
      changed += 1;
    }
    ownership[target] = owner;
  }

  const sorted = Object.fromEntries(Object.entries(ownership).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(ownershipPath, `${JSON.stringify(sorted, null, 2)}\n`);
  return { owner, copied: planned.size, removed: stale.length, changed };
}

// The directories a manifest reads from, so a watcher can skip the rest of the repository.
function watchedDirs(manifest) {
  const dirs = Object.keys(manifest.map || {}).map((pattern) => {
    const prefix = literalPrefix(pattern);
    return isGlob(pattern) ? prefix : path.posix.dirname(pattern);
  });
  // Files at the root are covered by the non-recursive watch on the manifest's directory.
  return [...new Set(dirs.map((dir) => dir.replace(/\/$/, '')).filter((dir) => dir && dir !== '.'))]
    .filter((dir, _, all) => !all.some((other) => dir.startsWith(`${other}/`)));
}

// Syncs every source, then again whenever one of its files changes, until the process ends.
// A source that fails, for example while a page moves between two repositories, is retried
// after the others and on its next change.
function watch({ sources, docsDir, manifest = 'docs-manifest.yaml', log = console.log }) {
  const states = sources.map((sourceDir) => ({ sourceDir, watchers: [], timer: null }));

  function run(state) {
    const manifestPath = path.resolve(state.sourceDir, manifest);
    try {
      const result = sync({ sourceDir: state.sourceDir, docsDir, manifestPath });
      if (result.changed > 0 || !state.ok) log(`${result.owner}: ${result.changed} files updated`);
      state.ok = true;
    } catch (error) {
      log(`Sync of ${state.sourceDir} failed: ${error.message}`);
      state.ok = false;
    }
    rewatch(state, manifestPath);
  }

  function rewatch(state, manifestPath) {
    let dirs = [];
    try {
      dirs = watchedDirs(yaml.load(fs.readFileSync(manifestPath, 'utf8')) || {});
    } catch {
      // A broken manifest is reported by sync; the manifest itself is still watched below.
    }
    const key = dirs.join('\0');
    if (state.key === key) return;
    state.watchers.forEach((watcher) => watcher.close());
    const schedule = () => {
      clearTimeout(state.timer);
      state.timer = setTimeout(() => run(state), 150);
    };
    state.watchers = [
      fs.watch(path.dirname(manifestPath), schedule),
      ...dirs
        .filter((dir) => fs.existsSync(path.join(state.sourceDir, dir)))
        .map((dir) => fs.watch(path.join(state.sourceDir, dir), { recursive: true }, schedule)),
    ];
    state.key = key;
  }

  states.forEach(run);
  states.filter((state) => !state.ok).forEach(run);
  return () => states.forEach((state) => {
    clearTimeout(state.timer);
    state.watchers.forEach((watcher) => watcher.close());
  });
}

if (require.main === module) {
  const { values } = parseArgs({
    options: {
      source: { type: 'string', multiple: true },
      manifest: { type: 'string', default: 'docs-manifest.yaml' },
      watch: { type: 'boolean', default: false },
    },
  });
  if (!values.source) {
    console.error('Usage: npm run sync -- --source <repository> [--source <repository>...] [--manifest <path in it>] [--watch]');
    process.exit(2);
  }
  const docsDir = path.join(__dirname, '..');
  if (values.watch) {
    watch({ sources: values.source, docsDir, manifest: values.manifest });
  } else {
    try {
      for (const sourceDir of values.source) {
        const { owner, copied, removed } = sync({
          sourceDir,
          docsDir,
          manifestPath: path.resolve(sourceDir, values.manifest),
        });
        console.log(`${owner}: ${copied} files copied, ${removed} removed`);
      }
    } catch (error) {
      console.error(`Sync failed: ${error.message}`);
      process.exit(1);
    }
  }
}

module.exports = { plan, sync, watch, watchedDirs };
