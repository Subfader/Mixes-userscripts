# Paste Player URLs – working notes

## Origin
- Moved here on 2026-11-28 from the private repo `Subfader/Private-userscripts`
  (folder `MixesDB_Paste_Player_URLs`). The move changed `@namespace`, so Tampermonkey treats it
  as a new script; the old private copy has to be uninstalled by hand.
- Folder renamed from `Paste_player_URLs` to `Paste_Player_URLs` on 2026-12-13 (2026.12.13.2).
  GitHub raw paths are case-sensitive, so copies installed from the old path get a 404 on
  update and must be reinstalled once from the new URL (same @name + @namespace, so it replaces
  the old copy). macOS is case-insensitive: a case-only rename needs `git mv` via a temp name.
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
- Since 2026.12.31.1 the button is then moved to the second row `#userscriptsToolbarRow`
  (`moveToUserscriptsRow()`, same function in `MixesDB/script.user.js` – change both). See
  `MixesDB/CLAUDE.md`.
- `BUTTON_ID` (`pastePlayerUrl`) is clicked from outside: the MixesDB script (`MixesDB/script.user.js`)
  finds `span[rel="pastePlayerUrl"] a.oo-ui-buttonElement-button` after an exact search match from
  the hearthis.at Upload Helper. Renaming the id breaks that silently.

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
- Unnamed title (2026.12.05.1, user request, rev 1239550): Template:Player reads positional 2 as
  the title of a SINGLE player (`{{{2|{{{t|{{{t1|}}}}}}}}}`), but in every multi-player form as
  URL 2. `takeBareTitle()` (end of `parsePlayer`) takes it off as `entry.bareTitle` when the
  template has exactly one URL plus one non-URL positional (or `2=<non-URL>` when numbered);
  `buildPlayer()` writes `t<position>=` right behind the URL once there are several players
  (Apple first -> `t1=`, two new URLs on top -> `t3=`). Named `tN=` stay untouched (per-line
  rule above). "URL" = `looksLikeUrl()`: protocol, `//` or bare `host.tld/`; "Part 1/2" is a title.

## Testing
- The wikitext logic is pure and exported via `module.exports` when `module` exists. With deno:
  set `globalThis.module = { exports: {} }`, then `(0, eval)(fileText)` and call `addUrls()`.
- Regression set: revisions 1154255, 1154328, 1154231, 1154273, 1154260 (hearthis URL added to
  an existing page), 1231840 (hearthis below Apple Podcasts, numbered lines) and 1239550 (unnamed
  title `|same` -> `|t2=same`). Old text + the added URL must reproduce the new text byte for byte
  (all OK on 2026.12.05.1; 1239550 fails on 2026.11.30.1).
- Old/new wikitext of a revision: `https://www.mixesdb.com/w/index.php?action=raw&oldid=ID`;
  parent id via `/w/api.php?action=query&revids=ID&prop=revisions&rvprop=ids&format=json`. The
  `/db/` path answers with a Cloudflare 301 page, not the text.
- "Not working" after a change: check the version Tampermonkey shows first. Before the move the
  script had no update URL and the installed copy stayed old (2026-11-28).
