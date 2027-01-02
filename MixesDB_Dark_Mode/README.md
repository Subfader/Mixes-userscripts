# MixesDB Dark Mode

Turns MixesDB dark along with the system appearance.

- **Runs on:** mixesdb.com/w/*, the [standalone Tracklist Editor](https://www.mixesdb.com/tools/tracklist_editor/), and the
  hearthis.at and SoundCloud players on MixesDB
- **Install:** [script.user.js](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB_Dark_Mode/script.user.js)
- **Shared features:** none

## Features

### Dark mode

When macOS (or the browser) is set to the dark appearance, MixesDB turns dark too: pages, search,
editor, "Show changes", the Tracklist Importer's Diff block and Tracklist Editor, with colors after macOS dark mode, without light frames around images; changed lines in diffs are tinted instead of framed. It switches along with the system,
also with "Auto".
While the system is dark, a link in the sidebar's tools box shows the mode and steps through them on click:

- **Dark mode: Darker** (default) – the content is darker than what surrounds it
- **Dark mode: Lighter** – the content is lighter than what surrounds it
- **Dark mode: Off** – MixesDB stays light

The icons next to the title of a mix page are dimmed and light up when you hover them.
The text in the edit box is yellow. hearthis.at and SoundCloud players are turned dark (their artwork keeps its colors)
too; other embedded players are only dimmed a little.

If pages flash white while loading, see [No white flash in dark mode](../README.md#no-white-flash-in-dark-mode).

## Known limitations

- Dark mode cannot be turned on while the system is light.
