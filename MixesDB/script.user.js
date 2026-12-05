// ==UserScript==
// @name         MixesDB (by Subfader)
// @namespace    https://github.com/Subfader/Mixes-userscripts
// @author       Subfader
// @version      2026.12.05.2
// @description  MixesDB tweaks. Search results page: hides the quick links box and lets the results use the full width. A search from the hearthis.at Upload Helper that lands on a mix page opens the editor and clicks "Paste player URL".
// @homepageURL  https://www.mixesdb.com/w/Help:MixesDB_userscripts
// @supportURL   https://discord.com/channels/1258107262833262603/1261652394799005858
// @updateURL    https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB/script.user.js
// @downloadURL  https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB/script.user.js
// @match        https://www.mixesdb.com/w/*
// @match        https://mixesdb.com/w/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=mixesdb.com
// @noframes
// @grant        none
// @run-at       document-start
// ==/UserScript==

// @match covers every wiki page (/w/*) because the search results page comes
// in several URL shapes (/w/Special:Search?search=…, /w/index.php?search=…&title=Special:Search,
// the same with &fulltext=1). Instead of testing the URL, every rule is scoped
// to the body class MediaWiki puts on that page ("mw-special-Search"), so the
// CSS is inert everywhere else.
//
// @run-at document-start + CSS kept inline (no script.css loaded via loadRawCss):
// the style is in place before the page renders, so the quick links box never
// flashes up and the results never jump from narrow to wide. loadRawCss() would
// fetch the file from GitHub after page load and show both for a moment.
//
// @grant none: the paste part needs the page's own "mw" (mw.config, mw.notify),
// like the Paste player URLs script.

