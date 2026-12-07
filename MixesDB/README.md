# MixesDB

Tweaks for MixesDB itself.

- **Runs on:** mixesdb.com/w/* – every page (patrol link), the search results page, and mix pages and their edit pages
  reached by a search from the [hearthis.at Upload Helper](../hearthis.at_Upload_Helper/)
- **Install:** [script.user.js](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB/script.user.js)
  – the paste also needs [Paste player URLs](../Paste_player_URLs/)
- **Shared features:** none

## Features

### Hidden "Mark as patrolled" link

The "[Mark as patrolled]" link that MediaWiki shows to patrollers under new pages and on diffs
is hidden.

### Wider search results

On the search results page the box of quick links next to the results is hidden, and the
results use the full width of the page instead of a narrow column.

### Paste player URL on an exact search match

The [hearthis.at Upload Helper](../hearthis.at_Upload_Helper/)'s "Add player URL to MixesDB"
(and Previous / Next in its popup) copies the player URL and searches the track's title. When
MixesDB has a page with exactly that title, the search opens it directly – and then this script
carries on by itself:

1. clicks **Edit**
2. waits for the **Paste player URL** button of [Paste player URLs](../Paste_player_URLs/), then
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

## Known limitations

- Pages can't be marked as patrolled while the script is on; to patrol, disable the script.
- The quick links are hidden completely; to use them, disable the script.
- The paste saves the page without asking. To check first, disable the MixesDB script, or copy
  something else before the search.
- "Exactly that title" is MediaWiki's "Go" match, which also ignores differences in upper and
  lower case.
- A single search result is not always the right mix: it is only the one page the search
  found. Leave "Edit directly if only 1 search result" off to check those by hand.
- **Next ›** copies the next player URL without a click. Chrome allows that while the popup is
  in front; where the browser refuses, the next track stops at the clipboard check (nothing
  wrong is saved).
