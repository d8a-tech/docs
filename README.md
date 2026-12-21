# d8a.tech documentation portal

A [Docusaurus](https://docusaurus.io/) site with an Open Source (`oss/`) and a Cloud (`cloud/`) section, served at https://d8a-tech.github.io/docs/.

```sh
npm ci
npm start        # English only; npm start -- --locale nl for Dutch
npm run build    # all locales, fails on broken links
npm test
```

## Synced pages

Most pages are written in other repositories and copied here. `ownership.json` lists every copied file with its owner. Change those files in the repository they come from: edits made here are overwritten. Files that are not listed belong to this repository.

A source repository describes what it publishes in `docs-manifest.yaml`:

```yaml
owner: oss # the name recorded in ownership.json

map:
  README.md: /oss/readme.md # a file
  docs/**: /oss/ # docs/a/b.md -> /oss/a/b.md
  docs/events/foo.md: # several destinations
    - /oss/events/
    - /cloud/events/

exclude:
  - docs/internal/**

generate: # run in the source repository; the output is appended to the copy
  docs/schema.md: go run main.go schema --output=markdown
```

- The most specific pattern wins: an exact path, then the glob with the longest part before its first wildcard. Only that entry applies, so it lists every destination of the file.
- A generated file must be published. Each command runs once per sync, and once per `npm run dev`: restart it to pick up changes to the generating code.
- A file that matches no pattern is not published. A pattern that matches no file is an error.
- `*` matches within one directory, `**` matches any depth.
- A glob's destination is a directory and ends with `/`. The part of the path before the first wildcard's directory is dropped.
- Destinations are limited to `oss/`, `cloud/`, `i18n/` and `static/`. Dutch pages go to `i18n/nl/docusaurus-plugin-content-docs/current/` (Open Source) and `i18n/nl/docusaurus-plugin-content-docs-cloud/current/` (Cloud).
- A file owned by another repository, or by this one, is never overwritten: the sync fails and changes nothing. A file that is no longer mapped is removed.

Try it locally, with the source repository checked out next to this one:

```sh
npm run sync -- --source ../d8a
npm start
```

Or let it copy each change as you save it, with live reload. Without arguments it syncs every repository next to this one that has a `docs-manifest.yaml`; give paths to choose. Other arguments go to `docusaurus start`.

```sh
npm run dev
npm run dev -- ../d8a --port 3001
```

Both leave the copied files in this repository's working tree: discard them before committing.

In CI, a source repository uses the action from this repository, after generating any pages it maps. Without `push` it only checks that the portal builds. When the pages are the same as on the portal, it builds and pushes nothing.

```yaml
- uses: actions/checkout@v4
- uses: d8a-tech/docs/.github/actions/sync@master
  with:
    push: ${{ github.event_name == 'push' }}
    deploy-key: ${{ secrets.DOCS_DEPLOY_KEY }}
```

## Links

Pages keep the links they were written with, such as `/articles/config`. `src/remark/doc-links.js` points them at the page in the same section, or at the Open Source one if the section has no such page. Every Open Source page also redirects from its old URLs, `/articles/x` and `/oss/articles/x`, kept in `docusaurus.config.ts`.
