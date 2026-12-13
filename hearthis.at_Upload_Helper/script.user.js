// ==UserScript==
// @name         hearthis.at Upload Helper (by Subfader)
// @namespace    https://github.com/Subfader/Mixes-userscripts
// @author       Subfader
// @version      2026.12.06.3
// @description  hearthis.at: no auto-play of the next track, ⌘+Click opens links in a new tab again, header "Upload" link in the same tab, upload form defaults (Privat off, original MP3 playback), the MixesDB status of the track (used / "Add player URL to MixesDB", which opens MixesDB in a popup window with Previous/Next to the neighbouring tracks not on MixesDB and the options "Auto go to next" and "Edit directly if only 1 search result") below the title on player pages and in the action bar of track lists, an option to hide the tracks already on MixesDB, and no "Mehr Hörer erreichen" button.
// @homepageURL  https://www.mixesdb.com/w/Help:MixesDB_userscripts
// @supportURL   https://discord.com/channels/1258107262833262603/1261652394799005858
// @updateURL    https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/hearthis.at_Upload_Helper/script.user.js
// @downloadURL  https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/hearthis.at_Upload_Helper/script.user.js
// @match        https://hearthis.at/*
// @match        https://www.mixesdb.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=hearthis.at
// @noframes
// @grant        GM_openInTab
// @grant        unsafeWindow
// @sandbox      JavaScript
// @run-at       document-start
// ==/UserScript==

// Runs on the whole site because hearthis.at navigates via AJAX
// (window.loadAjaxUrl): the upload page, the profile page shown after saving
// and the player pages can all appear without a full page load, so a narrower
// @match would miss them.
//
// mixesdb.com is matched only for the MixesDB popup window (see "MixesDB
// popup" below): in that window, ESC closes it. On every other MixesDB page
// the script returns at once.

