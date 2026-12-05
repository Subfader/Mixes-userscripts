# MixesDB

Tweaks for MixesDB itself.

- **Runs on:** mixesdb.com/w/* – the search results page, and mix pages and their edit pages
  reached by a search from the [hearthis.at Upload Helper](../hearthis.at_Upload_Helper/)
- **Install:** [script.user.js](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB/script.user.js)
  – the paste also needs [Paste player URLs](../Paste_player_URLs/)
- **Shared features:** none

## Features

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

It only does this if the clipboard still holds that same player URL; otherwise a note says so and
nothing is changed. Searches typed on MixesDB itself are never pasted, only the ones from the
Upload Helper. A page opened in a background tab waits until you switch to it.

## Known limitations

- The quick links are hidden completely; to use them, disable the script.
- The paste saves the page without asking. To check first, disable the MixesDB script, or copy
  something else before the search.
- "Exactly that title" is MediaWiki's "Go" match, which also ignores differences in upper and
  lower case.
