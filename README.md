# Mixes userscripts

> **For private use only.** This repo is public only so the scripts can load their shared
> files by plain URL, without access tokens. No support, no guarantees.

Userscripts for mix related websites. They change the look and behaviour of sites like SoundCloud, hearthis.at and TrackId.net, e.g. by adding copy-paste-ready tracklists in wiki syntax for MixesDB.

## The scripts

Each folder holds one userscript and a README describing its features.

| Script | Update | Runs on | What it does |
| --- | --- | --- | --- |
| [SoundCloud](SoundCloud/) | [2026.11.18.2](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/SoundCloud/script.user.js) | soundcloud.com | Page Creator, tracklist from the description, toolkit, artwork, list filters |
| [TrackId.net](TrackId.net/) | [2026.11.19.1](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/TrackId.net/script.user.js) | trackid.net, mixesdb.com | Tracklist in wiki syntax, Page Creator, player embed, integration marker, TID links under MixesDB players |
| [hearthis.at](hearthis.at/) | [2026.11.18.5](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/hearthis.at/script.user.js) | hearthis.at | Page Creator, tracklist from the description, toolkit for both player URL variants |
| [Paste player URLs](Paste_player_URLs/) | [2026.11.28.2](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/Paste_player_URLs/script.user.js) | mixesdb.com | Edit toolbar button that puts player URLs from the clipboard into `{{Player}}` and saves |

The Update link opens the raw script, which your userscript manager offers to install or update.
The number is the script's current `@version`.

Shared across the site scripts, in [shared/](shared/): the [toolkit](shared/toolkit/), the
[tracklist box](shared/tracklist_editor/), the [Page Creator](shared/page_creator/), the
[tracklist importer](shared/tracklist_importer/) and the [MixesDB modal](shared/mixesdb_modal/).

[Tracklist_Cue_Switcher/](Tracklist_Cue_Switcher/) only holds `script.funcs.js`, which the
TrackId.net script loads. The Tracklist Cue Switcher userscript itself is not part of this repo.

## Origin

This repo is not a fork of the official MixesDB userscripts in
[mixesdb/userscripts](https://github.com/mixesdb/userscripts) and is developed independently.
It started from three scripts copied from there: "SoundCloud (by MixesDB)",
"TrackId.net (by MixesDB)" and "hearthis.at (by MixesDB)". Your userscript manager treats the
ones from here as different scripts, so if you have the "(by MixesDB)" copies installed,
uninstall them – otherwise both run on the same page.

The Page Creator and the tracklist importer need the
[MixesDB Userscripts Helper](https://github.com/mixesdb/userscripts/tree/main/MixesDB_Userscripts_Helper/)
on mixesdb.com, which is installed from the official repo.