# MixesDB – working notes

- Written here on 2026-12-05, not ported from `mixesdb/userscripts`. Meant as the home for
  tweaks on mixesdb.com itself.
- No `@require`, no shared files, no `scriptName` / `cacheVersion` block: CSS only, injected
  inline at `document-start`. A `script.css` via `loadRawCss()` would arrive after page load and
  let the hidden box flash up / the results jump in width. Move to a `script.css` only once the
  CSS gets big, and accept the flash then (or use `@resource` + `GM_addStyle`).
- `.mixesdb-format-picker` was hidden here in 2026.12.06.3 and moved to the Tracklist Cue
  Switcher in 2026.12.07.1 (user request: it belongs to the cue feature). Don't add it back here.
- `#mw-content-text .patrollink` (2026.12.07.2, user request) is the one rule NOT scoped by a
  body class: it is meant for every page. Selector exactly as the user gave it.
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
  (`BUTTON_ID` in Paste Player URLs) – same rule.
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

## Save -> 1 s -> Next, Fake/Repeat (2026.12.05.3)
- Contract with the Upload Helper's popup bar: `#ht-helper-popup-nav button[data-dir="next"]`
  (its `NAV_ID` / `navButton('next')`). Disabled + `is-searching` = still looking (wait, up to
  60 s); disabled without it = no next track (note, stop). No bar after 10 s = not in the popup.
  Its click copies the next player URL WITHOUT a user gesture: Chrome only needs a focused
  document (hence `whenFocused`), Firefox/Safari want a click – there the copy fails, the
  Upload Helper navigates anyway, and the next page stops at our clipboard check. Safe.
- "Saved" = sessionStorage flag `mdbPastePlayerSaved` (`{ page, baseRev, url, ts }`), written by
  a capture `submit` listener armed right before the Paste click: only `#editform` submitted via
  `wpSave` (`event.submitter`) within 15 s. The next page load takes and removes it at
  document-start (one shot) and goes Next only on `wgAction=view`, same `wgPageName`,
  `wgCurRevisionId > baseRev`, flag younger than 60 s. `wgCurRevisionId` is set on edit pages
  too (1239550 on the Ben Liebrand edit page, checked live). sessionStorage = per window, so a
  save in another MixesDB tab never triggers the popup's Next.
- The run ends by itself: no exact match (and, with the 1-result option, no single mix page) = no paste = no save = no flag.
- Fake/Repeat: `mw.config wgCategories` (no `Category:` prefix, hidden ones included) checked in
  `onMixPage()` before the clipboard. Checked live on 2007-06-30_-_Ben_Liebrand_-_In_The_Mix
  (`Repeat`); both categories exist (966 / 5764 pages, 2026-12-05). The run stops there too.
- Tested 2026-12-05 by injecting the new block on a live view page (no save): fake `#editform`
  with `requestSubmit()` – wpPreview no flag, wpSave flag; afterSave rejects same rev, other
  page, old flag, `{}`; fake bar with Next searching for 2.5 s -> clicked at 2.7 s; Next
  greyed out -> note after 1 s. Not tested: the full run with a real save.

## "Auto go to next" (2026.12.06.4)
- Checkbox in the Upload Helper's bar (`label.ht-helper-nav-option[data-option="auto-next"]`),
  key `htHelperAutoNext`, read as "anything but `'0'` is on" – default on = the run as before.
- Read in every `clickNext()` poll, so unticking during the 1 s or while Next is still
  searching stops the run. Off -> log + `waitForAutoNextTick()`: delegated `change` listener
  (once per page); a tick calls `clickNext()` at once, without the 1 s (the user just clicked).
  Only reachable on a page where `afterSave()` accepted the save flag.
- Tested 2026-12-06 by injecting the bar options + `clickNext()` with a fake Next button: off ->
  no click; tick -> 1 click; Next searching + untick -> no click after it got enabled; the
  single-result selector matches only its own box.

## Only 1 search result -> open it (2026.12.06.1)
- Option "Edit directly if only 1 search result": the checkbox is drawn by the Upload Helper in its
  popup bar; both scripts share localStorage key `htHelperEditSingleResult` on www.mixesdb.com
  (`'1'` = on). Rename on both sides or not at all.
