# Tracklist Cue Switcher – working notes

See the root CLAUDE.md for the shared `script.funcs.js` (also `@require`d by TrackId.net) and
why the MM:SS -> H:MM:SS conversion lives in `script.user.js`.

## Hidden "Tracklist format" dropdown (2026.12.07.1)
- `.mixesdb-format-picker` is MixesDB's own `<select aria-label="Tracklist format">` (clock /
  minutes / cue sheet / original) in the `div.mw-heading2` of the Tracklist heading on mix pages,
  built by the site's JS after load. Hidden here because switching cue formats is this script's
  job (user request; it was in the MixesDB script for one day, 2026.12.06.3 - .4).
- Inline `<style id="mdb-cue-switcher-hide-format-picker">` right after the `loadRawCss()`
  call, NOT in `script.css`: `loadRawCss()` fetches from GitHub after page load, so the dropdown
  could show for a moment. No `cacheVersion` bump needed for it.
- `!important` is required: the site's `.mixesdb-format-picker { display: inline-block }` has the
  same specificity, and stylesheets the site adds later would win. The rule was checked live on
  a mix page on 2026-12-06 (computed `display: none`, 0 × 0 px), logged out.
