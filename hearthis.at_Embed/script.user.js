// ==UserScript==
// @name         hearthis.at Embed (by Subfader)
// @namespace    https://github.com/Subfader/Mixes-userscripts
// @author       Subfader
// @version      2026.12.20.1
// @description  hearthis.at embedded players (on MixesDB and any other website): hides the "Stream more from this artist" overlay that covers the player on every pause.
// @homepageURL  https://www.mixesdb.com/w/Help:MixesDB_userscripts
// @supportURL   https://discord.com/channels/1258107262833262603/1261652394799005858
// @updateURL    https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/hearthis.at_Embed/script.user.js
// @downloadURL  https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/hearthis.at_Embed/script.user.js
// @match        https://app.hearthis.at/embed/*
// @match        https://hearthis.at/embed/*
// @match        https://www.hearthis.at/embed/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=hearthis.at
// @grant        none
// @run-at       document-start
// ==/UserScript==

/*
 * A separate script and not part of the hearthis.at script on purpose: that one is @noframes
 * and @requires jQuery, global.js, the toolkit and the Page Creator. Dropping @noframes there
 * would load and run all of it in every embedded player - a MixesDB page can hold many.
 * This one needs nothing but a stylesheet, and must run in frames (no @noframes): the embed is
 * always an iframe, mostly on another site's page.
 *
 * CSS instead of removing the node: hearthis.at re-inserts the overlay on every pause, and a
 * stylesheet also covers the ones that do not exist yet, without a MutationObserver.
 * The data attribute is the hook, not the Tailwind classes, which change with every restyle.
 */
(function() {

var css = '[data-embed-upsell] { display: none !important; }';

function addStyle() {
    var style = document.createElement( "style" );
    style.id = "mdb-hearthisEmbed-css";
    style.textContent = css;
    // document-start: <head> may not exist yet, <html> does
    ( document.head || document.documentElement ).appendChild( style );
}

if( document.documentElement ) {
    addStyle();
} else {
    document.addEventListener( "DOMContentLoaded", addStyle );
}

})();
