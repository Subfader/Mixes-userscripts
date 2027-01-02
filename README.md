# Mixes userscripts

> **For private use only.** This repo is public only so the scripts can load their shared
> files by plain URL, without access tokens. No support, no guarantees.

Userscripts for mix related websites. They change the look and behaviour of sites like SoundCloud, hearthis.at and TrackId.net, e.g. by adding copy-paste-ready tracklists in wiki syntax for MixesDB.

## The scripts

Each folder holds one userscript and a README describing its features.

| Script | Update | Runs on | What it does |
| --- | --- | --- | --- |
| [SoundCloud](SoundCloud/) | [2026.11.30.1](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/SoundCloud/script.user.js) | soundcloud.com | Page Creator, tracklist, toolkit |
| [TrackId.net](TrackId.net/) | [2026.12.30.7](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/TrackId.net/script.user.js) | trackid.net, mixesdb.com | Wiki tracklist, Page Creator |
| [hearthis.at](hearthis.at/) | [2026.11.30.1](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/hearthis.at/script.user.js) | hearthis.at | Page Creator, tracklist, toolkit |
| [hearthis.at Embed](hearthis.at_Embed/) | [2026.12.20.1](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/hearthis.at_Embed/script.user.js) | hearthis.at embedded players, on any website | Hides the pause overlay |
| [Paste Player URLs](Paste_Player_URLs/) | [2026.12.31.2](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/Paste_Player_URLs/script.user.js) | mixesdb.com | Pastes player URLs from the clipboard |
| [hearthis.at Upload Helper](hearthis.at_Upload_Helper/) | [2026.12.06.3](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/hearthis.at_Upload_Helper/script.user.js) | hearthis.at, mixesdb.com (popup) | Upload defaults, MixesDB status of tracks |
| [Tracklist Cue Switcher](Tracklist_Cue_Switcher/) | [2026.12.07.1](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/Tracklist_Cue_Switcher/script.user.js) | mixesdb.com | Switches cue formats |
| [MixesDB Userscripts Helper](MixesDB_Userscripts_Helper/) | [2026.12.31.1](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB_Userscripts_Helper/script.user.js) | mixesdb.com | Edit form helper, tracklist merge |
| [MixesDB](MixesDB/) | [2027.01.02.8](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB/script.user.js) | mixesdb.com | Edit, search and page tweaks |
| [MixesDB Dark Mode](MixesDB_Dark_Mode/) | [2027.01.02.1](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB_Dark_Mode/script.user.js) | mixesdb.com | Dark mode; dimmed title icons; [stop the white flash](#no-white-flash-in-dark-mode) |

The Update link opens the raw script, which your userscript manager offers to install or update.
The number is the script's current `@version`.

Shared across the site scripts, in [shared/](shared/): the [toolkit](shared/toolkit/), the
[tracklist box](shared/tracklist_editor/), the [Page Creator](shared/page_creator/), the
[tracklist importer](shared/tracklist_importer/) and the [MixesDB modal](shared/mixesdb_modal/).

The cue conversion in `Tracklist_Cue_Switcher/script.funcs.js` is shared: the Tracklist Cue
Switcher uses it on mixesdb.com, the TrackId.net script for its **Switch cue format** button.

## No white flash in dark mode

If pages flash white while loading with [MixesDB Dark Mode](MixesDB_Dark_Mode/), change this in Tampermonkey:

1. Dashboard, tab **Settings**: set **Config mode** to **Advanced**.
2. Section **Security**: set **Content Script API** to **UserScripts API Dynamic**
   (German: "Sicherheit" > "Content-Script-API" > "UserScripts-API Dynamic").
3. Save and reload MixesDB.

## Origin

This repo is not a fork of the official MixesDB userscripts in
[mixesdb/userscripts](https://github.com/mixesdb/userscripts) and is developed independently.
Your userscript manager treats the ones from here as different scripts, so if you have the
"(by MixesDB)" copies installed, uninstall them – otherwise both run on the same page.

The Page Creator and the tracklist importer need the
[MixesDB Userscripts Helper](MixesDB_Userscripts_Helper/) on mixesdb.com. It is in this repo
since 2026-12-13 – uninstall the "(by MixesDB)" copy, or both run on every MixesDB page.