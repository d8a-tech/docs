const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { plan, sync, watch, watchedDirs } = require('./sync');

const planned = (map, files, exclude) => Object.fromEntries(plan({ map, exclude }, files));

describe('plan', () => {
  test('strips the literal prefix of a glob and ignores unmatched files', () => {
    expect(planned({ 'docs/**': '/oss/' }, ['docs/a.md', 'docs/b/c.md', 'main.go'])).toEqual({
      'oss/a.md': 'docs/a.md',
      'oss/b/c.md': 'docs/b/c.md',
    });
  });

  test('the most specific pattern wins, whatever the order', () => {
    const map = { '**': '/oss/all/', 'docs/**': '/oss/', 'docs/events/foo.md': '/cloud/events', 'docs/events/*': '/oss/ev/' };
    expect(planned(map, ['README.md', 'docs/a.md', 'docs/events/foo.md', 'docs/events/bar.md'])).toEqual({
      'oss/all/README.md': 'README.md',
      'oss/a.md': 'docs/a.md',
      'cloud/events.md': 'docs/events/foo.md',
      'oss/ev/bar.md': 'docs/events/bar.md',
    });
  });

  test('copies one file to several destinations', () => {
    expect(planned({ 'a.md': ['/oss/', '/cloud/b.md'] }, ['a.md'])).toEqual({ 'oss/a.md': 'a.md', 'cloud/b.md': 'a.md' });
  });

  test('applies excludes', () => {
    expect(planned({ 'docs/**': '/oss/' }, ['docs/a.md', 'docs/x/b.md'], ['docs/x/**'])).toEqual({ 'oss/a.md': 'docs/a.md' });
  });

  test.each([
    ['two sources for one destination', { 'a.md': '/oss/x.md', 'b.md': '/oss/x.md' }, /destination of both/],
    ['a glob mapped to a file', { '*.md': '/oss/x.md' }, /must end with/],
    ['a destination outside the content', { 'a.md': '/.github/workflows/' }, /is outside/],
    ['a destination that climbs out', { 'a.md': '/oss/../package.json' }, /is outside/],
    ['a pattern that matches nothing', { 'a.md': '/oss/', 'typo/**': '/oss/' }, /match no file: typo/],
  ])('rejects %s', (_, map, message) => {
    expect(() => planned(map, ['a.md', 'b.md'])).toThrow(message);
  });
});

describe('watchedDirs', () => {
  test('lists the directories the patterns read from, without nested ones', () => {
    const map = { 'docs/**': '/oss/', 'docs/i18n/nl/**': '/i18n/', 'img/a.png': '/static/', 'README.md': '/oss/' };
    expect(watchedDirs({ map })).toEqual(['docs', 'img']);
  });
});

describe('sync', () => {
  let root;
  const docs = (file) => path.join(root, 'docs', file);
  const write = (file, content) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
  };
  const run = (source, manifest) => {
    write(`${source}/docs-manifest.yaml`, manifest);
    execFileSync('git', ['init', '-q'], { cwd: path.join(root, source) });
    return sync({
      sourceDir: path.join(root, source),
      docsDir: path.join(root, 'docs'),
      manifestPath: path.join(root, source, 'docs-manifest.yaml'),
    });
  };
  const ownership = () => JSON.parse(fs.readFileSync(docs('ownership.json'), 'utf8'));

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-sync-'));
    write('docs/ownership.json', '{}');
    write('one/d/a.md', 'one a');
    write('one/d/sub/b.md', 'one b');
    write('two/a.md', 'two a');
  });
  afterEach(() => fs.rmSync(root, { recursive: true }));

  test('updates its files and removes the ones no longer mapped', () => {
    run('one', 'owner: one\nmap: { "d/**": /oss/ }');
    expect(ownership()).toEqual({ 'oss/a.md': 'one', 'oss/sub/b.md': 'one' });

    write('one/d/a.md', 'changed');
    run('one', 'owner: one\nmap: { d/a.md: /oss/ }');

    expect(ownership()).toEqual({ 'oss/a.md': 'one' });
    expect(fs.readFileSync(docs('oss/a.md'), 'utf8')).toBe('changed');
    expect(fs.existsSync(docs('oss/sub'))).toBe(false);
  });

  test("fails on another repository's file and changes nothing", () => {
    run('one', 'owner: one\nmap: { "d/**": /oss/ }');
    write('two/new.md', 'new');

    expect(() => run('two', 'owner: two\nmap: { "*.md": /oss/ }')).toThrow(/oss\/a\.md \(owned by "one"\)/);

    expect(fs.readFileSync(docs('oss/a.md'), 'utf8')).toBe('one a');
    expect(fs.existsSync(docs('oss/new.md'))).toBe(false);
  });

  test("fails on the docs repository's own file", () => {
    write('docs/cloud/index.md', 'hand-written');
    expect(() => run('two', 'owner: two\nmap: { a.md: /cloud/index.md }')).toThrow(/belongs to the docs repository/);
  });

  test('accepts a manifest that maps nothing', () => {
    expect(run('two', 'owner: two\nmap: {}')).toEqual({ owner: 'two', copied: 0, removed: 0, changed: 0 });
  });

  test('counts only the files whose content changed', () => {
    const manifest = 'owner: one\nmap: { "d/**": /oss/ }';
    expect(run('one', manifest).changed).toBe(2);
    expect(run('one', manifest).changed).toBe(0);
    write('one/d/a.md', 'changed');
    expect(run('one', manifest).changed).toBe(1);
  });

  test('watch syncs again when a source file changes', async () => {
    write('one/docs-manifest.yaml', 'owner: one\nmap: { "d/**": /oss/ }');
    execFileSync('git', ['init', '-q'], { cwd: path.join(root, 'one') });
    const stop = watch({ sources: [path.join(root, 'one')], docsDir: path.join(root, 'docs'), log: () => {} });
    try {
      expect(fs.readFileSync(docs('oss/a.md'), 'utf8')).toBe('one a');
      write('one/d/a.md', 'edited');
      for (let i = 0; i < 50 && fs.readFileSync(docs('oss/a.md'), 'utf8') !== 'edited'; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      expect(fs.readFileSync(docs('oss/a.md'), 'utf8')).toBe('edited');
    } finally {
      stop();
    }
  });

  test('appends the output of generate commands to the copy only', () => {
    run('one', 'owner: one\nmap: { "d/**": /oss/ }\ngenerate: { d/a.md: "echo \' generated\'" }');
    expect(fs.readFileSync(docs('oss/a.md'), 'utf8')).toBe('one a generated\n');
    expect(fs.readFileSync(path.join(root, 'one/d/a.md'), 'utf8')).toBe('one a');
  });

  test('rejects a generated file that is not published', () => {
    expect(() => run('one', 'owner: one\nmap: { d/a.md: /oss/ }\ngenerate: { d/x.md: "echo x" }')).toThrow(/not a published file/);
  });
});
