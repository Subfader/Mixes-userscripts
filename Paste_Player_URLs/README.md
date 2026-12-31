# Paste Player URLs

Puts player URLs from the clipboard into a page's `{{Player}}` template on MixesDB and saves the
page, with one click in the edit toolbar.

- **Runs on:** mixesdb.com – edit pages (`action=edit` and `action=submit`) and the search page
- **Install:** [script.user.js](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/Paste_Player_URLs/script.user.js)

## Features

### Paste button in the edit toolbar

A **"Paste player URL"** button sits in a second row of the edit toolbar, together with the
toolbar buttons of the [MixesDB](../MixesDB/) script. A click reads the clipboard and puts every http(s) URL in it into the `{{Player}}` template. URLs that are
already in the template are skipped. The browser asks for clipboard permission on first use.

### Where the new URL goes

- **No template yet:** creates `{{Player\n |URL\n}}` below the File details table (before the
  next heading; without File details before the first heading).
- **Single player or empty `{{Player|}}`:** the new URL goes on top, and the template switches to
  the multi-line `mode=mirrors` form.
- **`mode=mirrors`:** the new URL is added as the first line.
- **`mode=multi`:** asks which version the URL mirrors. The URL is added above that version with
  the same title, and both titles get a platform tag, e.g. `Version 2 (HT)` / `Version 2 (SC)`.
  `+` adds it as a new version at the end instead.

### Apple Podcasts stays first

A new URL goes below the Apple Podcasts lines at the top of the template, not above them. In
`mode=multi` it goes below the chosen version when that version is Apple Podcasts. A pasted
Apple Podcasts URL itself still goes on top.

### Numbered player lines

A template written with numbered lines (`|1=URL`, `|2=URL`) keeps them, renumbered in the new
order. A URL with `=` in it (Apple Podcasts `…?i=1000471065615`) always gets numbered lines:
without the number, MediaWiki would not read the line as a URL.

### Unnamed player title

A single player can carry its title without a name: `{{Player|URL|same}}`. As soon as a second
URL is added, MediaWiki would read that title as the second player's URL. So the title gets the
name of its player's new position, right behind its URL: with the new URL on top,
`|URL|same` becomes `|URL|t2=same`. Titles that already have a name are left as they are.

### Saving right away

The page is saved right after the URL went in. The script clicks the real save button, so the
site's own save checks still run. Nothing is saved when no URL was added or the `mode=multi`
question was cancelled.

### Edit links on search results

On the search page, the pencil (edit) icon in front of a result opens the edit page in the same
tab instead of a new one. ⌘+Click still opens a new tab.

## Known limitations

- Only the first `{{Player}}` on the page is changed.
- Titles in `mode=multi` (`t1=`, `t2=` …) stay with their line and are not renumbered. MixesDB's
  player reads them per line; this was checked with unnumbered lines only.
- Saves without an edit summary.
