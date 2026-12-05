# MixesDB – working notes

- Written here on 2026-12-05, not ported from `mixesdb/userscripts`. Meant as the home for
  tweaks on mixesdb.com itself.
- No `@require`, no shared files, no `scriptName` / `cacheVersion` block: CSS only, injected
  inline at `document-start`. A `script.css` via `loadRawCss()` would arrive after page load and
  let the hidden box flash up / the results jump in width. Move to a `script.css` only once the
  CSS gets big, and accept the flash then (or use `@resource` + `GM_addStyle`).
- Page scoping by body class, not by URL: MediaWiki puts `mw-special-Search` (also
  `page-Special_Search`) on `<body>` of every search URL shape. Checked live 2026-12-05.
- `.mw-search-results-info` was not on the page for a plain fulltext search
  (`Laurent Garnier 1995`); kept in the rule because the user asked for it.
- Checked live 2026-12-05: `.mw-search-results-container` went from ~524 px to ~1192 px. The
  body class prefix alone already beats the site's width rule; `!important` is only a safety net.

## Paste player URL on an exact search match (2026.12.05.2)
- Contract with the hearthis.at Upload Helper: its `mixesdbUrl(title, playerUrl)` appends
  `#mdb-paste-player=<encodeURIComponent(player URL)>`. Rename the hash on BOTH sides or not at
  all. The Paste button is found as `span[rel="pastePlayerUrl"] a.oo-ui-buttonElement-button`
  (`BUTTON_ID` in Paste player URLs) – same rule.
- Why a hash: after `go=Go` MediaWiki 302s to the page and nothing on it tells it came from a
  search (checked 2026-12-05: no referrer, no mw.config var, `wgRedirectedFrom` null). Only
  `redirectCount = 1`, which Special:Random and the redirect after saving give too – using it
  would re-open the editor after every save (loop) or paste into random pages. The browser keeps
  a hash across a redirect whose Location has none (checked live).
- The hash is removed with `history.replaceState` at `document-start`, so reload/Back never
  re-run it. The save's own redirect has no hash, so no loop.
- Clipboard check before clicking Edit: the Upload Helper does not await its `writeText`, and
  `copyThen()` navigates even when the copy failed. A stale URL from the previous track would
  otherwise be saved into this page. `readText()` needs a focused document → `whenFocused()`
  (background tab from a ⌘+Click on "Add" waits for focus).
- Manual searches (MixesDB's own search box) are deliberately NOT included: the clipboard may hold
  anything from earlier, and the paste saves without asking.
- "300 ms" = after the Paste button appeared on the edit page (user's wording: "click edit, wait
  300ms, click Paste player URL").
- Tested 2026-12-05 by injecting the code on a live mix page / edit page (no save): wrong
  clipboard → note, no click; right clipboard (also `www.` / no trailing slash) → Edit clicked
  once with the hash; `javascript:` in the hash → ignored; edit page waited for a fake
  `pastePlayerUrl` tool added 500 ms late and clicked it 307 ms after it appeared. A programmatic
  `click()` on a WikiEditor tool's `<a>` runs its callback. Not tested: the full round trip with
  the installed scripts and a real save.
