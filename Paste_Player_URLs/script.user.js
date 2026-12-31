// ==UserScript==
// @name         Paste Player URLs (by Subfader)
// @namespace    https://github.com/Subfader/Mixes-userscripts
// @author       Subfader
// @version      2026.12.31.2
// @description  MixesDB edit page: adds a "Paste player URL" button in a second row of the edit toolbar. It reads player URLs from the clipboard, puts them into the {{Player}} template (creates the template if the page has none) and saves the page. Search pages: the edit icon of a result opens in the same tab.
// @homepageURL  https://www.mixesdb.com/w/Help:MixesDB_userscripts
// @supportURL   https://discord.com/channels/1258107262833262603/1261652394799005858
// @updateURL    https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/Paste_Player_URLs/script.user.js
// @downloadURL  https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/Paste_Player_URLs/script.user.js
// @match        https://www.mixesdb.com/w/*
// @match        https://mixesdb.com/w/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=mixesdb.com
// @noframes
// @grant        none
// @run-at       document-idle
// ==/UserScript==

// @match covers every wiki page (/w/*) because edit URLs come in several
// shapes (index.php?title=…&action=edit, …&action=submit after "Show
// preview"). The script checks mw.config "wgAction" /
// "wgCanonicalSpecialPageName" itself and does nothing on other pages.
//
// @grant none is needed: the toolbar is MediaWiki's WikiEditor, reachable only
// through the page's own "mw" and jQuery objects.
//
// @noframes is fine for the hearthis.at Upload Helper's "Add" popup: that is a
// popup WINDOW (a normal top-level MixesDB page), not an iframe. MixesDB
// refuses to put edit pages into frames anyway (X-Frame-Options: DENY).

