# AGENTS.md

Rules for AI coding agents working on the documentation portal. How the sync and the manifests work is in `README.md`.

## Where content lives

1. Files listed in `ownership.json` belong to source repositories. Change them there, not here: edits made here are overwritten by the next sync.
2. Content that is the same in Open Source and Cloud has one source, the Open Source repository, which publishes it to both sections by mapping it to several destinations in its manifest. The Cloud repository keeps no copy.
3. A page that must differ per section exists twice, one version in each source repository. Each version describes only its own section, without "on Cloud… / self-hosted…" branches, and links to its counterpart at the top.
4. A Cloud-only feature has a page only in the Cloud section. Open Source pages link to it with an absolute `/cloud/…` URL.
5. An Open Source page may be left out of the Cloud section when it doesn't apply there; `doc-links.js` then points Cloud links at the Open Source version.
6. Internal notes, such as architecture notes, stay in the repository and are excluded from the portal with `exclude` in the manifest.
7. Pages generated from code (schema, configuration) are declared in the manifest's `generate` section. Their output is not committed in the source repository nor appended in a workflow.

## URLs and backwards compatibility

8. A page that has been published never loses its URL: moving it, renaming it or moving it to another section adds a redirect in `docusaurus.config.ts` in the same change. For anything else, such as a page that is retired on purpose, ask the user whether it should redirect or return 404.
9. Write redirects without a locale prefix: the plugin creates them for `/nl/` too.
10. When URLs change, check the generated redirect files in `build/` for the old URLs, not only that the build passes.
11. Links in pages are root-relative, as written for the old site (`/articles/x`, `/x`). `doc-links.js` points them at the page in the same section, or at the Open Source one. Don't rewrite them when a page moves.

## Structure and sidebar

12. Open Source and Cloud have the same flat structure, without an `articles/` folder. Categories have the same names and paths in both sections.
13. The top of both sidebars: Getting started (1), Glossary (2), Setup guide for AI coding agents (3), Sources (4). Section-specific pages follow.
14. Translations have their own front matter: `sidebar_position` in a Dutch page must match the English one.
15. Moving or removing a page moves or removes its Dutch version too, and the category labels in `current.json`.
16. Every page has a Dutch version. Adding or changing an English page adds or updates the Dutch one in the same change, in the source repository that owns the page. A generated page needs a Dutch header file too; the generated part stays English.
17. Dutch pages keep the English heading anchors with an explicit id (`## Verbinden {#connect}`), so links with anchors work in both languages. Names from the app use the app's Dutch translation, from its locale files.

## Content

18. Cloud pages use the names from the app: the d8a protocol is **Native**; storage is the "Managed EU destination" or your own BigQuery; steps follow the app's wizard. Check the app's code before describing its UI.
19. Don't invent product capabilities. "Cloud only", "not in self-hosted" and "coming soon" notes must match the code; when they don't, ask instead of guessing.
20. Published pages never name internal repositories.

## Working locally

21. Preview with `npm run dev`: it copies changes from the source repositories as you save, and uses its own `.docusaurus-dev`, so `npm run build` can run next to it.
22. Files the sync copied into this repository's working tree are not part of a change, unless the change deliberately publishes an intermediate state.
23. A change across several repositories needs a merge order. Usually this repository goes first (new sync code and redirects), then the sources. The sync refuses to overwrite a file another repository owns.