- The search results page is a client-side app: the HTML only has
  `#mixesdb-advanced-search-mount`, results appear ~0.5 s after load. "Done" = the count line
  `.mixesdb-advanced-search-result-count` ("Showing 1-1 of 1 results", "Showing 1-0 of 0
  results") parses; with total 1 it also waits for the `li`. Items:
  `ul.mw-search-results > li.mw-search-result.mw-search-result-ns-0`, link in
  `.mw-search-result-heading a`. The app rewrites the URL to `&mode=simple&fulltext=1&profile=…`
  (hash kept, but ours is already gone by then). All checked live 2026-12-06.
- The option is read when the results are there, not at load, so ticking it while they load
  counts.
- Ticked on results already shown (2026.12.06.2, user: "when checked you should auto edit and
  insert, just like with title match"): a results page reached with the hash and the option off
  keeps the player URL in memory and listens (document, delegated) for `change` on
  `#ht-helper-popup-nav label.ht-helper-nav-option input[type="checkbox"]` – the Upload
  Helper's bar is redrawn on every state message, so no listener on the box itself. Its own
  change handler (on the box) has stored `'1'` before ours runs. Renaming that label class breaks
  this part silently.
- Guard: the `search` URL parameter must still be the one of the page load (`landedSearchTerm`,
  read at document-start; `+` and `%20` both decode to a space). A new search from the box
  reloads the page (checked 2026-12-06: no hash, no listener), so this is only the net for
  results swapped in place.
- Tested 2026-12-06 by injecting the block + a copy of the checkbox on the live 1-result page:
  off -> waits; tick -> right URL + hash; untick -> nothing; tick after `replaceState` to
  another `search` -> "not our search", nothing.
- The single result is opened WITH the hash, so `onMixPage()` does the rest (Fake/Repeat,
  clipboard, Edit…). No own checks duplicated here; only ns 0 and a same-origin `/w/` link.
- `location.assign`, not replace: Back returns to the results, which then have no hash (removed
  at document-start), so no loop.
- 1-result test query: `Warmduscher Pick Up 2005-06-22` (2026-12-06).
- Tested 2026-12-06 by injecting the block on live results pages with `location.assign` stubbed:
  1 result + on -> right URL + hash; off -> nothing; 4 results -> nothing; count/list appearing
  0.6/1.0 s late -> waited and went. Not tested: the full run with the installed scripts.

## Tracklist Editor button "[mm] > [h:m:s]" (2026.12.27.1 - .3)
- Counterpart of the site's `#tlEditor-button-durToMins`, put in front of its `<li>`. The site's
  code is the ResourceLoader module `ext.mixesdb.editor` (public via `load.php?debug=true`).
- **The click listener must stay a capturing one with `stopImmediatePropagation()`.** The site
  binds every `.tlEditor-button:not(.selectable)` to an API call with its `data-type` (we have
  none), and every `.selectable` to `eval( <id> + "(el)" )`. So never give it `.selectable` either;
  `.tlEditor-button` is needed for the look.
- **Every button we add to the Tracklist Editor ends in `showInEditor()`** (2026.12.29.1, user
  request: the finished text must be selected, for copy-paste). It sets the text, fires `input`,
  sets Undo, marks the button active and selects all, in that order: setting the text drops a
  selection. With nothing to change call `selectEditorText()` alone. The site's own API buttons
  end in `.select().focus()` too.
- `ext.mixesdb.tracklist-editor-sync` keeps `#tlEditor-textarea` and `#wpTextbox1` in step on
  `input`; hence the dispatched event. Undo = the text in `data-text` of `#tlEditor-undo`
  (the site's `setUndo()` is private).
- **One format per tracklist, no seconds that say nothing** (2026.12.27.3, user requests): no real
  seconds in any cue -> `H:MM` for all, existing `:00` removed too; else `H:MM:SS`, or `MM:SS` if
  no cue is at 60 minutes or later. History: .1 decided per cue (`[59:00]` next to `[1:04:00]`),
  rejected as a poor conversion; .2 wrote `[2:35:00]`, the user wanted `[2:35]`.
- `H:MM` is what the Cue Switcher shows for minute cues (`[059]` -> `[0:59]`), and cues are read
  the same way: `NN:NN` = MM:SS, `N:NN` = H:MM. Hence the seconds from 10 hours on.
- `?` cues follow the Cue Switcher's strict rule (`cueMMSS_to_HMMSS()`): the hour is taken from the
  neighbours only if both agree, else `?`. Its code is not `@require`d: `script.funcs.js` needs
  `pad()` from `shared/global.js`, and this script loads nothing.
- The API's "standard" accepts `[2:35]`, `[0:??]`, `[0:3?]`, `[?:??]`. Its `durToMins` does NOT read
  H:MM: `[2:35]` -> `[03]`, `[0:59]` -> `[00]`, and a list that is all below 1:00 loses its cues
  (all checked 2026-12-27). Undo is the only way back to the minutes.
- Tested 2026-12-27 logged out: the edit form's markup rebuilt on the public "View source" page
  with the site's real modules and CSS, script file loaded into it. Not tested: the real edit form
  while logged in.

## Tracklist Editor: standalone and repaired API answers (2026.12.29.2)
- Tracklist Editor fixes stay in this script (the user had asked whether to make a separate one): the
  button and `showInEditor()` are here already. Everything for the Tracklist Editor runs on the edit
  form AND on `/tools/tracklist_editor/`.
- The standalone page is no wiki page: no `mw`, own jQuery 2.1.3, same ids and markup, code in
  `/scripts/modules/tracklist_editor.js`. `takeFlag()` / `takePasteHash()` are skipped there:
  the flag is one-shot and would be used up.
- **The repair is a `dataFilter` set by `$.ajaxPrefilter` on the site's jQuery**, so the site
  itself inserts the repaired text, and Undo, selection, feedback and the sync with `#wpTextbox1`
  need no code. The edit form calls `ajax` through `mw.mixesdbEditor.find`, a copy of the same
  jQuery's functions, so the prefilter counts there too. Our Tracklist box on the other sites
  has its own jQuery and is not covered (the user means only the site's editor).
- What the API does: every `"` becomes `'`, then `('…'` up to the LAST `'` of the row becomes
  `("…")`. With italics that last one is part of the closing `''`, hence the tail ` '")`. It can also
  drop the leading `''` and an apostrophe (`"Rock 'n' Roll"`). Sending a broken row again returns
  it unchanged.
- `repairRow()` takes the quotes from the sent row, found by its letters (no quotes, spaces, case,
  cue), not by row number, because "Flip order" moves rows. No such row: `quoteUnknown()` undoes
  the pattern. Only touched: `? (` rows, the broken tail, and a `'''` the sent row didn't have.
  `Track ("X" Mix)` -> `('X' Mix)` is the API's style, leave it.
- Bold unknown tracks (`'''? ("…")'''`) never occur (user, 2026-12-29). The API destroys them, but
  that needs no handling.
- More API bugs: add them to `repairRow()` / `repairAnswer()`, with the sent row and the API's answer.
- Undo and Redo are `.tlEditor-button` without a type, so the site also sends an API request for
  them. The API answers 400, nothing happens.
- Tested 2026-12-29: 36 recorded API answers (all also stable on a second run); the button on the
  live standalone page; the click flow (Standard, our button, Undo, selection) on an offline mock
  with the site's standalone code and jQuery 2.1.3 / 3.7.1. Not tested: the repair on the live
  pages, and the real edit form.

## Saved mix page -> SubMixes app (2026.12.29.3)
- Contract with the SubMixes app (repo SubMixes, `MixesDBSaveListener`):
  `POST http://127.0.0.1:47826/mixesdb-saved?page=<wgArticleId>`, answer `{"known":true|false}`. The
  app only answers the origins `https://www.mixesdb.com` and `https://mixesdb.com`. Change port, path
  or parameter on both sides or not at all.
- Opt-in per browser: the app's links end in `mdbSubMixes=1` (hash), remembered in localStorage
  `mdbSubMixesCallback`. Never send without it: Chrome shows a permission question (local network
  access) for the first such request, and users without the app must not see it.
- The hash is removed only when it stands alone. Behind the app's Merge link the Tracklist Importer
  still reads the rest of it.
- No `submixes://` link: it would put the app in front of the browser after every save.
- Own flag `mdbSubMixesSaved`, not `mdbPastePlayerSaved`: that one is only written by the paste run
  and means "go Next". Same proof of a save (same page, newer `wgCurRevisionId`).
- Tested 2026-12-29 in a headless Chrome (own profile, script injected at document-start) on a live
  mix page with a fake `#editform`: no mark -> nothing written; preview -> nothing; same revision ->
  nothing sent; newer revision -> the app (simulator) read the page again; reload -> nothing; app
  not running or permission missing -> one log line. Not tested: a real save, Tampermonkey,
  Firefox, Safari.

## Resizable text box (2026.12.30.1)
- WikiEditor sets `resize: none; height: 100%` on `#wpTextbox1` and a fixed inline height on its
  wrapper `.wikiEditor-ui-text`; its own drag bar (`.ext-WikiEditor-ResizingDragBar-ns`) is
  `display: none` on the site. So the CSS alone is not enough: the text box would overflow the
  wrapper, hence the `ResizeObserver`.
- Don't set the wrapper to `height: auto` instead: the text box then starts at 40 px (checked live).
- The site's `.mixesdb-category-check-overlay` lies over the text box. It has
  `pointer-events: none` and follows the height by itself.
- Tested 2026-12-30 on a live edit page (CSS and observer injected, no save): a real mouse drag of
  the corner took text box and wrapper from 300 to 500 px. Not tested: the installed script.

## Higher text box, toolbar button (2026.12.30.2)
- WikiEditor's `resizingdragbar` module measures `#wpTextbox1` once and writes the height on
  `.wikiEditor-ui-text`. `raiseTextBox()` waits for that inline height, then adds 250 px. Earlier it
  would be overwritten.
- The toolbar button uses `convertCues()` like the Tracklist Editor button, but NOT
  `showInEditor()`: that one is for `#tlEditor-textarea`. Here `execCommand( "insertText" )`, so Cmd+Z
  works and `input` fires (sync with the Tracklist Editor).
- `findTracklistSection()` is a copy of `tlImporter_findTracklistSection()` in
  `shared/tracklist_importer/merge_core.js`. Change both.
- Registered after `ext.mixesdb.wiki-editor-custom-toolbar`, like in Paste Player URLs.
- Tested 2026-12-30 on a local mock page (fake `mw` and toolbar): 450 -> 700 px, only the section's cues
  changed, undo, notes without a section / without cues. Not tested: the real edit form.

## Second toolbar row (2026.12.31.1)
- `#userscriptsToolbarRow` holds the toolbar buttons of ALL our userscripts (user request). New
  toolbar buttons go there, not into the site's row.
- `moveToUserscriptsRow()` exists twice, here and in `Paste_Player_URLs/script.user.js` (neither
  loads shared files). Change both. Whichever script runs first creates the row; the fixed
  `position` sets the order: 1 Paste player URL, 2 [mm] > [h:m:s], 3 {{Subfader IDs/}}.
- The buttons are added by WikiEditor and then moved, which keeps their click handlers and `rel`
  (`PASTE_BUTTON` still finds the paste button).
- The row's CSS sits in the same function (2026.12.31.2). The site makes labels behind
  `.fa-nothing.has-label` bold and 1.3em; the row resets that.
- The id must not start with `mdb`: `onUrlChange()` in `shared/global.js` removes such elements.
- Tested 2026-12-31 on a live edit page (row and buttons injected by hand, nothing saved): order,
  insert, cursor, undo. Not tested: the installed scripts.

## Dark mode (2027.01.01.1)
- `DARK_CSS` in `script.user.js`, inline at `document-start` (no white flash), all inside
  `@media screen and (prefers-color-scheme: dark)`. Colors only via the `--mdb-*` variables.
- The site's skin is `mixesdbbook` (MonoBook based); its colors come from `site.styles` and
  `skins.monobook.styles` (`load.php?...&only=styles`). Look there for a missed element.
- Tested 2027-01-01 logged out through a local proxy that injected the CSS: mix, category, search,
  view source, standalone Tracklist Editor. Not tested: logged-in edit form (WikiEditor toolbar),
  diffs, preferences, notifications, the installed script.
- Any general `textarea` / `pre` rule here also hits the Tracklist Importer's Diff block, whose
  visible text is a `<pre>` behind a see-through textarea (2027.01.01.6: both boxes looked empty).

## Dark mode option "Darker content" (2027.01.01.18)
- localStorage `mdbDarkSwap`, attribute `data-mdb-dark-swap` on `<html>`, link `#t-mdbDarkSwap`
  in `#p-tb`. A page link, not a Tampermonkey menu entry: `GM_registerMenuCommand` needs a
  `@grant`, and the script must stay `@grant none` (page's `mw`). Not tested on the live site.
- White flash on page load (2027-01-01): not the script's CSS. Fixed in Tampermonkey with
  "Content-Script-API" = "UserScripts-API Dynamic" (under "Sicherheit" in the German UI; there is
  no "Inject Mode" in the user's version).

## Player artwork in dark mode (2027.01.01.27)
- The script also matches `w.soundcloud.com/player/*` and `hearthis.at/embed/*` (so no
  `@noframes`; the early return at the top replaces it). It only re-inverts the artwork there.
- The artwork filter is the exact reverse of the iframe's `invert(.88)`. Change both together.
