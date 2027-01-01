# MixesDB dark mode

Turns MixesDB dark along with the system appearance.

- **Runs on:** mixesdb.com/w/*, the [standalone Tracklist Editor](https://www.mixesdb.com/tools/tracklist_editor/), and the
  hearthis.at and SoundCloud players on MixesDB
- **Install:** [script.user.js](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB_dark_mode/script.user.js)
- **Shared features:** none

## Features

### Dark mode

When macOS (or the browser) is set to the dark appearance, MixesDB turns dark too: pages, search,
editor, "Show changes", the Tracklist Importer's Diff block and Tracklist Editor, with colors after macOS dark mode, without light frames around images; changed lines in diffs are tinted instead of framed. It switches along with the system,
also with "Auto".
While the page is dark, the link "Dark mode: Darker" in the sidebar's tools box swaps the two greys, so the
content is darker than what surrounds it ("Dark mode: Lighter" switches back). The text in the edit box is yellow. hearthis.at and SoundCloud players are turned dark (their artwork keeps its colors)
too; other embedded players are only dimmed a little.

If pages flash white while loading, see [No white flash in dark mode](../README.md#no-white-flash-in-dark-mode).

## Known limitations

- There is no switch of its own for dark and light; it follows the system.
