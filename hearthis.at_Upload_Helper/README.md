# hearthis.at Upload Helper

Helps with uploading mixes to hearthis.at and getting their player URLs onto MixesDB: upload form
defaults, the MixesDB status of every track, and a MixesDB popup to add the missing ones.

- **Runs on:** hearthis.at – all pages (the site navigates via AJAX); mixesdb.com – only inside
  the MixesDB popup window this script opens
- **Install:** [script.user.js](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/hearthis.at_Upload_Helper/script.user.js)

Runs next to the [hearthis.at](../hearthis.at/) script; the two do not depend on each other.
The "Add" link works best with [Paste Player URLs](../Paste_Player_URLs/) installed on MixesDB.

## Features

### Upload form defaults

Switches **"Privat – für andere nicht sichtbar"** off and sets **"MP3-Bitrate zum Abspielen"** to
**"Original-MP3 ohne Umwandlung abspielen"** (value `999`). Works for every track form (also
several uploads at once); each field is set only once, so manual changes stick.

### No auto-play of the next track

When a track ends, the next/related track no longer starts automatically. The "Next sound"
button still works.

### ⌘+Click opens a new tab

⌘+Click on a link opens it in a new tab again (the site swallowed it and loaded the page in the
same tab).

### Upload link in the same tab

The header's "Upload" link opens in the same tab instead of a new one.

### MixesDB status on player pages

Below the title, the same MixesDB status pill as in the track lists: green **"Player is used on
MixesDB"** or orange **"Add player URL to MixesDB"**. The "Add" link copies the player URL in its
short form (`https://hearthis.at/<track ID>/`, not `/<user>/<track-name>/`) to the clipboard and uses MixesDB's "Go" search, so an existing page with exactly that title opens
directly; otherwise the search results show. With the [MixesDB](../MixesDB/) and
[Paste Player URLs](../Paste_Player_URLs/) scripts installed, an exact match goes on by itself:
the editor opens, the copied player URL is pasted and saved, and in the popup **Next ›** follows
1 s later (see
[Paste player URL on an exact search match](../MixesDB/#paste-player-url-on-an-exact-search-match)).

### MixesDB status in track lists

The action bar of every track (Like, Edit, Download, ...) on profile pages etc. starts with its
MixesDB status as a coloured pill:

- **"Player is used on MixesDB"** (green): links the MixesDB page; the tooltip names the page(s).
- **"Add player URL to MixesDB"** (orange): title search in the MixesDB popup + player URL
  copied, as on player pages.
- The check works like the MixesDB toolkit: both URL forms (`/<user>/<permalink>/` and the
  numeric `/<id>/`) via the player search, then the page texts for hand-written mirror URLs.
- Only tracks near the visible area are checked (MixesDB answers "Too many requests" for a whole
  profile at once). **"Used" results are kept for good** (in the browser's storage for
  hearthis.at, the newest 5000 tracks), so a green track is never asked again, not even after a
  reload; the tooltip says since when. "Not used" results are kept for 5 minutes only. After an
  "Add" click the track is checked again when you come back to the tab.

### MixesDB popup

The "Add" link opens MixesDB in a popup window centred over the hearthis.at page (80% width, 90%
height) instead of a new tab. You are logged in there and can edit and paste the player URL.
Meanwhile the hearthis.at page is dimmed.

- **ESC** (in the popup or on the hearthis.at page) or a click on the dark backdrop closes it; on
  MixesDB edit pages ESC does nothing, so unsaved text is not lost.
- Opening a link from the popup in a new tab (⌘/Ctrl+Click, middle click) opens it as a
  background tab in the main window and the popup stays in front.
- A ⌘+Click on the dimmed page does not close it. Another "Add" click reuses the open popup.
  ⌘+Click on "Add" still opens a new tab, and so does a blocked popup.
- Closing the popup checks the MixesDB status of every track shown in it again.

### Previous / Next in the popup

A bar on top of the popup: **‹ Previous** / **Next ›** (or the **← / →** keys, not in text fields
or on edit pages) jump to the nearest track on the hearthis.at page (before/after the current
one, in page order) that is **not on MixesDB** yet. The click copies that track's player URL and
searches its title, like "Add" did. Tracks further down that were not checked yet are checked on
the way; a button is faded while it searches and greyed out when there is no such track. The
middle shows the current track's title, which opens its hearthis.at player page in a new tab,
with its length behind it as `(H:MM:SS)`, and **Copy player URL** (copies it again).

On the right, two options (both need the [MixesDB](../MixesDB/) script and are remembered for
the popup):

- **"Auto go to next"** (on by default): after the automatic paste is saved, **Next ›** follows
  1 s later (see
  [Paste player URL on an exact search match](../MixesDB/#paste-player-url-on-an-exact-search-match)).
  Untick it to stop after the save; ticking it again on the saved page goes on at once.
- **"Edit directly if only 1 search result"** (off by default): when a search has no exact title
  match but finds exactly one mix page, that page opens and the player URL is pasted there (see
  [Paste player URL on a single search result](../MixesDB/#paste-player-url-on-a-single-search-result)).
  Ticking it on the results of such a search opens the single result right away.

### Hide players used on MixesDB

A checkbox on top of the first track list of the page (on profiles below the genre filter). On,
every track whose player is already on MixesDB disappears from the lists, so only the ones still
to add are left; the number of hidden tracks shows next to it. Tracks not checked yet are checked
as they scroll into view, and the site loads more tracks as the list gets shorter. The setting is
remembered (all pages and tabs). The player page's own track is never hidden.

### No promotion button

The **"Mehr Hörer erreichen"** (paid promotion) button in the action bars is hidden.

## Known limitations

- A green status can be wrong if the MixesDB page was deleted since: "used" results are never
  checked again. Clear the cache in the browser console on hearthis.at:
  `localStorage.removeItem('htHelperMixesdbUsed')`.
- Without Tampermonkey's `GM_openInTab` (other userscript managers) a new tab from the popup puts
  the popup behind the main window; the next click on the dimmed hearthis.at page brings it back
  instead of closing it (the hint says so).