( () => {
    'use strict';

    /*
     * The page's own window
     *
     * The script needs one @grant (GM_openInTab, see "A link opened in a
     * background tab" in the MixesDB popup part). Any @grant makes
     * Tampermonkey hand the script a wrapped `window`, and without
     * "@sandbox JavaScript" it would even run in an isolated world where the
     * site's globals (pagePlayer, loadAjaxUrl, the select's tomselect) do not
     * exist. So: @sandbox JavaScript keeps the script in the page's JS world,
     * and every window access goes through pageWindow (= unsafeWindow), so
     * that writes like the loadAjaxUrl wrapper reach the REAL window the
     * site's code reads, not the wrapper. Bare globals (document, location,
     * localStorage, setTimeout) are the page's own in that world.
     */
    const pageWindow = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

    /*
     * Inside the MixesDB popup window
     *
     * The popup is recognised by its window name, which window.open() gives
     * it and which stays while the window navigates within MixesDB.
     *
     * ESC closes it (a window opened by a script may be closed by a script).
     * ESC does NOT close it:
     * - on edit pages (action=edit / action=submit, VisualEditor): unsaved
     *   text would be lost. After saving, the page is a normal page again.
     * - while a text field or a dialog has the focus, or the page already
     *   handled the key (defaultPrevented): there ESC closes the search
     *   suggestions, a WikiEditor dialog etc. Bubbling phase on purpose, so
     *   the page's own handlers come first.
     *
     * Pagination bar on top: "‹ Previous" / "Next ›" (or the ← / → keys) go to the nearest track
     * on the hearthis.at page that is NOT on MixesDB yet, copy its player URL
     * and search its title, like the "Add" link did for the first one.
     * - The hearthis.at page (the opener) knows the tracks and their MixesDB
     *   status, so it works out the neighbours and sends them here as a
     *   "state" message. Every page load in the popup asks for it with a
     *   "ready" message, because a navigation wipes the bar.
     * - The player URL is copied HERE, in the click: the clipboard needs the
     *   user's click and a focused document, and only the popup has both. The
     *   navigation waits for the copy, leaving the page could cancel it.
     * - "go" tells the opener which track is the current one now, so it can
     *   work out the next neighbours while the search loads.
     * - Messages are only taken from the opener and only from hearthis.at,
     *   and every URL in them is checked before it becomes a link or a
     *   navigation.
     * - No opener (the hearthis.at tab was closed or fully reloaded): no bar.
     */

    const HEARTHIS_ORIGIN = 'https://hearthis.at';
    const MIXESDB_ORIGIN = 'https://www.mixesdb.com';
    const POPUP_WINDOW_NAME = 'htHelperMixesdbPopup';
    // Marker on every message between the hearthis.at page and the popup.
    const POPUP_MESSAGE = 'htHelperMixesdbPopup';

    if ( location.origin === MIXESDB_ORIGIN ) {
        if ( pageWindow.name !== POPUP_WINDOW_NAME ) return;

        // Keys of the popup: ESC closes it, ← / → are the pagination bar's
        // "Previous" / "Next" (see below). They share the rules from the
        // section comment (not on edit pages, not in text fields or dialogs,
        // not when the page handled the key). Keys with a modifier are left
        // alone: ⌘/Alt+← / → is the browser's Back / Forward.
        const shortcutAllowed = ( event ) => {
            if ( event.defaultPrevented || event.isComposing || event.repeat ) return false;
            if ( event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ) return false;
            const params = new URLSearchParams( location.search );
            const action = params.get( 'action' );
            if ( action === 'edit' || action === 'submit' || params.has( 'veaction' ) ) return false;
            const target = event.target;
            return !( target.closest && target.closest( 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="dialog"]' ) );
        };

        document.addEventListener( 'keydown', ( event ) => {
            const dir = { Escape: 'close', ArrowLeft: 'prev', ArrowRight: 'next' }[ event.key ];
            if ( !dir || !shortcutAllowed( event ) ) return;
            if ( dir === 'close' ) {
                pageWindow.close();
                return;
            }
            // Clicking the button keeps one code path. The keydown is a user
            // gesture, and click() runs the handler right inside it, so the
            // clipboard write in there is still allowed.
            const button = document.querySelector( '#' + NAV_ID + ' button[data-dir="' + dir + '"]' );
            if ( !button ) return;
            // Also while the button is disabled (still searching, or nothing
            // there): the arrow must not scroll the page sideways instead.
            event.preventDefault();
            if ( !button.disabled ) button.click();
        } );

        // A link opened in a background tab (⌘/Ctrl+click, middle click): a
        // popup window has no tabs, so the BROWSER puts the tab into the main
        // window and brings that window to the front - the popup vanishes
        // behind it and looks closed. Nothing can lift it back without a click
        // (2026.11.28.9: the popup focusing itself; 2026.11.28.10: the opener
        // focusing it on timers - both refused by Chrome, tested by the user).
        // So the browser must not open that tab at all: the click is cancelled
        // and the tab is opened through Tampermonkey's GM_openInTab with
        // active:false. That is the extension tabs API, which adds a
        // background tab to the normal window WITHOUT raising it, so the popup
        // stays in front, untouched.
        // - Only http(s) links, not ones with a download attribute (the
        //   browser handles those).
        // - Shift+click/Shift+middle click (new window or foreground tab) and
        //   plain clicks on target=_blank links are left alone: there the user
        //   wants to see the new page.
        // - No GM_openInTab (another userscript manager, or the grant got
        //   lost): the browser opens the tab as before, and the opener is told
        //   (see "newTab" there), so a click on the dimmed page brings the
        //   popup back.
        const realLinkOf = ( event ) => {
            const link = event.target.closest && event.target.closest( 'a[href]' );
            if ( !link ) return null;
            const href = link.getAttribute( 'href' ).trim();
            return href && !href.startsWith( '#' ) && !/^javascript:/i.test( href ) ? link : null;
        };
        const openInBackgroundTab = ( event ) => {
            const link = realLinkOf( event );
            if ( !link ) return;
            if ( link.hasAttribute( 'download' ) || !/^https?:$/.test( link.protocol ) ) return;
            if ( typeof GM_openInTab !== 'function' ) {
                // console.log and not log(): log() is defined below the point
                // where the popup part returns. One line per click, on purpose,
                // so it shows which path ran.
                console.log( '[hearthis.at Upload Helper] MixesDB popup: GM_openInTab missing, the browser opens the tab (popup goes behind):', link.href );
                tellOpener( { action: 'newTab' } );
                return;
            }
            event.preventDefault();
            // insert: next to the current tab instead of at the end of the
            // tab strip, like a normal ⌘+Click.
            GM_openInTab( link.href, { active: false, insert: true } );
            console.log( '[hearthis.at Upload Helper] MixesDB popup: opened in a background tab, popup stays in front:', link.href );
        };
        // Window capture phase, so the page's own handlers cannot open the
        // link first. ⌘+Click is a "click", the middle button an "auxclick";
        // preventDefault on either stops the browser's own new tab.
        pageWindow.addEventListener( 'click', ( event ) => {
            if ( event.button !== 0 || !( event.metaKey || event.ctrlKey ) || event.shiftKey ) return;
            openInBackgroundTab( event );
        }, true );
        pageWindow.addEventListener( 'auxclick', ( event ) => {
            if ( event.button !== 1 || event.shiftKey ) return;
            openInBackgroundTab( event );
        }, true );

        // NAV_ID, the Next button's data-dir="next" and its "is-searching"
        // class are read by the MixesDB script (MixesDB/script.user.js),
        // which clicks Next after its automatic paste is saved. Rename them
        // on both sides or not at all.
        const NAV_ID = 'ht-helper-popup-nav';
        const NAV_HEIGHT = 36;
        // Fixed bar plus the same padding on <body>, so the page starts below
        // it. The MonoBook-based skin positions its header boxes inside
        // #globalWrapper, so they move down with the body content.
        const NAV_CSS = `
            #${ NAV_ID } {
                position: fixed; top: 0; left: 0; right: 0; z-index: 100000;
                height: ${ NAV_HEIGHT }px; box-sizing: border-box;
                display: flex; align-items: center; gap: 10px;
                padding: 0 10px;
                background: #222; color: #fff;
                font: 500 13px/1.4 system-ui, sans-serif;
            }
            html.${ NAV_ID }-shown body { padding-top: ${ NAV_HEIGHT }px !important; }
            #${ NAV_ID } button {
                flex: none;
                background: #e8590c; color: #fff; border: 0; border-radius: 999px;
                padding: 3px 12px; cursor: pointer;
                font: 500 13px/1.4 system-ui, sans-serif;
            }
            #${ NAV_ID } button:hover:not(:disabled) { filter: brightness( 1.12 ); }
            #${ NAV_ID } button:disabled { opacity: 0.35; cursor: default; }
            #${ NAV_ID } button.is-searching { animation: ht-helper-nav-pulse 1s ease-in-out infinite alternate; }
            @keyframes ht-helper-nav-pulse { to { opacity: 0.7; } }
            #${ NAV_ID } .ht-helper-nav-current {
                flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; gap: 10px;
            }
            /* Title link + duration as one unit: a smaller gap than the
               10px between the parts of the bar, and only the title
               shrinks (ellipsis), the duration stays readable. */
            #${ NAV_ID } .ht-helper-nav-name {
                min-width: 0; display: flex; align-items: baseline; gap: 6px;
            }
            /* The ID selector beats the skin's a / a:visited colours, which
               are made for a white page, not for the dark bar. */
            #${ NAV_ID } a.ht-helper-nav-title {
                min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
                color: inherit; text-decoration: none;
            }
            #${ NAV_ID } a.ht-helper-nav-title:hover { text-decoration: underline; }
            #${ NAV_ID } .ht-helper-nav-duration {
                flex: none; opacity: 0.7; font-variant-numeric: tabular-nums;
            }
            #${ NAV_ID } .ht-helper-nav-current button {
                background: transparent; border: 1px solid rgba( 255, 255, 255, 0.4 ); padding: 1px 10px; font-size: 12px;
            }
            /* The options, right of Next: one column, one checkbox per
               line ("Auto go to next" on top). Never shrinks, so the title
               in the middle takes the ellipsis. Two lines of 12px at
               line-height 1.2 plus the gap stay within the 36px bar. */
            #${ NAV_ID } .ht-helper-nav-options {
                flex: none; display: flex; flex-direction: column; justify-content: center; gap: 1px;
            }
            #${ NAV_ID } label.ht-helper-nav-option {
                display: flex; align-items: center; gap: 5px;
                font-size: 12px; line-height: 1.2; opacity: 0.85; cursor: pointer; white-space: nowrap;
            }
            #${ NAV_ID } label.ht-helper-nav-option input {
                margin: 0; width: 12px; height: 12px; cursor: pointer;
            }
        `;

        // The options in the bar (user requests 2026-12-06). Only the
        // checkboxes live here; the MixesDB script (MixesDB/script.user.js)
        // does what they say and reads the same keys of localStorage on
        // www.mixesdb.com (the popup's origin, the MixesDB script runs there
        // too). Values: '1' = on, '0' = off, nothing stored = the option's
        // default. Each label carries data-option, by which the MixesDB
        // script finds its box to act on a tick at once. Rename keys,
        // data-option values or the label class on both sides or not at all.
        //
        // "Auto go to next" (AUTO_NEXT_KEY, default ON = the behaviour before
        // the option existed): after the automatic paste is saved, the
        // MixesDB script clicks "Next ›" 1 s later. Off: it stops there.
        // MixesDB reads it as "anything but '0' is on".
        //
        // "Edit directly if only 1 search result" (SINGLE_RESULT_KEY,
        // default off): when one of our searches (the "#mdb-paste-player="
        // hash) ends on the search results instead of an exact title match
        // and they list exactly one mix page, the MixesDB script opens that
        // page with the hash, and its usual exact-match run (Edit -> Paste
        // player URL -> save -> Next) takes over. MixesDB reads it as "only
        // '1' is on".
        const AUTO_NEXT_KEY = 'htHelperAutoNext';
        const SINGLE_RESULT_KEY = 'htHelperEditSingleResult';

        const navOption = ( { option, key, defaultOn, text, tip } ) => {
            const label = document.createElement( 'label' );
            label.className = 'ht-helper-nav-option';
            label.dataset.option = option;
            label.title = tip;
            const box = document.createElement( 'input' );
            box.type = 'checkbox';
            box.checked = defaultOn;
            try {
                const stored = localStorage.getItem( key );
                if ( stored === '1' || stored === '0' ) box.checked = stored === '1';
            } catch ( error ) {
                // Storage blocked: the box shows the default, which is also
                // what the MixesDB side falls back to.
            }
            box.addEventListener( 'change', () => {
                try {
                    localStorage.setItem( key, box.checked ? '1' : '0' );
                } catch ( error ) {
                    console.info( '[hearthis.at Upload Helper] Could not save the "' + text + '" option:', error );
                }
                // A focused checkbox counts as a form field for
                // shortcutAllowed(), so ← / → would stop working until the
                // next click elsewhere.
                box.blur();
            } );
            label.append( box, text );
            return label;
        };

        const navOptions = () => {
            const options = document.createElement( 'span' );
            options.className = 'ht-helper-nav-options';
            options.append(
                navOption( {
                    option: 'auto-next',
                    key: AUTO_NEXT_KEY,
                    defaultOn: true,
                    text: 'Auto go to next',
                    tip: 'After the automatic paste is saved, click "Next ›" 1 s later (needs the MixesDB script)',
                } ),
                navOption( {
                    option: 'single-result',
                    key: SINGLE_RESULT_KEY,
                    defaultOn: false,
                    text: 'Edit directly if only 1 search result',
                    tip: 'When a search has no exact title match but finds exactly one mix page, open it and paste the player URL there (needs the MixesDB script)',
                } ),
            );
            return options;
        };

        const tellOpener = ( data ) => {
            if ( !pageWindow.opener ) return;
            pageWindow.opener.postMessage( { [ POPUP_MESSAGE ]: true, ...data }, HEARTHIS_ORIGIN );
        };

        // A track as the opener sends it: { id, title, playerUrl, searchUrl,
        // duration }. duration (seconds or null) is optional and checked
        // where it is shown (formatDuration), so a track without it still
        // works.
        const validTrack = ( info ) => !!info && typeof info === 'object'
            && typeof info.id === 'string' && /^\d+$/.test( info.id )
            && typeof info.title === 'string'
            && typeof info.playerUrl === 'string' && info.playerUrl.startsWith( HEARTHIS_ORIGIN + '/' )
            && typeof info.searchUrl === 'string' && info.searchUrl.startsWith( MIXESDB_ORIGIN + '/w/index.php?' );

        // Copy, then run "then" whether the copy worked or not.
        const copyThen = ( url, then ) => {
            navigator.clipboard.writeText( url ).then( () => {
                then( true );
            }, ( error ) => {
                console.info( '[hearthis.at Upload Helper] Copying the player URL failed:', error );
                then( false );
            } );
        };

        // info: a track, 'searching' while the opener still checks tracks,
        // or null when there is none in that direction.
        // dir: 'prev' or 'next', also what the arrow keys look for.
        const navButton = ( dir, info ) => {
            const what = dir === 'prev' ? 'previous' : 'next';
            const key = dir === 'prev' ? '←' : '→';
            const button = document.createElement( 'button' );
            button.type = 'button';
            button.dataset.dir = dir;
            button.textContent = dir === 'prev' ? '‹ Previous' : 'Next ›';
            if ( info === 'searching' ) {
                button.disabled = true;
                button.classList.add( 'is-searching' );
                button.title = 'Looking for the ' + what + ' track on the hearthis.at page that is not on MixesDB';
            } else if ( !validTrack( info ) ) {
                button.disabled = true;
                button.title = 'No ' + what + ' track on the hearthis.at page that is not on MixesDB';
            } else {
                button.title = info.title + '\nCopies its player URL and searches it on MixesDB (key ' + key + ')';
                button.addEventListener( 'click', () => {
                    button.disabled = true;
                    tellOpener( { action: 'go', id: info.id } );
                    copyThen( info.playerUrl, () => location.assign( info.searchUrl ) );
                } );
            }
            return button;
        };

        // Seconds as "H:MM:SS", always with the hour (55 min = "0:55:00").
        // Empty for anything but a positive whole number: the opener sends
        // null when the track item had no usable length.
        const formatDuration = ( seconds ) => {
            if ( !Number.isInteger( seconds ) || seconds <= 0 ) return '';
            const pad = ( n ) => String( n ).padStart( 2, '0' );
            return Math.floor( seconds / 3600 ) + ':' + pad( Math.floor( seconds / 60 ) % 60 ) + ':' + pad( seconds % 60 );
        };

        const currentPart = ( info ) => {
            const part = document.createElement( 'span' );
            part.className = 'ht-helper-nav-current';
            if ( !validTrack( info ) ) return part;
            const name = document.createElement( 'span' );
            name.className = 'ht-helper-nav-name';
            // The title links the hearthis.at player page. _blank (user
            // request 2026-12-05, overrides the repo's _top default): the
            // popup keeps its MixesDB page. A popup window has no tabs, so a
            // plain click opens a foreground tab in the main window, which
            // comes to the front over the popup - wanted here, the user
            // clicked to see the player. ⌘/Ctrl/middle click still go through
            // openInBackgroundTab() above (background tab, popup stays in
            // front). playerUrl was checked by validTrack() to be on hearthis.at.
            const title = document.createElement( 'a' );
            title.className = 'ht-helper-nav-title';
            title.href = info.playerUrl;
            title.target = '_blank';
            title.textContent = info.title;
            title.title = info.playerUrl;
            name.append( title );
            const durationText = formatDuration( info.duration );
            if ( durationText ) {
                const duration = document.createElement( 'span' );
                duration.className = 'ht-helper-nav-duration';
                duration.textContent = '(' + durationText + ')';
                name.append( duration );
            }
            // The clipboard may have been used for something else meanwhile.
            const copy = document.createElement( 'button' );
            copy.type = 'button';
            copy.textContent = 'Copy player URL';
            copy.title = info.playerUrl;
            copy.addEventListener( 'click', () => {
                copyThen( info.playerUrl, ( ok ) => {
                    copy.textContent = ok ? 'Copied' : 'Copy failed';
                    setTimeout( () => {
                        copy.textContent = 'Copy player URL';
                    }, 1500 );
                } );
            } );
            part.append( name, copy );
            return part;
        };

        const renderNav = ( state ) => {
            if ( !document.body ) return;
            let nav = document.getElementById( NAV_ID );
            if ( !nav ) {
                const style = document.createElement( 'style' );
                style.textContent = NAV_CSS;
                document.head.append( style );
                nav = document.createElement( 'div' );
                nav.id = NAV_ID;
                document.body.prepend( nav );
                document.documentElement.classList.add( NAV_ID + '-shown' );
            }
            nav.replaceChildren(
                navButton( 'prev', state.prev ),
                currentPart( state.current ),
                navButton( 'next', state.next ),
                navOptions(),
            );
        };

        pageWindow.addEventListener( 'message', ( event ) => {
            if ( !pageWindow.opener || event.source !== pageWindow.opener || event.origin !== HEARTHIS_ORIGIN ) return;
            const data = event.data;
            if ( !data || !data[ POPUP_MESSAGE ] || data.action !== 'state' ) return;
            renderNav( data );
        } );

        const ready = () => tellOpener( { action: 'ready' } );
        if ( document.readyState === 'loading' ) {
            document.addEventListener( 'DOMContentLoaded', ready, { once: true } );
        } else {
            ready();
        }
        return;
    }

    /*
     * Upload form defaults
     */

    // Fields are addressed by their data-name attribute, because the element
    // IDs carry a random per-form prefix (e.g. "upwxeppnyx-bitrate").
    const SEL_PRIVATE = 'input[type="checkbox"][data-name="privat"]';
    const SEL_BITRATE = 'select[data-name="mp3_lo_bitrate"]';

    // Option value of "Original-MP3 ohne Umwandlung abspielen".
    const BITRATE_ORIGINAL = '999';

    // Marker so every field is set only once. After that the user can still
    // change it by hand without the script flipping it back.
    const DONE = 'htDefaultsDone';

    // Dispatch the events a framework listener might wait for.
    const fire = ( el ) => {
        el.dispatchEvent( new Event( 'input', { bubbles: true } ) );
        el.dispatchEvent( new Event( 'change', { bubbles: true } ) );
    };

    // Switch "Privat – für andere nicht sichtbar" off.
    const applyPrivate = ( input ) => {
        if ( input.dataset[ DONE ] ) return;
        input.dataset[ DONE ] = '1';
        if ( input.checked ) {
            // click() toggles the switch like a real user would, so the
            // page's own handlers run and the styled switch updates.
            input.click();
            // Safety net in case a handler cancelled the click.
            if ( input.checked ) {
                input.checked = false;
                fire( input );
            }
        }
    };

    // Select "Original-MP3 ohne Umwandlung abspielen".
    // The <select> is wrapped by Tom Select, which keeps its own state and
    // renders the visible control. Changing only select.value would leave the
    // visible control showing the old value, so the Tom Select API is used.
    // Returns early while Tom Select is not initialised yet, so a later
    // DOM mutation retries.
    const applyBitrate = ( select ) => {
        if ( select.dataset[ DONE ] ) return;
        if ( !select.querySelector( `option[value="${ BITRATE_ORIGINAL }"]` ) ) return;
        const ts = select.tomselect;
        if ( !ts ) return;
        select.dataset[ DONE ] = '1';
        if ( ts.getValue() !== BITRATE_ORIGINAL ) {
            // Second argument false = do not suppress the change event.
            ts.setValue( BITRATE_ORIGINAL, false );
        }
    };

    /*
     * MixesDB status below the title on player pages
     *
     * A player page has its title as <h1> inside the track element
     * (li[data-trackid][data-detail]) in #global_content. On profile and list
     * pages the track items have no <h1>, so this selector only matches
     * player pages.
     * Below the title goes a box (div.ht-helper-mixesdb) holding the same
     * MixesDB status pill as in the track lists (see the next section): the
     * player page's track has no action bar of its own to put it in.
     * "Add player URL to MixesDB" searches the title on MixesDB (to find the
     * page the player belongs on) in a popup window (see "MixesDB popup"
     * below) and copies the player URL, so it can be pasted there with the
     * "Paste Player URLs" script.
     */

    const SEL_PLAYER_TITLE = '#global_content [data-trackid][data-detail] h1';
    const MIXESDB_CLASS = 'ht-helper-mixesdb';
    const MIXESDB_ADD_LABEL = 'Add player URL to MixesDB';

    // Set to true to see each MixesDB check in the console.
    const DEBUG = false;
    const log = ( ...args ) => {
        if ( DEBUG ) console.log( '[hearthis.at Upload Helper]', ...args );
    };

    // MediaWiki search with go=Go: opens the page directly if a page with
    // exactly this title exists, otherwise shows the search results.
    //
    // The hash "#mdb-paste-player=<player URL>" is the hand-over to the
    // MixesDB script (MixesDB/script.user.js): the browser keeps a URL's hash
    // across the 302 redirect to the matching page, so the page knows it was
    // reached by this search and which player URL was copied for it. The
    // MixesDB script then opens the editor and clicks "Paste player URL" -
    // but only if the clipboard really holds this URL. Without the MixesDB
    // script the hash does nothing (no element has that id).
    // playerUrl is built the same way as in copyPlayerUrl(), so the
    // clipboard and the hash hold the same string.
    const PASTE_PLAYER_HASH = 'mdb-paste-player=';
    const mixesdbUrl = ( title, playerUrl ) => 'https://www.mixesdb.com/w/index.php?' + new URLSearchParams( {
        title: 'Special:Search',
        search: title,
        go: 'Go',
    } ) + ( playerUrl ? '#' + PASTE_PLAYER_HASH + encodeURIComponent( playerUrl ) : '' );
    // The player URL that goes to MixesDB is the numeric short URL
    // https://hearthis.at/<track ID>/ (user request 2026-12-05), not the
    // slug URL /<user>/<permalink>/ from data-detail: it is the form MixesDB
    // embeds, and it survives a renamed user or track (hearthis.at answers
    // it with a 301 to the current slug URL, checked 2026-12-05).
    // track.id was checked to be digits in trackOf(), so this never builds
    // "/undefined/".
    const playerUrlOf = ( track ) => HEARTHIS_ORIGIN + '/' + track.id + '/';

    // Copy the player URL so it can be pasted on MixesDB. Must be called
    // from a click handler: the click is a user gesture, so the clipboard
    // API is allowed.
    const copyPlayerUrl = ( track ) => {
        navigator.clipboard.writeText( playerUrlOf( track ) ).catch( () => {} );
    };

    /*
     * MixesDB popup
     *
     * "Add player URL to MixesDB" opens MixesDB in a popup WINDOW centred over
     * the hearthis.at page (80% of the page's width, 90% of its height), so the
     * tab stays where it is. Meanwhile the hearthis.at page is dimmed; ESC
     * there, or a click on that backdrop, closes the popup. In the popup
     * itself ESC closes it too (see the MixesDB part at the top).
     * Why a window and not an iframe in the page (2026.11.28.4 tried that):
     * - MixesDB's session cookie has no SameSite attribute (checked
     *   2026-11-28). Chrome treats that as Lax and never sends it to a frame
     *   on another site; Firefox gives such frames a separate, empty cookie
     *   jar. So the user was always logged out in the iframe.
     * - MixesDB sends "X-Frame-Options: DENY" for edit, save, login and upload
     *   pages, so adding the player URL could never happen in a frame anyway.
     * A popup window is a normal top-level MixesDB page: logged in, the edit
     * page loads, and the "Paste Player URLs" script runs there.
     * - A second "Add" click while the popup is open loads the new search in
     *   the same window (same window name) and brings it to the front.
     * - The window is polled for being closed (its own ESC, its close button),
     *   because a cross-origin window sends no event the opener could hear.
     *   Closing it checks the track's MixesDB status again.
     * - ⌘+Click on the "Add" link still opens a new tab: the ⌘+Click fix
     *   below stops that click before it reaches the link's own handler.
     * - A blocked popup (window.open() returns null) falls back to the link's
     *   own target, a new tab.
     * Pagination (the bar on top of the popup, built by the MixesDB part):
     * - The tracks are the ones that get a status pill, in page order: the
     *   player page's own track and every track with an action bar.
     * - "Previous"/"Next" is the nearest of them before/after the current
     *   track that is not on MixesDB. Tracks whose status is not known yet
     *   (below the visible area, never checked) are checked on the way,
     *   through the same cache and request queue as the pills; a failed
     *   check is skipped, it says nothing about the player.
     * - Every track visited in the popup is checked again when the popup
     *   closes, like the first one. The track left behind is checked again
     *   for the "Previous" search, in case it was just added.
     * - popup.gen numbers each search; an answer for an older current track
     *   is dropped.
     */

    const POPUP_ID = 'ht-helper-mixesdb-popup';
    const POPUP_WIDTH = 0.8;
    const POPUP_HEIGHT = 0.9;
    const POPUP_POLL_MS = 500;

    // Plain CSS, no Tailwind classes: the site's layered !important utilities
    // (see "Mehr Hörer erreichen" below) only hit elements that carry them.
    // z-index above everything of the site (its tooltips use 1100, the
    // player bar and header less).
    const POPUP_CSS = `
        #${ POPUP_ID } {
            position: fixed; inset: 0; z-index: 2147483000;
            display: flex; align-items: center; justify-content: center;
            background: rgba( 0, 0, 0, 0.65 );
            cursor: pointer;
        }
        #${ POPUP_ID } .ht-helper-popup-note {
            display: flex; align-items: center; gap: 14px;
            padding: 10px 16px; border-radius: 8px;
            background: #222; color: #fff;
            font: 500 14px/1.4 system-ui, sans-serif;
            cursor: default;
        }
        #${ POPUP_ID } .ht-helper-popup-note button {
            background: #e8590c; color: #fff; border: 0; border-radius: 999px;
            padding: 3px 12px; cursor: pointer;
            font: 500 13px/1.4 system-ui, sans-serif;
        }
        #${ POPUP_ID } .ht-helper-popup-title {
            max-width: 40vw; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        #${ POPUP_ID } .ht-helper-popup-hint { opacity: 0.6; font-size: 12px; }
    `;

    // Set while the popup is open: { win, overlay, timer, htmlOverflow,
    // onClose, title and hint (spans of the note), afterNewTab and
    // newTabUntil (see "Keeping the popup in front"), gen, current (track),
    // navState (what the popup's bar shows) }.
    let popup = null;

    const closeMixesdbPopup = () => {
        if ( !popup ) return;
        const { win, overlay, timer, htmlOverflow, onClose } = popup;
        popup = null;
        clearInterval( timer );
        if ( !win.closed ) win.close();
        overlay.remove();
        document.documentElement.style.overflow = htmlOverflow;
        log( 'MixesDB popup closed' );
        if ( onClose ) onClose();
    };

    // Window features for a popup centred over this page's viewport.
    // width/height are the popup's content size. The viewport's position on
    // the screen: the browser's own bars (tabs, address bar) sit above it,
    // so its top is outerHeight - innerHeight below the window's top.
    const popupFeatures = () => {
        const width = Math.round( pageWindow.innerWidth * POPUP_WIDTH );
        const height = Math.round( pageWindow.innerHeight * POPUP_HEIGHT );
        const viewportLeft = pageWindow.screenX + ( pageWindow.outerWidth - pageWindow.innerWidth ) / 2;
        const viewportTop = pageWindow.screenY + ( pageWindow.outerHeight - pageWindow.innerHeight );
        const left = Math.round( viewportLeft + ( pageWindow.innerWidth - width ) / 2 );
        const top = Math.round( viewportTop + ( pageWindow.innerHeight - height ) / 2 );
        return `popup=yes,width=${ width },height=${ height },left=${ left },top=${ top }`;
    };

    // The tracks of the page that carry a status pill, in page order (see
    // the section comment). One entry per track: a track can be listed twice.
    const pageTracks = () => {
        const tracks = [];
        const seen = new Set();
        document.querySelectorAll( SEL_PLAYER_TITLE + ', ' + SEL_ACTION_BAR ).forEach( ( el ) => {
            const item = el.closest( '[data-trackid][data-detail]' );
            const track = item && trackOf( item );
            if ( !track || seen.has( track.id ) ) return;
            seen.add( track.id );
            tracks.push( track );
        } );
        return tracks;
    };

    // The nearest track before (step -1) or after (step 1) the one with
    // fromId that is not on MixesDB, or null. Tracks without a title are
    // skipped: there is nothing to search for.
    const findUnusedTrack = async ( fromId, step, gen ) => {
        const tracks = pageTracks();
        const from = tracks.findIndex( ( track ) => track.id === fromId );
        if ( from < 0 ) return null;
        for ( let i = from + step; i >= 0 && i < tracks.length; i += step ) {
            if ( !popup || popup.gen !== gen ) return null;
            const track = tracks[ i ];
            if ( !track.title ) continue;
            try {
                const result = await mdbCheckCached( track );
                if ( !result.used ) return track;
            } catch ( error ) {
                log( 'Popup pagination: check failed, skipped:', track.detail, error );
            }
        }
        return null;
    };

    // A track as the popup gets it (it validates all of it again).
    const popupTrackInfo = ( track ) => ( {
        id: track.id,
        title: track.title,
        playerUrl: playerUrlOf( track ),
        searchUrl: mixesdbUrl( track.title, playerUrlOf( track ) ),
        // Seconds or null (see trackOf), shown behind the title.
        duration: track.duration,
    } );

    // Dropped by the browser while the popup is between two pages (or on
    // another site); the next page asks again with "ready".
    const sendPopupState = () => {
        if ( !popup || !popup.navState || popup.win.closed ) return;
        popup.win.postMessage( { [ POPUP_MESSAGE ]: true, action: 'state', ...popup.navState }, MIXESDB_ORIGIN );
    };

    // Make track the popup's current one and look for its neighbours.
    const setPopupTrack = ( track ) => {
        popup.current = track;
        popup.title.textContent = track.title;
        const gen = ++popup.gen;
        const state = popup.navState = { current: popupTrackInfo( track ), prev: 'searching', next: 'searching' };
        sendPopupState();
        [ [ 'prev', -1 ], [ 'next', 1 ] ].forEach( ( [ key, step ] ) => {
            findUnusedTrack( track.id, step, gen ).then( ( found ) => {
                if ( !popup || popup.gen !== gen ) return;
                state[ key ] = found ? popupTrackInfo( found ) : null;
                log( 'Popup pagination:', key, found ? found.detail : 'none' );
                sendPopupState();
            } );
        } );
    };

    // Messages from the popup (see the MixesDB part at the top).
    pageWindow.addEventListener( 'message', ( event ) => {
        if ( !popup || event.origin !== MIXESDB_ORIGIN || event.source !== popup.win ) return;
        const data = event.data;
        if ( !data || !data[ POPUP_MESSAGE ] ) return;
        if ( data.action === 'ready' ) {
            sendPopupState();
        } else if ( data.action === 'go' ) {
            // Only a track this page offered as a neighbour.
            const state = popup.navState;
            const offered = state && [ state.prev, state.next ].some( ( info ) => info && info.id === data.id );
            const track = offered && pageTracks().find( ( t ) => t.id === data.id );
            if ( !track ) {
                log( 'Popup pagination: ignored "go" for track', data.id );
                return;
            }
            mdbCache.delete( popup.current.id );
            mdbRecheck.add( track.id );
            setPopupTrack( track );
        } else if ( data.action === 'newTab' ) {
            popupOpenedNewTab();
        }
    } );

    /*
     * Keeping the popup in front when it opens a link in a new tab
     *
     * FALLBACK only since 2026.11.28.11: the popup now opens such links
     * itself via GM_openInTab as a background tab, so the main window is
     * never raised. This path runs only when GM_openInTab is missing; the
     * timer focus below was refused by Chrome in the user's test (.10), the
     * click on the dimmed page is what still works.
     *
     * The tab lands in THIS window, which the browser then brings to the
     * front, over the popup (see the MixesDB part). Chrome lets an opener
     * focus the popup it opened without a click (Chromium's
     * DOMWindow::focus: "Allow focus if the request is coming from our
     * opener window"), while the popup itself may not. So this page pulls it
     * back:
     * - several times on a timer, because the main window comes up some
     *   time after the click and a single early call loses (2026.11.28.9
     *   only reacted to this window's "focus" event, which did not do it)
     * - when this window gets the focus within NEW_TAB_FOCUS_EVENT_MS
     * - and if the browser still refused all of that: the next click on the
     *   dimmed page brings the popup back instead of closing it (a click
     *   here is a user gesture, which every browser accepts for focus()).
     *   The hint text says so until then.
     */

    const NEW_TAB_FOCUS_DELAYS = [ 100, 300, 600, 1000, 1600 ];
    const NEW_TAB_FOCUS_EVENT_MS = 2500;
    const POPUP_HINT = 'Esc or click outside to close';
    const POPUP_HINT_AFTER_NEW_TAB = 'Click to show the popup again · Esc to close';

    const focusPopup = () => {
        if ( popup && !popup.win.closed ) popup.win.focus();
    };

    const popupOpenedNewTab = () => {
        popup.afterNewTab = true;
        popup.newTabUntil = Date.now() + NEW_TAB_FOCUS_EVENT_MS;
        popup.hint.textContent = POPUP_HINT_AFTER_NEW_TAB;
        NEW_TAB_FOCUS_DELAYS.forEach( ( ms ) => setTimeout( focusPopup, ms ) );
        log( 'MixesDB popup opened a link in a new tab, pulling it back to the front' );
    };

    pageWindow.addEventListener( 'focus', () => {
        if ( !popup || !popup.newTabUntil || Date.now() > popup.newTabUntil ) return;
        focusPopup();
        log( 'MixesDB popup: focus handed back after a new tab' );
    } );

    // Returns false when the browser blocked the popup.
    const openMixesdbPopup = ( track, url, onClose ) => {
        const features = popupFeatures();
        const win = pageWindow.open( url, POPUP_WINDOW_NAME, features );
        if ( !win ) {
            log( 'MixesDB popup blocked, falling back to a new tab:', url );
            return false;
        }
        win.focus();
        log( 'MixesDB popup opened:', url, features );

        // Already open: the same window now shows the new search.
        if ( popup && popup.win === win ) {
            popup.onClose = onClose;
            setPopupTrack( track );
            return true;
        }
        closeMixesdbPopup();

        const overlay = document.createElement( 'div' );
        overlay.id = POPUP_ID;
        const note = document.createElement( 'div' );
        note.className = 'ht-helper-popup-note';
        const text = document.createElement( 'span' );
        text.textContent = 'MixesDB is open in a popup window:';
        const title = document.createElement( 'span' );
        title.className = 'ht-helper-popup-title';
        const show = document.createElement( 'button' );
        show.type = 'button';
        show.textContent = 'Show';
        show.addEventListener( 'click', () => {
            if ( popup ) {
                popup.afterNewTab = false;
                popup.hint.textContent = POPUP_HINT;
            }
            focusPopup();
        } );
        const hint = document.createElement( 'span' );
        hint.className = 'ht-helper-popup-hint';
        hint.textContent = POPUP_HINT;
        note.append( text, title, show, hint );
        overlay.append( note );

        // Only a plain click on the backdrop itself closes, not one on the
        // note, and not a ⌘/Ctrl/Shift/Alt click: that is someone meaning to
        // open a link in a new tab, not to close the popup.
        overlay.addEventListener( 'click', ( event ) => {
            if ( event.target !== overlay ) return;
            if ( event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ) return;
            // The popup opened a link in a new tab and this window came to
            // the front over it: this click means "give it back", not "close"
            // (see "Keeping the popup in front").
            if ( popup && popup.afterNewTab ) {
                popup.afterNewTab = false;
                popup.hint.textContent = POPUP_HINT;
                focusPopup();
                return;
            }
            closeMixesdbPopup();
        } );

        popup = {
            win,
            overlay,
            timer: setInterval( () => {
                if ( popup && popup.win.closed ) closeMixesdbPopup();
            }, POPUP_POLL_MS ),
            // The page behind must not scroll while the popup is open.
            htmlOverflow: document.documentElement.style.overflow,
            onClose,
            title,
            hint,
            afterNewTab: false,
            newTabUntil: 0,
            gen: 0,
            current: null,
            navState: null,
        };
        document.documentElement.style.overflow = 'hidden';
        document.body.append( overlay );
        setPopupTrack( track );
        return true;
    };

    // ESC on the hearthis.at page. Capture phase on window and stopped
    // there, so the site's own ESC handlers do not also act on it.
    pageWindow.addEventListener( 'keydown', ( event ) => {
        if ( !popup || event.key !== 'Escape' ) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        closeMixesdbPopup();
    }, true );

    const addMixesdbLink = ( h1 ) => {
        const item = h1.closest( '[data-trackid][data-detail]' );
        if ( !item ) return;
        let box = h1.nextElementSibling;
        if ( !box || !box.classList.contains( MIXESDB_CLASS ) ) {
            box = document.createElement( 'div' );
            box.className = MIXESDB_CLASS;
            h1.after( box );
        }
        // Called on every scan: returns at once while the pill shows this
        // track, checks again if the site reused the <h1> for another track
        // during AJAX navigation. The page is on screen, so no lazy check.
        checkStatus( box, item );
    };

    /*
     * MixesDB status in the action bar of track lists (profile pages etc.)
     *
     * Every track in a list is an li[data-trackid][data-detail] with an action
     * bar ([data-player-actions]: Like, Edit, Add, Download, More). The script
     * searches the track's player URL on MixesDB the way the MixesDB toolkit
     * does on the player page (shared/toolkit/funcs.js in Mixes-userscripts):
     *   1. api.php?action=mixesdb_player_search under both URL forms a MixesDB
     *      page may carry: the detail URL /<user>/<permalink>/ and the numeric
     *      short URL /<id>/ (the form MixesDB embeds). The API wants the URL
     *      without protocol, "www." and trailing slash.
     *   2. Only if both come back empty: a search of the page TEXTS for
     *      insource:"<user>/<permalink>". The player search only knows URLs the
     *      wiki indexed as players; a mirror URL written on a page by hand is
     *      found by this one only. The numeric short URL is never text-searched:
     *      the bare ID would match any page that holds the same number.
     * The result goes into the action bar as the FIRST item, as a coloured
     * pill (as a grey last item it was hard to tell apart from the site's own
     * buttons):
     *   used     green, "Player is used on MixesDB", links the (first) page
     *   unused   orange, "Add player URL to MixesDB", same as the player page
     *            link
     *   failed   "MixesDB check failed", no link: a failed request says
     *            nothing about the player, so neither verdict is shown
     * The MixesDB API sends CORS headers for https://hearthis.at (checked
     * 2026-11-28), so plain fetch() works with @grant none.
     * The player page's own track (the one with the <h1>) is skipped here: it
     * gets its pill below the title (previous section).
     */

    const SEL_ACTION_BAR = '[data-trackid][data-detail] [data-player-actions]';
    const STATUS_CLASS = 'ht-helper-mixesdb-status';
    const MDB_API = 'https://www.mixesdb.com/w/api.php';

    // Each check is 2-3 requests. Checking a whole profile at once (40 tracks
    // after one scroll) made MixesDB answer "HTTP 429 Too Many Requests" for
    // a quarter of them (seen 2026-11-28). So: only tracks near the viewport
    // are checked (IntersectionObserver), two tracks at a time, and a 429
    // pauses all requests and retries with a growing wait (1, 2, 4, 8 s).
    // MixesDB sends no Retry-After header, hence the fixed steps.
    const MDB_MAX_PARALLEL = 2;
    const MDB_RETRIES = 4;

    // Answers are reused for a while, because the site re-renders the lists
    // on AJAX navigation (profile -> track -> back) and on infinite scroll.
    // Kept short, because "unused" turns into "used" as soon as the URL is
    // added on MixesDB. "Used" answers are kept for good instead, see
    // mdbUsedStore below.
    const MDB_CACHE_MS = 5 * 60 * 1000;

    // "Used" answers in localStorage of hearthis.at, without an expiry: a
    // player that is on MixesDB practically never leaves it again, and every
    // check saved is 2-3 requests fewer towards the rate limit. Only the
    // oldest entries are dropped once there are more than MDB_USED_MAX
    // (about 150 bytes each, so ~750 KB of the ~5 MB localStorage the origin
    // shares with the site itself).
    // localStorage, not GM_setValue: that needs a @grant, which would move
    // the script out of the page's JS world, and the upload defaults
    // (select.tomselect), the loadAjaxUrl() guard and the auto-next fix all
    // need the page's own objects.
    const MDB_USED_KEY = 'htHelperMixesdbUsed';
    const MDB_USED_MAX = 5000;

    // Classes copied from the site's own "Like" button (the action bar item
    // with an icon and a text label), so the status has the same size and
    // shape. "group/tip" makes the site's tooltip span below show on hover.
    // "no-ajaxloader" keeps the site's AJAX navigation off the link.
    // The Like button's colour utilities (bg-transparent, text-content/70 and
    // their hover: variants) are left OFF the used/unused pills: they are
    // !important in a cascade layer (see "Mehr Hörer erreichen" above), so
    // no stylesheet of ours could colour the pill while they are on it.
    // Without them, the plain STATUS_CSS below does it, including :hover.
    const STATUS_ITEM_CLASSES = 'group/tip relative inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border-0 px-2 text-xs font-medium no-underline transition-colors hover:no-underline focus-visible:outline-2 focus-visible:outline-brand motion-reduce:transition-none no-ajaxloader';
    // "Checking..." and "check failed" look like the site's own items.
    const STATUS_GREY_CLASSES = 'bg-transparent text-content/70';

    // Pill colours. margin-left: the bar has "-ml-2" so that the first
    // button's ICON lines up with the waveform; a filled pill would stick out
    // 8px on the left without it. margin-right sets the pill off from Like.
    // Colours with white text, so they read the same in both site themes.
    // The green is hearthis.at's own "ok" colour.
    // Below the player page title there is no "-ml-2", so no margin-left;
    // the title's container is a flex column with its own gap, so no top
    // margin either.
    const STATUS_CSS = `
        .${ STATUS_CLASS } { margin-left: 8px; margin-right: 6px; }
        .${ MIXESDB_CLASS } > .${ STATUS_CLASS } { margin-left: 0; }
        .${ STATUS_CLASS }[data-state="used"],
        .${ STATUS_CLASS }[data-state="unused"] { color: #fff; }
        .${ STATUS_CLASS }[data-state="used"] { background-color: var(--color-ok, #046c4e); }
        .${ STATUS_CLASS }[data-state="unused"] { background-color: #e8590c; }
        .${ STATUS_CLASS }[data-state="used"]:hover,
        .${ STATUS_CLASS }[data-state="unused"]:hover { color: #fff; filter: brightness( 1.12 ); }
    `;
    const TOOLTIP_CLASSES = 'pointer-events-none absolute z-1100 w-max max-w-56 rounded-label bg-content px-2 py-1 text-left text-xs/4 font-medium tracking-normal normal-case whitespace-normal text-surface opacity-0 shadow-dropdown transition delay-0 group-hover/tip:opacity-100 group-hover/tip:delay-300 group-focus-visible/tip:opacity-100 group-focus-visible/tip:delay-0 motion-reduce:transition-none bottom-full left-1/2 mb-1.5 -translate-x-1/2';

    // Track ID -> { ts, promise }
    const mdbCache = new Map();

    // Track ID -> { ts, t (1 = found by the text search), p: [ [ title, url ] ] }
    // A copy is kept in memory for the reads (one per track item). Writes
    // read localStorage again first and merge into it, so two hearthis.at
    // tabs do not overwrite each other's entries; the "storage" event keeps
    // the copy of the other tabs up to date.
    const mdbUsedStore = ( () => {
        let data = null;
        const read = () => {
            let parsed = null;
            try {
                parsed = JSON.parse( localStorage.getItem( MDB_USED_KEY ) || 'null' );
            } catch ( e ) {}
            return parsed && typeof parsed === 'object' && !Array.isArray( parsed ) ? parsed : {};
        };
        // Broken entries (null, numbers, no ts) sort as the oldest and go first.
        const tsOf = ( entry ) => ( entry && typeof entry.ts === 'number' ? entry.ts : 0 );
        const write = ( next ) => {
            const ids = Object.keys( next );
            if ( ids.length > MDB_USED_MAX ) {
                ids.sort( ( a, b ) => tsOf( next[ a ] ) - tsOf( next[ b ] ) )
                    .slice( 0, ids.length - MDB_USED_MAX )
                    .forEach( ( id ) => delete next[ id ] );
            }
            for ( let attempt = 0; attempt < 2; attempt++ ) {
                try {
                    localStorage.setItem( MDB_USED_KEY, JSON.stringify( next ) );
                    return next;
                } catch ( e ) {
                    // Quota full (the site's own data counts too): drop the
                    // older half and try once more.
                    log( 'MixesDB used cache: could not save, dropping the older half:', e );
                    const keep = Object.keys( next ).sort( ( a, b ) => tsOf( next[ b ] ) - tsOf( next[ a ] ) );
                    keep.slice( Math.ceil( keep.length / 2 ) ).forEach( ( id ) => delete next[ id ] );
                }
            }
            return next;
        };
        pageWindow.addEventListener( 'storage', ( event ) => {
            if ( event.key === MDB_USED_KEY ) data = null;
        } );
        return {
            // Answers a check result like mdbCheckTrack() does, or null.
            // Entries are validated: localStorage is writable by the site.
            get( id ) {
                if ( !data ) data = read();
                const entry = Object.prototype.hasOwnProperty.call( data, id ) ? data[ id ] : null;
                if ( !entry || !Array.isArray( entry.p ) || !entry.p.length ) return null;
                const pages = entry.p.filter( ( page ) => Array.isArray( page )
                    && typeof page[ 0 ] === 'string'
                    && typeof page[ 1 ] === 'string' && page[ 1 ].startsWith( 'https://www.mixesdb.com/' ) )
                    .map( ( [ title, url ] ) => ( { title, url } ) );
                if ( !pages.length ) return null;
                return { used: true, viaText: entry.t === 1, pages, cachedTs: entry.ts };
            },
            set( id, result ) {
                const next = read();
                next[ id ] = {
                    ts: Date.now(),
                    t: result.viaText ? 1 : 0,
                    p: result.pages.map( ( page ) => [ page.title, page.url ] ),
                };
                data = write( next );
            },
            delete( id ) {
                const next = read();
                if ( !Object.prototype.hasOwnProperty.call( next, id ) ) return;
                delete next[ id ];
                data = write( next );
            },
        };
    } )();

    // Track IDs whose "Add player URL to MixesDB" link was clicked. They are
    // checked again whenever the tab becomes visible, so the status turns to
    // "used" after the URL was added on MixesDB in the other tab.
    const mdbRecheck = new Set();

    // Read the track off its list item. Both values end up in MixesDB API
    // URLs, so they are validated first: a missing attribute must never turn
    // into a real-looking player URL like "hearthis.at/undefined".
    const trackOf = ( item ) => {
        const id = item.getAttribute( 'data-trackid' ) || '';
        const detail = item.getAttribute( 'data-detail' ) || '';
        if ( !/^\d+$/.test( id ) ) return null;
        if ( !/^\/[^\/?#\s]+\/[^\/?#\s]+\/$/.test( detail ) ) return null;
        if ( /\/(undefined|null|NaN)\//.test( detail ) ) return null;
        // Length in whole seconds, the same number in data-duration and
        // data-length on list items and on the player page's own item
        // (checked 2026-12-05: 3300 for a track listed as "55:00"). Only
        // shown in the popup's bar, never part of a URL; null when missing
        // or not a plain positive number.
        const durationRaw = item.getAttribute( 'data-duration' ) || item.getAttribute( 'data-length' ) || '';
        const duration = /^\d+$/.test( durationRaw ) && +durationRaw > 0 ? +durationRaw : null;
        return {
            id,
            detail,
            title: ( item.getAttribute( 'data-playlist-title' ) || '' ).trim(),
            duration,
        };
    };

    // Tiny queue so only MDB_MAX_PARALLEL checks run at the same time.
    let mdbRunning = 0;
    const mdbQueue = [];
    const mdbPump = () => {
        while ( mdbRunning < MDB_MAX_PARALLEL && mdbQueue.length ) {
            const { job, resolve, reject } = mdbQueue.shift();
            mdbRunning++;
            job().then( resolve, reject ).finally( () => {
                mdbRunning--;
                mdbPump();
            } );
        }
    };
    const mdbSchedule = ( job ) => new Promise( ( resolve, reject ) => {
        mdbQueue.push( { job, resolve, reject } );
        mdbPump();
    } );

    // Set by a 429: no request starts before this time.
    let mdbPausedUntil = 0;
    const sleep = ( ms ) => new Promise( ( resolve ) => setTimeout( resolve, ms ) );

    const mdbApi = async ( params ) => {
        const url = MDB_API + '?' + new URLSearchParams( { format: 'json', ...params } );
        for ( let attempt = 0; ; attempt++ ) {
            const wait = mdbPausedUntil - Date.now();
            if ( wait > 0 ) await sleep( wait );
            log( 'MixesDB API:', url );
            const response = await fetch( url );
            if ( response.status === 429 && attempt < MDB_RETRIES ) {
                // The rate limit counts all requests, so pause all of them.
                const pause = 1000 * 2 ** attempt;
                mdbPausedUntil = Math.max( mdbPausedUntil, Date.now() + pause );
                log( 'MixesDB rate limit (HTTP 429), retrying in', pause, 'ms:', url );
                continue;
            }
            if ( !response.ok ) throw new Error( 'HTTP ' + response.status );
            return response.json();
        }
    };

    // keywords: the player URL without protocol, "www." and trailing slash,
    // e.g. "hearthis.at/upmix/some-mix" or "hearthis.at/14785880".
    const mdbPlayerSearch = async ( keywords ) => {
        const data = await mdbApi( { action: 'mixesdb_player_search', url: keywords } );
        const pages = data && data.mixesdb_player_search;
        if ( !Array.isArray( pages ) ) throw new Error( 'unexpected player search answer' );
        return pages;
    };

    // origin=* is MediaWiki's anonymous CORS mode for action=query.
    const mdbTextSearch = async ( phrase ) => {
        const data = await mdbApi( {
            action: 'query',
            list: 'search',
            srprop: 'timestamp',
            srlimit: '5',
            origin: '*',
            srsearch: 'insource:"' + phrase.replace( /(["\\])/g, '\\$1' ) + '"',
        } );
        const pages = data && data.query && data.query.search;
        if ( !Array.isArray( pages ) ) throw new Error( 'unexpected text search answer' );
        return pages;
    };

    // Answers { used, viaText, pages: [ { title, url } ] }, or throws when a
    // request failed.
    const mdbCheckTrack = async ( track ) => {
        const detailKeywords = 'hearthis.at' + track.detail.replace( /\/$/, '' );
        const shortKeywords = 'hearthis.at/' + track.id;
        const [ detailPages, shortPages ] = await Promise.all( [
            mdbPlayerSearch( detailKeywords ),
            mdbPlayerSearch( shortKeywords ),
        ] );
        let pages = detailPages.concat( shortPages );
        let viaText = false;
        if ( !pages.length ) {
            // "upmix/some-mix": the path is what hand-written mirrors share,
            // whatever protocol or "www." they were written with.
            pages = await mdbTextSearch( track.detail.replace( /^\/|\/$/g, '' ) );
            viaText = pages.length > 0;
        }
        // The same page can be found under both URL forms.
        const seen = new Set();
        pages = pages.filter( ( page ) => {
            if ( !page || !page.pageid || seen.has( page.pageid ) ) return false;
            seen.add( page.pageid );
            return true;
        } ).map( ( page ) => ( {
            title: page.title || '',
            // The text search answers without a URL; curid works for every page.
            url: page.url || 'https://www.mixesdb.com/w/?curid=' + page.pageid,
        } ) );
        log( 'MixesDB check', track.detail, pages.length ? 'used' : 'unused', viaText ? '(text search)' : '', pages );
        return { used: pages.length > 0, viaText, pages };
    };

    const mdbCheckCached = ( track ) => {
        const stored = mdbUsedStore.get( track.id );
        if ( stored ) {
            log( 'MixesDB check', track.detail, 'used (cached since', new Date( stored.cachedTs ).toISOString() + ')' );
            return Promise.resolve( stored );
        }
        const hit = mdbCache.get( track.id );
        if ( hit && Date.now() - hit.ts < MDB_CACHE_MS ) return hit.promise;
        const promise = mdbSchedule( () => mdbCheckTrack( track ) );
        mdbCache.set( track.id, { ts: Date.now(), promise } );
        promise.then( ( result ) => {
            if ( result.used && result.pages.length ) mdbUsedStore.set( track.id, result );
        }, () => {} );
        // A failed check is not kept, so the next render tries again. Only
        // this entry: a forced re-check may have put a newer one there.
        promise.catch( () => {
            if ( mdbCache.get( track.id )?.promise === promise ) mdbCache.delete( track.id );
        } );
        return promise;
    };

    // Build the action bar item for one state.
    const makeStatusItem = ( track, state, result, error ) => {
        const isLink = state === 'used' || state === 'unused';
        const el = document.createElement( isLink ? 'a' : 'span' );
        el.className = STATUS_CLASS + ' ' + STATUS_ITEM_CLASSES + ( isLink ? '' : ' ' + STATUS_GREY_CLASSES );
        el.dataset.trackid = track.id;
        el.dataset.state = state;

        let icon, label, tip;
        if ( state === 'used' ) {
            icon = 'fa-circle-check';
            label = 'Player is used on MixesDB';
            tip = result.pages.map( ( page ) => page.title ).join( ' · ' );
            if ( result.pages.length > 1 ) tip = result.pages.length + ' pages: ' + tip;
            if ( result.viaText ) tip += ' (found in the page text, probably as a mirror URL)';
            // Shows where a wrong green comes from (e.g. the page was deleted
            // since). The whole cache is cleared in the console with
            // localStorage.removeItem( 'htHelperMixesdbUsed' ).
            if ( result.cachedTs ) tip += ' · cached ' + new Date( result.cachedTs ).toLocaleDateString();
            el.href = result.pages[ 0 ].url;
        } else if ( state === 'unused' ) {
            icon = 'fa-circle-plus';
            label = MIXESDB_ADD_LABEL;
            tip = 'Searches the title on MixesDB and copies the player URL';
            el.href = mixesdbUrl( track.title, playerUrlOf( track ) );
        } else if ( state === 'failed' ) {
            icon = 'fa-triangle-exclamation';
            label = 'MixesDB check failed';
            tip = String( error && error.message || error || 'unknown error' );
        } else {
            icon = 'fa-spinner-third fa-spin';
            label = 'Checking MixesDB…';
            tip = 'Searching the player URL on MixesDB';
        }

        if ( el.tagName === 'A' ) {
            // "used": the MixesDB page in a new tab, so the hearthis.at page
            // stays open. "unused": the MixesDB popup window on a plain click
            // (below); the target is the fallback for Shift/Ctrl/Alt clicks,
            // which are left to the browser, and for a blocked popup.
            el.target = '_blank';
            el.rel = 'noopener';
            el.addEventListener( 'click', ( event ) => {
                // Keep site handlers on the track item from acting on it.
                event.stopPropagation();
                if ( state !== 'unused' ) return;
                copyPlayerUrl( track );
                mdbCache.delete( track.id );
                mdbRecheck.add( track.id );
                if ( event.button !== 0 || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey ) return;
                // Closing the popup checks the track again, in case its
                // URL was added meanwhile. Blocked popup: the link's own
                // target (new tab) takes over.
                if ( openMixesdbPopup( track, el.href, recheckClickedTracks ) ) event.preventDefault();
            } );
        }

        const i = document.createElement( 'i' );
        i.setAttribute( 'aria-hidden', 'true' );
        i.className = 'far ' + icon + ' text-sm';
        const text = document.createElement( 'span' );
        text.textContent = label;
        const tooltip = document.createElement( 'span' );
        tooltip.setAttribute( 'aria-hidden', 'true' );
        tooltip.className = TOOLTIP_CLASSES;
        tooltip.textContent = tip;
        el.setAttribute( 'aria-label', label );
        el.append( i, text, tooltip );
        return el;
    };

    // Put the pill for this state in front of the host (an action bar or the
    // box below the player page title), replacing an older one.
    const setStatus = ( host, track, state, result, error ) => {
        const pill = makeStatusItem( track, state, result, error );
        const old = host.querySelector( ':scope > .' + STATUS_CLASS );
        if ( old ) old.replaceWith( pill );
        else host.prepend( pill );
    };

    // Check the track of the list item and show its status in the host.
    const checkStatus = ( host, item, force = false ) => {
        const track = trackOf( item );
        const old = host.querySelector( ':scope > .' + STATUS_CLASS );
        if ( !track ) {
            if ( old ) old.remove();
            log( 'Track item without a valid ID or URL, not checked:', item.getAttribute( 'data-trackid' ), item.getAttribute( 'data-detail' ) );
            return;
        }
        // Already shown for this track (the site may reuse an item for
        // another track, hence the ID comparison).
        if ( !force && old && old.dataset.trackid === track.id ) return;
        if ( force ) {
            mdbCache.delete( track.id );
            mdbUsedStore.delete( track.id );
        }
        setStatus( host, track, 'checking' );
        mdbCheckCached( track ).then( ( result ) => {
            if ( !host.isConnected || trackOf( item )?.id !== track.id ) return;
            setStatus( host, track, result.used ? 'used' : 'unused', result );
            if ( result.used ) mdbRecheck.delete( track.id );
        } ).catch( ( error ) => {
            console.info( '[hearthis.at Upload Helper] MixesDB check failed for', track.detail, error );
            if ( !host.isConnected || trackOf( item )?.id !== track.id ) return;
            setStatus( host, track, 'failed', null, error );
        } );
    };

    const checkActionBar = ( bar, force = false ) => {
        const item = bar.closest( '[data-trackid][data-detail]' );
        // The player page's own track: see the section comment.
        if ( !item || item.querySelector( 'h1' ) ) return;
        checkStatus( bar, item, force );
    };

    // Bars are checked once they come near the viewport (see MDB_MAX_PARALLEL).
    // Background tabs render nothing, so their bars wait until the tab is
    // shown - no MixesDB requests for a list nobody looks at.
    const mdbObservedBars = new WeakSet();
    const mdbBarObserver = new IntersectionObserver( ( entries ) => {
        entries.forEach( ( entry ) => {
            if ( !entry.isIntersecting ) return;
            mdbBarObserver.unobserve( entry.target );
            checkActionBar( entry.target );
        } );
    }, { rootMargin: '300px 0px' } );

    const watchActionBar = ( bar ) => {
        // Already checked: checkActionBar() returns at once for the same
        // track, and checks again if the site reused the item for another.
        if ( bar.querySelector( ':scope > .' + STATUS_CLASS ) ) {
            checkActionBar( bar );
            return;
        }
        if ( mdbObservedBars.has( bar ) ) return;
        mdbObservedBars.add( bar );
        mdbBarObserver.observe( bar );
    };

    // Check the tracks whose "Add" link was used, in the lists and below the
    // player page title alike. Runs when the MixesDB popup is closed and when
    // the tab is shown again (back from a MixesDB tab).
    function recheckClickedTracks() {
        if ( !mdbRecheck.size ) return;
        document.querySelectorAll( '.' + STATUS_CLASS + '[data-state="unused"]' ).forEach( ( pill ) => {
            if ( !mdbRecheck.has( pill.dataset.trackid ) ) return;
            const host = pill.parentElement;
            const item = host && host.closest( '[data-trackid][data-detail]' );
            if ( item ) checkStatus( host, item, true );
        } );
    }

    document.addEventListener( 'visibilitychange', () => {
        if ( document.visibilityState === 'visible' ) recheckClickedTracks();
    } );

    /*
     * Hide players used on MixesDB
     *
     * A "Hide players used on MixesDB" checkbox on top of the first track list
     * of the page (right before its <ul>; on profiles that is below the
     * site's genre filter bar). On, it hides every track of the lists whose
     * player is on MixesDB, so only the ones still to add are left. The
     * choice is kept in localStorage and applies to every page.
     * - "Used" is the pill's verdict once there is one; before that (the bar
     *   was not near the viewport yet) the permanent used cache, so cached
     *   tracks vanish at once, without waiting for their check. Tracks never
     *   checked are checked as they scroll into view and vanish then.
     * - Hidden via inline "display: none !important": the site's Tailwind
     *   utilities are !important in a cascade layer, which no stylesheet
     *   rule of ours can beat (see "Mehr Hörer erreichen"). The marker
     *   attribute says which items WE hid, so only those are shown again.
     * - The player page's own track is never hidden.
     * - Runs from scan(): our pills going in are DOM mutations, so a fresh
     *   "used" is applied within one scan. The count text is only written when
     *   it changed, or the write itself would trigger the next scan forever.
     */

    const HIDE_USED_KEY = 'htHelperHideUsed';
    const HIDE_BAR_CLASS = 'ht-helper-hide-used';
    const HIDDEN_ATTR = 'data-ht-helper-hidden';

    const HIDE_CSS = `
        .${ HIDE_BAR_CLASS } {
            display: flex; align-items: center; gap: 10px;
            font-size: 13px; line-height: 1.4;
        }
        .${ HIDE_BAR_CLASS } label {
            display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
        }
        .${ HIDE_BAR_CLASS } input { margin: 0; accent-color: var(--color-ok, #046c4e); }
        .${ HIDE_BAR_CLASS } .ht-helper-hide-used-count { opacity: 0.6; }
    `;

    let hideUsed = false;
    try {
        hideUsed = localStorage.getItem( HIDE_USED_KEY ) === '1';
    } catch ( e ) {}

    // The list tracks (the ones with an action bar), in page order, without
    // the player page's own track.
    const listItems = () => {
        const items = new Set();
        document.querySelectorAll( SEL_ACTION_BAR ).forEach( ( bar ) => {
            const item = bar.closest( '[data-trackid][data-detail]' );
            if ( item && !item.querySelector( 'h1' ) ) items.add( item );
        } );
        return [ ...items ];
    };

    const isUsedItem = ( item ) => {
        const pill = item.querySelector( '[data-player-actions] > .' + STATUS_CLASS );
        const track = trackOf( item );
        if ( pill && track && pill.dataset.trackid === track.id && ( pill.dataset.state === 'used' || pill.dataset.state === 'unused' ) ) {
            return pill.dataset.state === 'used';
        }
        return !!track && !!mdbUsedStore.get( track.id );
    };

    const makeHideBar = () => {
        const bar = document.createElement( 'div' );
        bar.className = HIDE_BAR_CLASS;
        const label = document.createElement( 'label' );
        const box = document.createElement( 'input' );
        box.type = 'checkbox';
        box.checked = hideUsed;
        box.addEventListener( 'change', () => {
            hideUsed = box.checked;
            try {
                localStorage.setItem( HIDE_USED_KEY, hideUsed ? '1' : '0' );
            } catch ( e ) {}
            log( 'Hide players used on MixesDB:', hideUsed );
            applyHideUsed();
        } );
        label.append( box, document.createTextNode( 'Hide players used on MixesDB' ) );
        const count = document.createElement( 'span' );
        count.className = 'ht-helper-hide-used-count';
        bar.append( label, count );
        return bar;
    };

    function applyHideUsed() {
        const items = listItems();
        let hidden = 0;
        items.forEach( ( item ) => {
            if ( hideUsed && isUsedItem( item ) ) {
                hidden++;
                if ( item.hasAttribute( HIDDEN_ATTR ) ) return;
                item.setAttribute( HIDDEN_ATTR, '' );
                item.style.setProperty( 'display', 'none', 'important' );
            } else if ( item.hasAttribute( HIDDEN_ATTR ) ) {
                item.removeAttribute( HIDDEN_ATTR );
                item.style.removeProperty( 'display' );
            }
        } );

        // One checkbox, on top of the first list. Moved when the site
        // renders another page (AJAX navigation) or the list was replaced.
        let bar = document.querySelector( '.' + HIDE_BAR_CLASS );
        if ( !items.length ) {
            if ( bar ) bar.remove();
            return;
        }
        const list = items[ 0 ].parentElement;
        if ( !bar || bar.nextElementSibling !== list ) {
            if ( bar ) bar.remove();
            bar = makeHideBar();
            list.before( bar );
        }
        const box = bar.querySelector( 'input' );
        if ( box.checked !== hideUsed ) box.checked = hideUsed;
        const count = bar.querySelector( '.ht-helper-hide-used-count' );
        const text = hideUsed && hidden ? hidden + ' hidden' : '';
        if ( count.textContent !== text ) count.textContent = text;
    }

    // Another tab switched it: follow.
    pageWindow.addEventListener( 'storage', ( event ) => {
        if ( event.key !== HIDE_USED_KEY ) return;
        hideUsed = event.newValue === '1';
        applyHideUsed();
    } );

    /*
     * No automatic playback of the next track
     *
     * When a track ends, the site's pagePlayer calls playNext(), which clicks
     * the "Next sound" button (button.play_next) after 2 s. That runs
     * playNextTrack(), which picks the queue, the next track on the page or a
     * related track. pagePlayer.config.playNext is the site's own switch for
     * this; playNext() is also replaced with a no-op as a second barrier.
     * The "Next sound" button itself stays usable, because it calls
     * playNextTrack() directly and not pagePlayer.playNext().
     */

    const NO_AUTONEXT = '__htHelperNoAutoNext';

    const disableAutoNext = () => {
        const pp = pageWindow.pagePlayer;
        if ( !pp || !pp.config ) return;
        pp.config.playNext = false;
        // Re-apply if the site ever re-creates pagePlayer or its method.
        if ( !pp.playNext || !pp.playNext[ NO_AUTONEXT ] ) {
            const noop = () => false;
            noop[ NO_AUTONEXT ] = true;
            pp.playNext = noop;
        }
    };

    /*
     * Header "Upload" link in the same tab
     *
     * The site marks it target="_blank". It also has the class
     * "no-ajaxloader", so without the target it is a normal page load in
     * the current tab.
     */

    const SEL_UPLOAD_LINK = 'a[href="/upload/"][target="_blank"]';

    /*
     * No "Mehr Hörer erreichen" button in the action bars
     *
     * Logged in, every own track's action bar carries the paid promotion
     * button (data-player-action="highlight", rocket icon). Hidden, not
     * removed, in case the site's own code still looks for it.
     * A stylesheet rule cannot do it: hearthis.at's Tailwind utilities are
     * "!important" inside "@layer utilities" (".inline-flex"), and a layered
     * !important beats every unlayered rule, even an !important one (tested
     * 2026-11-28). Only an inline !important style wins over it.
     */

    const SEL_HIGHLIGHT = '[data-player-actions] [data-player-action="highlight"]';

    const hideHighlight = ( button ) => {
        button.style.setProperty( 'display', 'none', 'important' );
    };

    const fixUploadLink = ( link ) => {
        link.removeAttribute( 'target' );
    };

    /*
     * ⌘+Click opens links in a new tab again
     *
     * The site's AJAX navigation handler
     *   jQuery(document).on("click", ".ajaxloader", ...)
     * only skips clicks with Shift, Ctrl or Alt, but not with ⌘ (metaKey).
     * So on macOS a ⌘+Click is swallowed (preventDefault) and the page is
     * loaded via AJAX in the same tab. All other site click handlers already
     * ignore metaKey clicks.
     * Fix: on ⌘+Click on a real link, stop the event in the capture phase on
     * window, before it reaches any site handler. The default action is not
     * prevented, so the browser opens the link in a new tab as usual.
     * The script runs at document-start so this window listener is
     * registered before any of the site's own window capture listeners.
     *
     * Second barrier: the current tab still navigated in real use, through a
     * path that could not be reproduced (logged out, all tested links were
     * fine). Practically all site navigation goes through loadAjaxUrl(), so
     * for a short moment after a ⌘+Click on a link, loadAjaxUrl() calls are
     * ignored. mousedown/mouseup with ⌘ are stopped as well, because some
     * site handlers act on mouseup (e.g. ".nav-tabs li a"), before the click.
     */

    const META_GUARD_MS = 1000;
    const AJAX_GUARD = '__htHelperMetaGuard';
    let metaClickUntil = 0;

    // Returns the link if the event is a ⌘+primary-button press on a real
    // link (not an in-page anchor or a javascript: pseudo link).
    const metaLinkOf = ( event ) => {
        if ( !event.metaKey || event.button !== 0 ) return null;
        const link = event.target.closest && event.target.closest( 'a[href]' );
        if ( !link ) return null;
        const href = link.getAttribute( 'href' ).trim();
        if ( !href || href.startsWith( '#' ) || /^javascript:/i.test( href ) ) return null;
        return link;
    };

    [ 'mousedown', 'mouseup', 'click' ].forEach( ( type ) => {
        pageWindow.addEventListener( type, ( event ) => {
            if ( !metaLinkOf( event ) ) return;
            metaClickUntil = Date.now() + META_GUARD_MS;
            event.stopImmediatePropagation();
        }, true );
    } );

    // Wrap the site's global loadAjaxUrl() (a plain function declaration in
    // the site's footer script, so replacing window.loadAjaxUrl also changes
    // what the site's own calls reach). Called from scan(), because the site
    // defines it after this script starts.
    const guardAjaxNavigation = () => {
        const original = pageWindow.loadAjaxUrl;
        if ( typeof original !== 'function' || original[ AJAX_GUARD ] ) return;
        const guarded = function ( ...args ) {
            if ( Date.now() < metaClickUntil ) return false;
            return original.apply( this, args );
        };
        guarded[ AJAX_GUARD ] = true;
        pageWindow.loadAjaxUrl = guarded;
    };

    /*
     * Main loop
     */

    const scan = () => {
        guardAjaxNavigation();
        disableAutoNext();
        document.querySelectorAll( SEL_UPLOAD_LINK ).forEach( fixUploadLink );
        document.querySelectorAll( SEL_PRIVATE ).forEach( applyPrivate );
        document.querySelectorAll( SEL_BITRATE ).forEach( applyBitrate );
        document.querySelectorAll( SEL_PLAYER_TITLE ).forEach( addMixesdbLink );
        document.querySelectorAll( SEL_HIGHLIGHT ).forEach( hideHighlight );
        document.querySelectorAll( SEL_ACTION_BAR ).forEach( watchActionBar );
        applyHideUsed();
    };

    // Upload forms appear only after a file is chosen, and AJAX navigation
    // swaps page content without a reload, so keep watching the page.
    // setTimeout instead of requestAnimationFrame, because rAF pauses in
    // background tabs (uploads often finish while the tab is in the back).
    // Started on DOMContentLoaded, because the script runs at document-start
    // (for the ⌘+Click listeners) when document.body does not exist yet.
    const start = () => {
        const style = document.createElement( 'style' );
        style.textContent = STATUS_CSS + POPUP_CSS + HIDE_CSS;
        document.head.append( style );

        let queued = false;
        new MutationObserver( () => {
            if ( queued ) return;
            queued = true;
            setTimeout( () => {
                queued = false;
                scan();
            }, 50 );
        } ).observe( document.body, { childList: true, subtree: true } );

        scan();
    };

    if ( document.readyState === 'loading' ) {
        document.addEventListener( 'DOMContentLoaded', start, { once: true } );
    } else {
        start();
    }
} )();
