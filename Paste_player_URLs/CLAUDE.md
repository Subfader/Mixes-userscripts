# Paste player URLs – working notes

## Origin
- Moved here on 2026-11-28 from the private repo `Subfader/Private-userscripts`
  (folder `MixesDB_Paste_Player_URLs`). The move changed `@namespace`, so Tampermonkey treats it
  as a new script; the old private copy has to be uninstalled by hand.
- It has no `@require` and loads no shared file: it runs on MixesDB itself and only needs the
  page's own `mw` and jQuery. Hence no `scriptName` / `cacheVersion` block.
- It still uses `const`/arrow functions throughout. That is fine – the "keep jQuery code" rule is
  about the legacy site scripts.

## Edit toolbar
- Edit toolbar is WikiEditor (MW 1.46) plus MixesDB's `ext.mixesdb.wiki-editor-custom-toolbar`
  (hook `wikiEditor.toolbarReady`, group `main`/`insert`). Labelled buttons use the site's look:
  icon span class `fa fa-lg fa-… has-label` + text in `.oo-ui-labelElement-label`. Needs
  `@grant none` for `mw`/`$`.
- Button position: `mw.hook` handlers run in the order they were added, and the userscript can
  register before the site module does -> the button landed in front of the site's buttons. Fix:
  register only after `mw.loader.using('ext.mixesdb.wiki-editor-custom-toolbar')` (5 s fallback),
  and add to the last `.section-main .group`.

## Wikitext rules
- Per-line params (`|URL|t2=Version 2`) stay with their URL and are NOT renumbered when URLs are
  inserted: MixesDB's native player reads them per line (verified on rev 1154260: two `t2=`
  lines render as "Version 2 (HT)" and "Version 2 (SC)"). Not verified for numbered lines
  (`|2=URL|t1=…`).
- Apple Podcasts URLs carry `?i=<episode id>`. Unnumbered (`|https://…?i=123`) MediaWiki reads
  that as a named param called `https://…?i`, so the URL is lost. That is why such templates use
  `|1=…`. `parsePlayer` reads a `name=value` whose name starts with `http` as a URL line, and
  `buildPlayer` numbers every line once any URL contains `=` (or the template was numbered
  before).
- Insert order (2026.11.28.1, user request): Apple Podcasts stays the first player; new URLs go
  below the Apple Podcasts lines at the top (`insertEntries`). In `mode=multi` only the chosen
  version itself is skipped when it is Apple Podcasts, since the next Apple line may belong to
  another version.

## Testing
- The wikitext logic is pure and exported via `module.exports` when `module` exists. With deno:
  set `globalThis.module = { exports: {} }`, then `(0, eval)(fileText)` and call `addUrls()`.
- Regression set: revisions 1154255, 1154328, 1154231, 1154273, 1154260 (hearthis URL added to
  an existing page) and 1231840 (hearthis below Apple Podcasts, numbered lines). Old text + the
  added URL must reproduce the new text byte for byte (all OK on 2026.11.28.2).
- Old/new wikitext of a revision: `https://www.mixesdb.com/w/index.php?action=raw&oldid=ID`;
  parent id via `/w/api.php?action=query&revids=ID&prop=revisions&rvprop=ids&format=json`. The
  `/db/` path answers with a Cloudflare 301 page, not the text.
- "Not working" after a change: check the version Tampermonkey shows first. Before the move the
  script had no update URL and the installed copy stayed old (2026-11-28).
