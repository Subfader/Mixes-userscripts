# MixesDB Dark Mode – working notes

- Split off the MixesDB script on 2027-01-01 (user request). No `@require`, `@grant none`,
  CSS inline at `document-start`. Version numbers 2027.01.01.1-.31 below are the MixesDB script's.
- Also styles elements of the MixesDB script (`#userscriptsToolbarRow`) and the Tracklist Importer.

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

## Modes Darker / Lighter / Off (2027.01.01.2)
- localStorage `mdbDarkMode`, link `#t-mdbDarkMode` in `#p-tb`. Darker = attribute
  `data-mdb-dark-darker` on `<html>` (the former "Darker content"); Off = dark `<style>` disabled.
- A page link, not a Tampermonkey menu entry: `GM_registerMenuCommand` needs a `@grant`, and the
  script must stay `@grant none` (page's `mw`).
- Player frames cannot read the wiki's localStorage: they ask with `postMessage` and only
  re-invert the artwork when told dark is on. Not tested on the live site.
- White flash on page load (2027-01-01): not the script's CSS. Fixed in Tampermonkey with
  "Content-Script-API" = "UserScripts-API Dynamic" (under "Sicherheit" in the German UI; there is
  no "Inject Mode" in the user's version).

## Player artwork in dark mode (2027.01.01.27)
- The script also matches `w.soundcloud.com/player/*` and `hearthis.at/embed/*` (so no
  `@noframes`; the early return at the top replaces it). It only re-inverts the artwork there.
- The artwork filter is the exact reverse of the iframe's `invert(.88)`. Change both together.