(function() {

    /*
     * Wikitext logic (no DOM access, so it can be tested outside the browser)
     */

    // Short platform tags appended to the version titles in mode=multi when a
    // version gets a mirror, e.g. "Version 2" -> "Version 2 (HT)" / "Version 2 (SC)".
    // Unknown hosts fall back to the bare domain.
    const PLATFORM_TAGS = {
        'hearthis.at': 'HT',
        'hearthis.audio': 'HT',
        'soundcloud.com': 'SC',
        'mixcloud.com': 'MC',
        'youtube.com': 'YT',
        'youtu.be': 'YT',
        'archive.org': 'IA',
        'bandcamp.com': 'BC',
        'open.spotify.com': 'Spotify',
        'vimeo.com': 'Vimeo',
        'music.apple.com': 'Apple',
        'podcasts.apple.com': 'Apple',
    };

    // Host without "www." / "m." etc. for tag lookup and duplicate checks.
    const hostOf = ( url ) => {
        try {
            return new URL( url ).hostname.replace( /^(www|m)\./, '' );
        } catch ( e ) {
            return '';
        }
    };

    const platformTag = ( url ) => {
        const host = hostOf( url );
        if ( PLATFORM_TAGS[ host ] ) {
            return PLATFORM_TAGS[ host ];
        }
        // Subdomains like "artist.bandcamp.com" -> look up "bandcamp.com".
        const base = host.split( '.' ).slice( -2 ).join( '.' );
        return PLATFORM_TAGS[ base ] || host;
    };

    // Comparable form of a URL: no protocol, no "www.", no trailing slash,
    // lower case. Used so a URL that is already in the template is not added twice.
    const normUrl = ( url ) => url.trim()
        .replace( /^https?:\/\//i, '' )
        .replace( /^www\./i, '' )
        .replace( /\/+$/, '' )
        .toLowerCase();

    // Pull every http(s) URL out of the clipboard text, in order, without
    // duplicates. Trailing punctuation from copied prose is cut off.
    const extractUrls = ( text ) => {
        const found = ( text || '' ).match( /https?:\/\/[^\s<>"'|{}\[\]]+/gi ) || [];
        const seen = new Set();
        const out = [];
        for ( let url of found ) {
            url = url.replace( /[.,;:!?)]+$/, '' );
            const key = normUrl( url );
            if ( !seen.has( key ) ) {
                seen.add( key );
                out.push( url );
            }
        }
        return out;
    };

    // Find the first {{Player…}} call (not {{Player/…}} sub-templates).
    // Returns { start, end, inner } where text.slice(start, end) is the whole
    // call including braces and "inner" is everything between "{{Player" and "}}".
    // Braces are counted so nested templates inside the call don't end it early.
    const findPlayer = ( text ) => {
        const re = /\{\{\s*[Pp]layer\s*(?=\||\}\})/g;
        const m = re.exec( text );
        if ( !m ) {
            return null;
        }
        let depth = 0;
        for ( let i = m.index; i < text.length - 1; i++ ) {
            if ( text[ i ] === '{' && text[ i + 1 ] === '{' ) {
                depth++;
                i++;
            } else if ( text[ i ] === '}' && text[ i + 1 ] === '}' ) {
                depth--;
                i++;
                if ( depth === 0 ) {
                    return {
                        start: m.index,
                        end: i + 1,
                        inner: text.slice( m.index + m[ 0 ].length, i - 1 ),
                    };
                }
            }
        }
        // Unclosed template: treat as not found rather than mangling the page.
        return null;
    };

    // Split template content at top-level "|" (ignores pipes inside nested
    // {{…}}, [[…]] and <!-- … -->). The part before the first pipe is dropped.
    const splitParams = ( inner ) => {
        const parts = [];
        let cur = '';
        let depth = 0;
        let started = false;
        for ( let i = 0; i < inner.length; i++ ) {
            const two = inner.substr( i, 2 );
            if ( inner.startsWith( '<!--', i ) ) {
                const close = inner.indexOf( '-->', i );
                const stop = close === -1 ? inner.length : close + 3;
                cur += inner.slice( i, stop );
                i = stop - 1;
                continue;
            }
            if ( two === '{{' || two === '[[' ) {
                depth++;
                cur += two;
                i++;
                continue;
            }
            if ( ( two === '}}' || two === ']]' ) && depth > 0 ) {
                depth--;
                cur += two;
                i++;
                continue;
            }
            if ( inner[ i ] === '|' && depth === 0 ) {
                if ( started ) {
                    parts.push( cur );
                }
                started = true;
                cur = '';
                continue;
            }
            cur += inner[ i ];
        }
        if ( started ) {
            parts.push( cur );
        }
        return parts.map( ( p ) => p.trim() );
    };

    // "name=value" -> { name, value }, positional -> null.
    const namedParam = ( part ) => {
        const m = part.match( /^([^=\s]+)\s*=\s*([\s\S]*)$/ );
        return m ? { name: m[ 1 ], value: m[ 2 ] } : null;
    };

    // Turn the template content into
    //   globals: params before the first URL (mode=…, h=…), as raw strings
    //   entries: one per URL, { url, params: [raw "name=value" strings] }
    // Named params written after a URL belong to that URL's line
    // ("|https://…|t2=Version 2"). MixesDB's native player reads them per line,
    // which is why the titles stay with their URL and are not renumbered.
    //   numbered: true when the URLs were written with an explicit index ("|1=https://…"),
    //             so buildPlayer() writes them back the same way
    const parsePlayer = ( inner ) => {
        const globals = [];
        const entries = [];
        let numbered = false;
        for ( const part of splitParams( inner ) ) {
            if ( part === '' ) {
                continue;
            }
            const named = namedParam( part );
            // "|1=https://…" is a URL given by explicit index: store it as a
            // plain URL and remember the style. buildPlayer() numbers all URLs
            // afresh, so inserting new URLs in front can't clash with an old "1=".
            if ( named && /^\d+$/.test( named.name ) && /^https?:\/\//i.test( named.value ) ) {
                numbered = true;
                entries.push( { url: named.value.trim(), params: [] } );
            } else if ( named && /^https?:\/\//i.test( named.name ) ) {
                // An unnumbered URL with "=" in its query, e.g. Apple Podcasts
                // "…/id1267284555?i=1000471065615". It looks like "name=value",
                // but was meant as a URL line. (MediaWiki itself does read it as
                // a named param - buildPlayer() therefore writes it numbered.)
                entries.push( { url: part, params: [] } );
            } else if ( named ) {
                if ( entries.length ) {
                    entries[ entries.length - 1 ].params.push( part );
                } else {
                    globals.push( part );
                }
            } else {
                entries.push( { url: part, params: [] } );
            }
        }
        takeBareTitle( entries );
        return { globals, entries, numbered };
    };

    // A player URL as opposed to a title like "same" or "Part 1": with
    // protocol, protocol-relative, or a bare "host.tld/…".
    const looksLikeUrl = ( s ) => /^(https?:)?\/\//i.test( s ) || /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\//i.test( s );

    // Single player whose title was written WITHOUT a name:
    //   {{Player|https://…|same}}   (or numbered: {{Player|1=https://…|2=same}})
    // Template:Player reads positional 2 as the title of its only player
    // ({{{2|{{{t|{{{t1|}}}}}}}}} in the single-player branch). Once a second
    // URL is added, MediaWiki hands positional 2 to the players as the SECOND
    // URL, and the title would become a broken player line ("|same").
    // So the title is taken off as entry.bareTitle here, and buildPlayer()
    // writes it back named after its player's new position ("|t2=same" when
    // one URL went on top, user request 2026-12-05, see rev 1239550 of
    // "2004-07-16 - Ben Liebrand - In The Mix").
    // Only for exactly one URL plus one non-URL positional: with several URLs,
    // positional params are URL slots and stay as they are.
    const takeBareTitle = ( entries ) => {
        if ( !entries.length || !looksLikeUrl( entries[ 0 ].url ) ) {
            return;
        }
        if ( entries.length === 2 && !looksLikeUrl( entries[ 1 ].url ) ) {
            const title = entries.pop();
            entries[ 0 ].bareTitle = title.url;
            // Named params written after the title still belong to the player.
            entries[ 0 ].params.push( ...title.params );
            return;
        }
        if ( entries.length === 1 ) {
            const params = entries[ 0 ].params;
            const i = params.findIndex( ( p ) => {
                const named = namedParam( p );
                return named && named.name === '2' && !looksLikeUrl( named.value.trim() );
            } );
            if ( i !== -1 ) {
                entries[ 0 ].bareTitle = namedParam( params[ i ] ).value.trim();
                params.splice( i, 1 );
            }
        }
    };

    // Apple Podcasts stays the first player: a pasted hearthis (or any other)
    // URL goes below it, not above. Usually Apple Podcasts is the original
    // source of a podcast episode and the other URLs are re-uploads of it.
    const isApplePodcasts = ( url ) => hostOf( url ) === 'podcasts.apple.com';

    // Insert new entries at "pos", keeping Apple Podcasts on top: new Apple
    // Podcasts URLs go exactly at "pos", all other new URLs go below the
    // Apple Podcasts lines found at "pos". "skipOne" limits that to a single
    // line (mode=multi, where the next Apple Podcasts line can belong to
    // another version).
    const insertEntries = ( entries, pos, newEntries, skipOne ) => {
        const apple = newEntries.filter( ( e ) => isApplePodcasts( e.url ) );
        const other = newEntries.filter( ( e ) => !isApplePodcasts( e.url ) );
        let after = pos;
        while ( after < entries.length && isApplePodcasts( entries[ after ].url ) ) {
            after++;
            if ( skipOne ) {
                break;
            }
        }
        entries.splice( after, 0, ...other );
        entries.splice( pos, 0, ...apple );
    };

    // Current mode=… value ('' when none). Looks at all params, just in case
    // someone wrote mode= after the URLs.
    const getMode = ( player ) => {
        const all = player.globals.concat( ...player.entries.map( ( e ) => e.params ) );
        for ( const p of all ) {
            const named = namedParam( p );
            if ( named && named.name === 'mode' ) {
                return named.value.trim();
            }
        }
        return '';
    };

    const setMode = ( player, mode ) => {
        player.globals = player.globals.filter( ( p ) => {
            const named = namedParam( p );
            return !( named && named.name === 'mode' );
        } );
        player.entries.forEach( ( e ) => {
            e.params = e.params.filter( ( p ) => {
                const named = namedParam( p );
                return !( named && named.name === 'mode' );
            } );
        } );
        player.globals.unshift( 'mode=' + mode );
    };

    // Build the template in the multi-line style used on MixesDB:
    //   {{Player|mode=mirrors
    //    |https://…
    //    |https://…|t2=Version 2
    //   }}
    // A template that had its URLs numbered ("|1=https://…") keeps that style,
    // renumbered from 1 in the new order. A URL with "=" in it (Apple Podcasts
    // "?i=…") forces the numbered style for the whole template: unnumbered,
    // MediaWiki would read "https://…?i" as the name of a named param and
    // the URL would be lost.
    const buildPlayer = ( player ) => {
        const numbered = player.numbered || player.entries.some( ( e ) => e.url.includes( '=' ) );
        let out = '{{Player';
        if ( player.globals.length ) {
            out += '|' + player.globals.join( '|' );
        }
        out += '\n';
        const several = player.entries.length > 1;
        player.entries.forEach( ( e, i ) => {
            const url = numbered ? `${ i + 1 }=${ e.url }` : e.url;
            // Unnamed title of a single player (see takeBareTitle): named after
            // the player's position once there are several, right behind the
            // URL. Alone it stays as it was.
            let params = e.params;
            if ( e.bareTitle !== undefined ) {
                const title = several ? `t${ i + 1 }=${ e.bareTitle }`
                    : numbered ? `2=${ e.bareTitle }` : e.bareTitle;
                params = [ title ].concat( params );
            }
            out += ' |' + [ url ].concat( params ).join( '|' ) + '\n';
        } );
        return out + '}}';
    };

    // Where a new template goes: right before the first section heading after
    // "== File details ==" (i.e. below the file details table). Without a
    // File details section: before the first heading. Without any heading: at
    // the end of the text.
    const newPlayerPosition = ( text ) => {
        const headingRe = /^==[^=].*?==\s*$/gm;
        const fileDetails = /^==\s*File details\s*==\s*$/m.exec( text );
        headingRe.lastIndex = fileDetails ? fileDetails.index + fileDetails[ 0 ].length : 0;
        const next = headingRe.exec( text );
        return next ? next.index : text.length;
    };

    // Title param of an entry in mode=multi ("t2=Version 2" -> { index, name, value }).
    const titleParam = ( entry ) => {
        for ( let i = 0; i < entry.params.length; i++ ) {
            const named = namedParam( entry.params[ i ] );
            if ( named && /^t\d*$/.test( named.name ) ) {
                return { index: i, name: named.name, value: named.value.trim() };
            }
        }
        return null;
    };

    // Main transformation. "chooseTarget" is only called for mode=multi:
    // it gets the existing entries and returns the 0-based index of the entry
    // the new URLs mirror, -1 to append them as new versions, or null to cancel.
    // Returns { text, selStart, selEnd, message } or { error }.
    const addUrls = ( text, urls, chooseTarget ) => {
        const found = findPlayer( text );

        // No template yet: create one.
        if ( !found ) {
            const player = { globals: [], entries: [] };
            insertEntries( player.entries, 0, urls.map( ( url ) => ( { url, params: [] } ) ) );
            if ( urls.length > 1 ) {
                setMode( player, 'mirrors' );
            }
            const block = buildPlayer( player );
            const pos = newPlayerPosition( text );
            let before = text.slice( 0, pos );
            const after = text.slice( pos );
            // Exactly one blank line above, and one below when a heading follows.
            before = before.replace( /\s*$/, '' );
            const lead = before ? '\n\n' : '';
            const tail = after ? '\n\n' : '\n';
            const selStart = before.length + lead.length;
            return {
                text: before + lead + block + tail + after,
                selStart,
                selEnd: selStart + block.length,
                message: 'Player template added.',
            };
        }

        const player = parsePlayer( found.inner );
        const known = new Set( player.entries.map( ( e ) => normUrl( e.url ) ) );
        const fresh = urls.filter( ( url ) => !known.has( normUrl( url ) ) );
        if ( !fresh.length ) {
            return { error: 'All clipboard URLs are already in the Player template.' };
        }
        const mode = getMode( player );

        if ( mode === 'multi' && player.entries.length ) {
            const target = chooseTarget( player.entries );
            if ( target === null || target === undefined ) {
                return { error: 'Cancelled.' };
            }
            if ( target === -1 ) {
                // New versions at the end, without title.
                player.entries.push( ...fresh.map( ( url ) => ( { url, params: [] } ) ) );
            } else {
                // Mirror of an existing version: new URLs go right above it and
                // get the same title, each title tagged with its platform.
                // When that version is an Apple Podcasts URL, they go right below it.
                const entry = player.entries[ target ];
                const title = titleParam( entry );
                const newEntries = fresh.map( ( url ) => ( { url, params: [] } ) );
                if ( title ) {
                    // Strip an existing "(XX)" tag so it isn't doubled.
                    const base = title.value.replace( /\s*\([^()]*\)\s*$/, '' );
                    entry.params[ title.index ] = `${ title.name }=${ base } (${ platformTag( entry.url ) })`;
                    newEntries.forEach( ( e ) => {
                        e.params.push( `${ title.name }=${ base } (${ platformTag( e.url ) })` );
                    } );
                }
                insertEntries( player.entries, target, newEntries, true );
            }
        } else {
            // Empty template, single player or mode=mirrors: new URLs go on top,
            // below Apple Podcasts lines at the top.
            insertEntries( player.entries, 0, fresh.map( ( url ) => ( { url, params: [] } ) ) );
            if ( player.entries.length > 1 && mode !== 'mirrors' ) {
                setMode( player, 'mirrors' );
            }
        }

        const block = buildPlayer( player );
        return {
            text: text.slice( 0, found.start ) + block + text.slice( found.end ),
            selStart: found.start,
            selEnd: found.start + block.length,
            message: `Player template updated (${ fresh.length } URL${ fresh.length > 1 ? 's' : '' } added).`,
        };
    };

    // Export the pure functions for tests outside the browser (deno, see CLAUDE.md in this
    // folder); the browser part below is skipped there. In Tampermonkey "module" is undefined.
    if ( typeof module !== 'undefined' && module.exports ) {
        module.exports = { addUrls, extractUrls, parsePlayer, findPlayer };
        return;
    }

    /*
     * Edit page UI
     */

    const notify = ( msg, type ) => {
        if ( window.mw && mw.notify ) {
            mw.notify( msg, { title: 'Paste Player URLs', type: type || 'info' } );
        } else {
            alert( msg );
        }
    };

    // Ask which existing version the URLs mirror (mode=multi only).
    const askTarget = ( entries ) => {
        const lines = entries.map( ( e, i ) => {
            const title = titleParam( e );
            return `${ i + 1 }: ${ title ? title.value + ' – ' : '' }${ e.url }`;
        } );
        const answer = prompt(
            'The Player uses mode=multi.\n' +
            'Which version is the new URL a mirror of? Enter its number,\n' +
            'or "+" to add it as a new version at the end.\n\n' +
            lines.join( '\n' ),
            entries.length === 1 ? '1' : '',
        );
        if ( answer === null ) {
            return null;
        }
        const a = answer.trim();
        if ( a === '+' ) {
            return -1;
        }
        const n = parseInt( a, 10 );
        return n >= 1 && n <= entries.length ? n - 1 : null;
    };

    const onClick = async ( $textarea ) => {
        let clip;
        try {
            clip = await navigator.clipboard.readText();
        } catch ( e ) {
            notify( 'Could not read the clipboard (permission denied?).', 'error' );
            return;
        }
        const urls = extractUrls( clip );
        if ( !urls.length ) {
            notify( 'No URL found in the clipboard.', 'warn' );
            return;
        }
        const text = $textarea.textSelection( 'getContents' );
        const result = addUrls( text, urls, askTarget );
        if ( result.error ) {
            notify( result.error, 'warn' );
            return;
        }
        // textSelection keeps working if a syntax-highlighting editor replaces the textarea.
        $textarea.textSelection( 'setContents', result.text );
        $textarea.trigger( 'input' );
        $textarea.textSelection( 'setSelection', { start: result.selStart, end: result.selEnd } );
        $textarea.textSelection( 'scrollToCaretPosition' );
        notify( result.message + ' Saving…' );

        // Save right away. A native click on the real save button (instead of
        // form.submit()) runs everything the site hooks onto saving, e.g.
        // MixesDB's edit checks and MediaWiki's "leave page" warning reset.
        const save = document.getElementById( 'wpSave' );
        if ( save ) {
            save.click();
        } else {
            notify( 'Save button not found, please save manually.', 'error' );
        }
    };

    const BUTTON_ID = 'pastePlayerUrl';

    // Second toolbar row for the buttons of all our userscripts. Whichever script
    // comes first creates it. The same function is in MixesDB/script.user.js –
    // change both. The id must not start with "mdb": shared/global.js removes such
    // elements when the URL changes.
    // WikiEditor can only add buttons to its own row, so they are added there and
    // moved here right away. "position" keeps the order fixed, whichever script
    // runs first.
    const moveToUserscriptsRow = ( button, position ) => {
        let row = document.getElementById( 'userscriptsToolbarRow' );
        if ( !row ) {
            row = document.createElement( 'div' );
            row.id = 'userscriptsToolbarRow';
            row.className = 'section'; // WikiEditor's own styles for buttons
            // The label rule undoes the site's big bold text on buttons without an icon.
            row.innerHTML = `<style>
                #userscriptsToolbarRow { clear: both; border-top: 1px solid #eee; }
                #userscriptsToolbarRow .group { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; float: none; border-right: 0; }
                #userscriptsToolbarRow .oo-ui-buttonElement-button { margin: 0; border-radius: 3px; background: #e4e7ea; }
                #userscriptsToolbarRow .oo-ui-buttonElement-button:hover { background: #d5d9dd; }
                #userscriptsToolbarRow .oo-ui-labelElement-label { font-size: inherit; font-weight: normal; }
            </style><div class="group"></div>`;
            button.closest( '.wikiEditor-ui-toolbar' ).appendChild( row );
        }
        button.style.order = position;
        row.querySelector( '.group' ).appendChild( button );
    };

    const addButton = ( $textarea ) => {
        // Only the main edit box, same check as MixesDB's own toolbar script.
        if ( $textarea.attr( 'id' ) !== 'wpTextbox1' ) {
            return;
        }
        if ( document.querySelector( `[rel="${ BUTTON_ID }"]` ) ) {
            return;
        }
        // Any existing group will do, moveToUserscriptsRow() takes the button out again.
        const lastGroup = $( '.wikiEditor-ui-toolbar .section-main .group' ).last().attr( 'rel' ) || 'insert';
        $textarea.wikiEditor( 'addToToolbar', {
            section: 'main',
            group: lastGroup,
            tools: {
                [ BUTTON_ID ]: {
                    label: 'Paste player URL(s) from the clipboard into {{Player}}',
                    type: 'button',
                    oouiIcon: 'play',
                    action: {
                        type: 'callback',
                        execute: () => onClick( $textarea ),
                    },
                },
            },
        } );
        // Same look as MixesDB's labelled buttons: Font Awesome icon + visible text.
        const $btn = $( `[rel="${ BUTTON_ID }"]` );
        $btn.find( '.oo-ui-iconElement-icon' ).attr( 'class', 'fa fa-lg fa-clipboard has-label' );
        $btn.find( '.oo-ui-labelElement-label' ).text( 'Paste player URL' );
        if ( $btn.length ) {
            moveToUserscriptsRow( $btn[ 0 ], 1 );
            console.log( '[Paste Player URLs] button added to the userscripts toolbar row' );
        }
    };

    /*
     * Search pages (Special:Search)
     */

    // The pencil icon in front of each result (a.editalot, shown to logged-in
    // users) has target="_blank". Dropping the target right before the click
    // is handled makes it open in the same tab. Done on click (capture phase)
    // instead of once on load, so results added later are covered too.
    // ⌘+Click / middle click still open a new tab, as with any normal link.
    const fixSearchEditLinks = () => {
        document.addEventListener( 'click', ( ev ) => {
            const a = ev.target.closest && ev.target.closest( 'a.editalot[target]' );
            if ( a ) {
                a.removeAttribute( 'target' );
            }
        }, true );
    };

    // mw is set up by the page's startup script; wait for it in case the
    // userscript runs a little earlier.
    const start = () => {
        if ( !window.mw || !mw.hook || !mw.config ) {
            setTimeout( start, 100 );
            return;
        }
        if ( mw.config.get( 'wgCanonicalSpecialPageName' ) === 'Search' ) {
            fixSearchEditLinks();
            return;
        }
        if ( ![ 'edit', 'submit' ].includes( mw.config.get( 'wgAction' ) ) ) {
            return;
        }
        // Register only after MixesDB's toolbar module has run: its toolbarReady
        // handler appends the site's own buttons, and mw.hook calls handlers in
        // the order they were added. Registering first would put our button in
        // front of the site's buttons. mw.hook remembers its last firing, so this
        // also works when the toolbar was built before the userscript ran.
        // Fallback after 5 s in case the module never resolves (e.g. renamed),
        // so the button still shows up, then possibly in front.
        let registered = false;
        const register = () => {
            if ( !registered ) {
                registered = true;
                mw.hook( 'wikiEditor.toolbarReady' ).add( addButton );
            }
        };
        mw.loader.using( 'ext.mixesdb.wiki-editor-custom-toolbar' ).then( register, register );
        setTimeout( register, 5000 );
    };
    start();
})();

/*
 * ## Changelog
 * 2026.12.31.2  Second toolbar row: every button has its own background.
 * 2026.12.31.1  The button sits in a second toolbar row, together with the buttons of
 *               the MixesDB script.
 * 2026.12.13.2  Folder renamed to Paste_Player_URLs: new @updateURL/@downloadURL. Installed
 *               copies cannot update from the old path (404); reinstall once.
 * 2026.12.13.1  @name: "Paste player URLs" -> "Paste Player URLs".
 * 2026.12.05.1  A single player's title written without a name ("|URL|same", or
 *               "|1=URL|2=same") gets the name of its new position ("|t2=same") when
 *               URLs are added. Before, "same" became a broken player line of its own.
 * 2026.11.30.1  @name gets the suffix " (by Subfader)".
 * 2026.11.28.2  Moved here from the private repo Subfader/Private-userscripts (new
 *               @namespace, so Tampermonkey installs it as a new script; uninstall the
 *               old copy). @match narrowed to /w/*, update URLs added.
 * 2026.11.28.1  Apple Podcasts stays the first player: new URLs go below it. Numbered
 *               lines (|1=URL) are kept and renumbered; a URL with "=" in it (Apple
 *               Podcasts ?i=…) forces numbered lines, since MediaWiki reads an unnumbered
 *               one as a named param.
 */
