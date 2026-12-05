// ==UserScript==
// @name         MixesDB (by Subfader)
// @namespace    https://github.com/Subfader/Mixes-userscripts
// @author       Subfader
// @version      2026.12.05.1
// @description  MixesDB layout tweaks. Search results page: hides the quick links box and lets the results use the full width.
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

})();

/*
 * ## Changelog
 * 2026.12.05.1  New script. Search results page: quick links box hidden, results
 *               use the full width.
 */
