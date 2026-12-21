// Local preview with live reload: syncs the source repositories checked out next to this one,
// keeps syncing them as they change, and runs the Docusaurus dev server.
//   npm run dev                       # every repository next to this one with a docs-manifest.yaml
//   npm run dev -- ../d8a             # only these
//   npm run dev -- ../d8a --port 3001 # other arguments go to docusaurus start

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { watch } = require('./sync');

const docsDir = path.join(__dirname, '..');
const args = process.argv.slice(2);
const isSource = (arg) => fs.existsSync(path.resolve(arg, 'docs-manifest.yaml'));
const given = args.filter((arg) => !arg.startsWith('-') && isSource(arg));
const sources = given.length > 0
  ? given
  : fs.readdirSync(path.dirname(docsDir))
      .map((dir) => path.join(path.dirname(docsDir), dir))
      .filter((dir) => dir !== docsDir && isSource(dir));
if (sources.length === 0) {
  console.error('No source repository with a docs-manifest.yaml found next to this one.');
  process.exit(2);
}

watch({ sources, docsDir, log: (line) => console.log(`[sync] ${line}`) });

const server = spawn(
  path.join(docsDir, 'node_modules', '.bin', 'docusaurus'),
  ['start', ...args.filter((arg) => !given.includes(arg))],
  // Its own generated files: a `docusaurus build` in the meantime rewrites .docusaurus for
  // each locale it builds, and the dev server would switch to that locale.
  { cwd: docsDir, stdio: 'inherit', env: { ...process.env, DOCUSAURUS_GENERATED_FILES_DIR_NAME: '.docusaurus-dev' } },
);
server.on('exit', (code) => process.exit(code ?? 0));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
