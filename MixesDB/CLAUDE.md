# MixesDB – working notes

- Written here on 2026-12-05, not ported from `mixesdb/userscripts`. Meant as the home for
  CSS/layout tweaks on mixesdb.com itself.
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