(function() {

    /*
     * CSS
     */

    // Every selector is prefixed with this body class, see the comment above.
    const SEARCH_PAGE = "body.mw-special-Search";

    const CSS = [
        // Search results page: the box of quick links next to the results is
        // not needed – hiding it frees the space for the results.
        SEARCH_PAGE + " .mixesdb-search-quick-links { display: none; }",

        // Search results page: the site gives the results a fixed width
        // (~520px on a wide screen); "inherit" lets them use the whole content
        // area that the hidden quick links box leaves behind. The body class
        // prefix alone already outranks the site's rule (checked 2026-12-05);
        // !important stays as a safety net in case the site's rule gets more
        // specific later.
        SEARCH_PAGE + " .mw-search-results-container," +
        SEARCH_PAGE + " .mw-search-results-info { width: inherit !important; }"
    ].join( "\n" );

    // At document-start <head> may not exist yet; <html> always does. A <style>
    // directly under <html> is applied just the same.
    const style = document.createElement( "style" );
    style.id = "mdb-mixesdb-css";
    style.textContent = CSS;
    ( document.head || document.documentElement ).appendChild( style );


    /*
     * Exact search match -> Edit -> "Paste player URL"
     *
     * The hearthis.at Upload Helper copies a track's player URL and searches
     * its title on MixesDB (index.php?title=Special:Search&search=…&go=Go).
     * If a page has exactly that title, MediaWiki answers with a 302 redirect
     * to the page – and the page itself carries no trace of the search
     * (checked 2026-12-05: same URL, no referrer, no mw.config hint; only
     * performance redirectCount = 1, which Special:Random and the redirect
     * after saving an edit give too).
     *
     * So the Upload Helper appends "#mdb-paste-player=<player URL>" to its
     * search URL. The browser keeps a URL's hash across a redirect whose
     * target has none (checked 2026-12-05), so:
     *   - hash on a mix page    = the search found an exact match
     *   - hash on Special:Search = no exact match, results list -> nothing to do
     *   - no hash               = any other visit, also the reload after
     *                             saving -> nothing to do, no loop possible
     *
     * Mix page: if the clipboard holds that same player URL, click "Edit"
     * (the hash goes along). Edit page: wait for the "Paste player URL"
     * button of the Paste player URLs script, wait 300 ms, click it. That
     * script reads the clipboard, adds the URL to {{Player}} and saves.
     *
     * The clipboard check is why the URL travels in the hash: the Upload
     * Helper does not wait for its copy to succeed, and a failed copy leaves
     * an older URL in the clipboard - which the Paste button would then save
     * into the wrong mix page.
     *
     * Logs are always on: this part only runs when the hash is there.
     */

    const PASTE_HASH = "mdb-paste-player=";
    // The tool span WikiEditor builds for the Paste player URLs script
    // (BUTTON_ID "pastePlayerUrl" there); its <a> is the clickable button.
    // A programmatic click() on that <a> runs the tool's callback (checked
    // 2026-12-05 with a test tool on a live edit page).
    const PASTE_BUTTON = 'span[rel="pastePlayerUrl"] a.oo-ui-buttonElement-button';
    const PASTE_DELAY = 300; // ms between "button is there" and the click (user request)
    const BUTTON_TIMEOUT = 15000;

    const log = ( ...args ) => console.log( "[MixesDB] Paste player URL:", ...args );

    const notify = ( msg, type ) => {
        log( msg );
        if ( window.mw && mw.notify ) mw.notify( msg, { title: "Paste player URL", type: type || "info" } );
    };

    // Read the hash and remove it at once (document-start, before anything
    // else sees it): a reload, Back/Forward or a copied address must not
    // run the paste again. Returns the URL, "" for a broken hash, or null
    // when there is none.
    const takePasteHash = () => {
        const hash = location.hash;
        if ( !hash.startsWith( "#" + PASTE_HASH ) ) return null;
        history.replaceState( history.state, "", location.pathname + location.search );
        try {
            return decodeURIComponent( hash.slice( 1 + PASTE_HASH.length ) );
        } catch ( e ) {
            return "";
        }
    };

    // Only a real http(s) URL with a host is accepted from the hash - it is
    // part of an address anyone can link to.
    const isHttpUrl = ( text ) => {
        if ( !text || /\s/.test( text ) ) return false;
        try {
            const url = new URL( text );
            return /^https?:$/.test( url.protocol ) && url.hostname.includes( "." );
        } catch ( e ) {
            return false;
        }
    };

    // Same comparison as the Paste player URLs script (normUrl / extractUrls):
    // no protocol, no "www.", no trailing slash, lower case; trailing
    // punctuation of copied prose cut off.
    const normUrl = ( url ) => url.trim()
        .replace( /^https?:\/\//i, "" )
        .replace( /^www\./i, "" )
        .replace( /\/+$/, "" )
        .toLowerCase();

    const clipboardHolds = ( clip, playerUrl ) => {
        const want = normUrl( playerUrl );
        const found = ( clip || "" ).match( /https?:\/\/[^\s<>"'|{}\[\]]+/gi ) || [];
        return found.some( ( url ) => normUrl( url.replace( /[.,;:!?)]+$/, "" ) ) === want );
    };

    // The clipboard can only be read by a focused page. A page opened in a
    // background tab (⌘+Click on the Upload Helper's "Add" link) waits until
    // it is looked at.
    const whenFocused = ( fn ) => {
        if ( document.hasFocus() ) {
            fn();
        } else {
            log( "waiting for the tab to get focus (the clipboard can only be read then)" );
            window.addEventListener( "focus", fn, { once: true } );
        }
    };

    // DOM parsed AND mw set up. MediaWiki's startup script loads async, so
    // "mw" can still be missing at DOMContentLoaded.
    const whenReady = ( fn ) => {
        const waitForMw = ( tries ) => {
            if ( window.mw && mw.config && mw.config.get ) return fn();
            if ( tries > 150 ) return log( "mw never showed up – giving up" );
            setTimeout( () => waitForMw( tries + 1 ), 100 );
        };
        if ( document.readyState === "loading" ) {
            document.addEventListener( "DOMContentLoaded", () => waitForMw( 0 ), { once: true } );
        } else {
            waitForMw( 0 );
        }
    };

    // Mix pages are the main namespace, minus the Main Page.
    const isMixPage = () => mw.config.get( "wgNamespaceNumber" ) === 0
        && mw.config.get( "wgAction" ) === "view"
        && !mw.config.get( "wgIsMainPage" )
        && mw.config.get( "wgArticleId" ) > 0;

    const onMixPage = ( playerUrl ) => {
        const editLink = document.querySelector( "#ca-edit a[href]" );
        if ( !editLink ) {
            log( "exact match, but no Edit tab (logged out?) – stop" );
            return;
        }
        whenFocused( async () => {
            let clip;
            try {
                clip = await navigator.clipboard.readText();
            } catch ( e ) {
                notify( "Could not read the clipboard (" + e.name + "), so the player URL was not pasted.", "warn" );
                return;
            }
            if ( !clipboardHolds( clip, playerUrl ) ) {
                notify( "The clipboard does not hold " + playerUrl + " (any more), so nothing was pasted.", "warn" );
                return;
            }
            const url = new URL( editLink.href );
            url.hash = PASTE_HASH + encodeURIComponent( playerUrl );
            editLink.href = url.href;
            log( "exact title match, clipboard OK – clicking Edit:", url.href );
            editLink.click();
        } );
    };

    const onEditPage = ( playerUrl ) => {
        const started = Date.now();
        const poll = () => {
            const button = document.querySelector( PASTE_BUTTON );
            if ( button ) {
                log( "button found, clicking in " + PASTE_DELAY + " ms (" + playerUrl + ")" );
                setTimeout( () => button.click(), PASTE_DELAY );
                return;
            }
            if ( Date.now() - started > BUTTON_TIMEOUT ) {
                notify( '"Paste player URL" button not found – is the Paste player URLs script installed?', "error" );
                return;
            }
            setTimeout( poll, 100 );
        };
        // The Paste button reads the clipboard too, which needs focus.
        whenFocused( poll );
    };

    const pastePlayerUrl = takePasteHash();
    if ( pastePlayerUrl !== null ) {
        if ( !isHttpUrl( pastePlayerUrl ) ) {
            log( "hash holds no valid URL – ignored:", JSON.stringify( pastePlayerUrl ) );
        } else {
            whenReady( () => {
                const action = mw.config.get( "wgAction" );
                if ( action === "edit" || action === "submit" ) {
                    onEditPage( pastePlayerUrl );
                } else if ( isMixPage() ) {
                    onMixPage( pastePlayerUrl );
                } else {
                    log( "no exact title match (" + mw.config.get( "wgPageName" ) + ") – nothing to do" );
                }
            } );
        }
    }

})();

/*
 * ## Changelog
 * 2026.12.05.2  A search from the hearthis.at Upload Helper (hash
 *               "#mdb-paste-player=<URL>") that lands on a mix page clicks Edit
 *               and then, 300 ms after it shows up, "Paste player URL" - if the
 *               clipboard holds that URL.
 * 2026.12.05.1  New script. Search results page: quick links box hidden, results
 *               use the full width.
 */
