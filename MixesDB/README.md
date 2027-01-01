# MixesDB

Tweaks for MixesDB itself.

- **Runs on:** mixesdb.com/w/* – every page (patrol link), the search results page, edit pages (text box, toolbar, Tracklist Editor),
  the [standalone Tracklist Editor](https://www.mixesdb.com/tools/tracklist_editor/), and mix pages and their edit pages reached by a search from the
  [hearthis.at Upload Helper](../hearthis.at_Upload_Helper/)
- **Install:** [script.user.js](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB/script.user.js)
  – the paste also needs [Paste Player URLs](../Paste_Player_URLs/)
- **Shared features:** none

## Features

### Dark mode

When macOS (or the browser) is set to the dark appearance, MixesDB turns dark too: pages, search,
editor, "Show changes", the Tracklist Importer's Diff block and Tracklist Editor, with colors after macOS dark mode, without light frames around images; changed lines in diffs are tinted instead of framed. It switches along with the system,
also with "Auto". There is no switch of its own for dark and light.
While the page is dark, the link "Dark mode: Darker" in the sidebar's tools box swaps the two greys, so the
content is darker than what surrounds it ("Dark mode: Lighter" switches back). The text in the edit box is yellow. hearthis.at and SoundCloud players are turned dark (their artwork keeps its colors)
too; other embedded players are only dimmed a little.

If pages flash white while loading in dark mode: in Tampermonkey's settings, under "Security", set
"Content Script API" to "UserScripts API Dynamic" (needs the config mode for advanced users).

### Hidden footer icon

The "Powered by MediaWiki" icon at the bottom of every wiki page is hidden.

### Hidden "Mark as patrolled" link

The "[Mark as patrolled]" link that MediaWiki shows to patrollers under new pages and on diffs
is hidden.

### Smaller monospace text

Tracklists, the edit text box, the search fields, diffs and all other monospace text are shown in 11px.

### Wider search results

On the search results page the box of quick links next to the results is hidden, and the
results use the full width of the page instead of a narrow column.

### Highlighted search words

The searched words are highlighted in the result titles and text snippets, neighbouring words
as one mark. A page you open from the results (also in a new tab or by middle click) has them
highlighted too, until you reload it. Filter options such as `incategory:"…"` and excluded words (`-word`) are not.

### Resizable text box

On edit pages the text box starts 250px higher than usual. Drag the bottom right corner of the text box to make it taller or
smaller. The height is not remembered.

### Minutes to h:m:s in the Tracklist Editor

On edit pages and standalone, the Tracklist Editor gets a **[mm] > [h:m:s]** button, right before its own
**[h:m:s] > [m]** button. It turns minute cues into clock times, in one format for the whole
tracklist:

| Before | After | If other cues have seconds, like `[1:04:30]` |
| --- | --- | --- |
| `[06]`, `[006]` | `[0:06]` | `[0:06:00]` |
| `[155]` | `[2:35]` | `[2:35:00]` |
| `[12?]` | `[2:0?]` | `[2:0?:??]` |
| `[??]` | `[0:??]` or `[?:??]` | `[0:??:??]` or `[?:??:??]` |

Seconds are only written when the tracklist has real ones. If all of them are `00`, they are
removed: `[2:35:00]` becomes `[2:35]`. In a tracklist with real seconds and no cue at 60 minutes or
later, minute cues become `[MM:SS]`.

An unknown cue gets its hour from the cues around it if both are in the same hour, else the hour
is a `?` too.

Only the cues at the start of the rows change; labels like `[303]` and everything else stay as they
are. The Tracklist Editor's **Undo** button takes it back.

After the click the whole tracklist is selected, ready to copy – also when there was nothing to
convert.

### Second toolbar row

On edit pages, the toolbar above the text box gets a second row for the buttons of our userscripts:
**Paste player URL** (from [Paste Player URLs](../Paste_Player_URLs/), if installed),
**[mm] > [h:m:s]** and **{{Subfader IDs/}}**.

### Subfader IDs button

The **{{Subfader IDs/}}** button inserts exactly that text at the cursor. The cursor then stands
behind the `/`, ready for the name. Selected text is taken as the name and put behind the `/`, e.g.
`{{Subfader IDs/Shake Your Body}}`. Cmd+Z / Ctrl+Z takes it back.

### Minutes to h:m:s in the toolbar

On edit pages of mixes, the second toolbar row gets the same **[mm] > [h:m:s]** button. It
converts the cues right in the page text, but only in the `== Tracklist ==` section. Cmd+Z / Ctrl+Z
in the text box takes it back.

### Repaired quotes in the Tracklist Editor

The Tracklist Editor breaks the quotes of unknown tracks with something quoted in brackets. On edit
pages and standalone, every result is checked and repaired before it shows up, whichever button
was used:

| | |
| --- | --- |
| Your row | `''? ("Beautiful") [Label]''` |
| Tracklist Editor alone | `''? ("Beautiful') [Label] '")` |
| With this script | `''? ("Beautiful") [Label]''` |

Rows that were saved broken are repaired too: run **Standard** on them.

Quotes in the titles of normal tracks still become single ones, as the Tracklist Editor wants them:
`Track ("Beautiful" Mix)` to `Track ('Beautiful' Mix)`. Only a row in italics that would end in
three single quotes keeps its double ones, because three mean bold: `''Artist - "Track"''`.

### Paste player URL on an exact search match

The [hearthis.at Upload Helper](../hearthis.at_Upload_Helper/)'s "Add player URL to MixesDB"
(and Previous / Next in its popup) copies the player URL and searches the track's title. When
MixesDB has a page with exactly that title, the search opens it directly – and then this script
carries on by itself:

1. clicks **Edit**
2. waits for the **Paste player URL** button of [Paste Player URLs](../Paste_Player_URLs/), then
   300 ms more
3. clicks it, which adds the URL to `{{Player}}` and saves the page
4. 1 s after the saved page shows, clicks **Next ›** in the Upload Helper's popup bar (once it
   has found the next track) – only while **"Auto go to next"** is ticked in that bar (on by
   default)

So in the popup it works through the tracks one after another. The run stops at the first track
whose title has no exact match (the search results show – unless the next feature takes over),
at the last track, when you untick "Auto go to next", or when you close the popup. Ticking
"Auto go to next" again on a page that was just saved goes on to Next right away.

It only pastes if the clipboard still holds that same player URL; otherwise a note says so and
nothing is changed. Pages in [Category:Fake](https://www.mixesdb.com/w/Category:Fake) or
[Category:Repeat](https://www.mixesdb.com/w/Category:Repeat) are never pasted into either (a
note says so). Searches typed on MixesDB itself are never pasted, only the ones from the Upload
Helper. A page opened in a background tab waits until you switch to it.

### Paste player URL on a single search result

With **"Edit directly if only 1 search result"** ticked in the bar of the Upload Helper's popup,
a search from the Upload Helper that has no exact title match but finds exactly **one mix page**
opens that page, and everything goes on as on an exact match (Edit, Paste player URL, save,
Next). The same checks apply (clipboard, Fake/Repeat). Off by default; the setting is remembered.
Ticking it while such a search's results show opens the single result right away.

### Saved pages update the SubMixes app

For users of the SubMixes app on the Mac: when you save a mix page, the app reads that page's
tracklist again right away. It stays in the background, and the mix doesn't have to be open there.

It starts working once you have opened a MixesDB page from the app (**On MixesDB**, **Edit** or
**History**) in this browser. After the first save Chrome asks once whether mixesdb.com may access
other apps on this device: allow it. Without the app nothing is sent and nothing is asked.

## Known limitations

- Only a SubMixes app running on the same Mac hears about a saved page, not one on an iPhone.
  Safari may block the connection to the app.
- Pages can't be marked as patrolled while the script is on; to patrol, disable the script.
- The quick links are hidden completely; to use them, disable the script.
- The Tracklist Editor's own **[h:m:s] > [m]** button reads `[2:35]` as 2 minutes 35 seconds and
  turns it into `[03]`. To get the minutes back, use **Undo**.
- In a tracklist with real seconds, **[mm] > [h:m:s]** leaves cues already written as `[MM:SS]` as
  they are, also next to `[H:MM:SS]`.
- The quote repair changes nothing else, so the Tracklist Editor still capitalizes such rows.
- In a row that was saved broken with several quoted parts, some quotes can stay single.
- For mixes of 10 hours or more, **[mm] > [h:m:s]** always writes the seconds, because `[10:05]`
  would be read as 10 minutes 5 seconds.
- The paste saves the page without asking. To check first, disable the MixesDB script, or copy
  something else before the search.
- "Exactly that title" is MediaWiki's "Go" match, which also ignores differences in upper and
  lower case.
- A single search result is not always the right mix: it is only the one page the search
  found. Leave "Edit directly if only 1 search result" off to check those by hand.
- **Next ›** copies the next player URL without a click. Chrome allows that while the popup is
  in front; where the browser refuses, the next track stops at the clipboard check (nothing
  wrong is saved).
