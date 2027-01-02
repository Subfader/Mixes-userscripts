// ==UserScript==
// @name         MixesDB Dark Mode (by Subfader)
// @namespace    https://github.com/Subfader/Mixes-userscripts
// @author       Subfader
// @version      2027.01.02.1
// @description  Dark mode for MixesDB that follows the macOS appearance, also for the hearthis.at and SoundCloud players on it. Link in the tools box: Darker, Lighter or Off.
// @homepageURL  https://www.mixesdb.com/w/Help:MixesDB_userscripts
// @supportURL   https://discord.com/channels/1258107262833262603/1261652394799005858
// @updateURL    https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB_Dark_Mode/script.user.js
// @downloadURL  https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB_Dark_Mode/script.user.js
// @match        https://www.mixesdb.com/w/*
// @match        https://mixesdb.com/w/*
// @match        https://www.mixesdb.com/tools/tracklist_editor/*
// @match        https://mixesdb.com/tools/tracklist_editor/*
// @match        https://w.soundcloud.com/player/*
// @match        https://hearthis.at/embed/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=mixesdb.com
// @grant        none
// @run-at       document-start
// ==/UserScript==

// @run-at document-start + CSS kept inline: the page is dark before it renders.

(function() {

    /*
     * Inside the embedded players
     *
     * Dark mode inverts the whole SoundCloud and hearthis.at iframe, artwork
     * included. CSS of the wiki page cannot reach into a frame, so the script
     * runs there too and inverts the artwork a first time: the two cancel out.
     * The outer filter is invert(.88) = .88 - .76x, its reverse 1.158 - 1.316x
     * = invert(1) contrast(1.316). Keep both in step. Pure black and white
     * come out slightly dimmed. Only in players embedded on MixesDB.
     */

    const isWiki = /(^|\.)mixesdb\.com$/.test( location.hostname );

    if( !isWiki ) {
        // Diagnostics: tells in the console whether the script reached the player
        if( window.top !== window.self ) console.log( "[MixesDB Dark Mode] in player frame", location.hostname, "embedded by", document.referrer || "(no referrer)" );
        if( window.top !== window.self && /^https:\/\/(www\.)?mixesdb\.com\//.test( document.referrer ) ) {
            // The mode lives in the wiki's localStorage, which a player cannot
            // read: ask the page, and follow whenever it is switched
            const wikiOrigin = new URL( document.referrer ).origin;
            const artworkStyle = document.createElement( "style" );
            artworkStyle.textContent = "@media screen and (prefers-color-scheme: dark) {"
                // SoundCloud: .sc-artwork; hearthis.at: its only image, the cover
                + ( location.hostname === "hearthis.at" ? "img" : ".sc-artwork" )
                + " { filter: invert(1) hue-rotate(180deg) contrast(1.316) !important; } }";

            window.addEventListener( "message", function( event ) {
                if( event.origin !== wikiOrigin || !event.data || typeof event.data.mdbDarkOn !== "boolean" ) return;
                if( event.data.mdbDarkOn ) document.documentElement.appendChild( artworkStyle );
                else artworkStyle.remove();
            } );
            window.parent.postMessage( "mdbDarkAsk", wikiOrigin );
        }
        return;
    }

    // Everything below is for the wiki itself, not for MixesDB pages in a frame
    if( window.top !== window.self ) return;

    // The mode link is of no use on a light page, the media query shows it.
    // Not part of DARK_CSS: the link has to stay while the mode is Off.
    const CSS = "#t-mdbDarkMode { display: none; }"
        + " @media screen and (prefers-color-scheme: dark) { html body #t-mdbDarkMode { display: list-item; } }";

    /*
     * Dark mode
     *
     * Follows the macOS appearance (prefers-color-scheme), can be switched off.
     * Colors follow macOS dark mode: no pure black or white, depth by lighter
     * surfaces instead of shadows, text in three strengths, thin translucent
     * separators, and the brighter dark variants of the system colors.
     *
     * "html body" in front lifts the selectors above the site's own rules;
     * !important is needed where the site uses it.
     */

    const DARK_CSS = `@media screen and (prefers-color-scheme: dark) {
    :root {
        /* native controls, scrollbars and form fields turn dark too */
        color-scheme: dark;

        --mdb-bg: #1e1e1e;
        --mdb-surface: #272729;
        --mdb-raised: #313134;
        --mdb-hover: #3c3c40;
        --mdb-line: rgba(255,255,255,.12);
        --mdb-line-strong: rgba(255,255,255,.2);
        --mdb-text: rgba(255,255,255,.85);
        --mdb-text2: rgba(255,255,255,.55);
        --mdb-text3: rgba(255,255,255,.3);
        --mdb-link: #419cff;
        --mdb-visited: #7b86e8;
        --mdb-red: #ff6961;
        --mdb-orange: #ff9f0a;
        --mdb-green: #32d74b;
        --mdb-tint-yellow: rgba(255,214,10,.13);
        --mdb-tint-green: rgba(50,215,75,.12);
        --mdb-tint-red: rgba(255,69,58,.18);
        --mdb-tint-blue: rgba(10,132,255,.2);
    }

    /* Mode "Darker" (link in the tools box): the two greys change places */
    /* boxes and hover step down with the content, else they glare on it */
    html[data-mdb-dark-darker] { --mdb-bg: #1d1d1f; --mdb-surface: #161617; --mdb-raised: #1e1e20; --mdb-hover: #29292c; }

    /* Page and surfaces */
    html, html body { background: var(--mdb-bg) !important; color: var(--mdb-text); }
    html body #content, html body .mw-body, html body[class*="ns-"] #content,
    html body .mw-portlet > div, html body .pBody, html body #lightbox, html body #searchBody, html body .menu-toggle {
        background-color: var(--mdb-surface) !important; color: var(--mdb-text); border-color: var(--mdb-line) !important;
    }

    /* "Darker": the sidebar panels only slightly set off from the page; not the header bars */
    html[data-mdb-dark-darker] body :is(.mw-portlet > div, .pBody):not(:is(#p-personal, #p-cactions, #p-cactions-mobile) *) { background-color: #1a1a1c !important; }

    /* Footer: no box of its own, it sits on the page background */
    html body :is(#footer, .mw-footer) { background: transparent !important; color: var(--mdb-text); border-color: var(--mdb-line) !important; }

    /* Text and headings */
    html body :is(h1, h2, h3, h4, h5, h6, big, .big, .mw-heading, #firstHeading, .mw-portlet > div, .black, .mw-headline) { color: var(--mdb-text) !important; }
    html body :is(h1, h2, h3, h4, h5, h6, .mw-heading, #firstHeading, #bodyContent .mw-heading1) { background: transparent !important; border-color: var(--mdb-line) !important; }
    html body #firstHeading { color: var(--mdb-orange) !important; }
    html body :is(.grey, .greysmall, .smallgrey, .greylinks, .greylinks a, a.greylinks, a.grey, .greynormal, .editsection, .editsection a,
        .addedDate, .portlet ul, .tabMenu, .tabMenu li:not(.selected) a, strong.selflink, .searchresult, .withCatlinks a:not(.new),
        .mixLinkUser a, .darkgrey, .lightGreyBox, fieldset legend, td.ExplorerForm, #mw-content-subtitle, div.username) { color: var(--mdb-text2) !important; }
    html body :is(.lightgrey, .lightgrey2, .catlinks, .lightgreylinks a, .aaa, .bbb, .ccc, .ddd, .pageCats, .MultiPlayerInfo) { color: var(--mdb-text3) !important; }
    html body :is(.fa-eye, .aff-play, .fa-search.aff-more, .aff-iconLink.affDetailsEdit, .fa-arrow-circle-right:not(.ccc):not(.arrow-green):not(.arrow-blue), .fa-pencil-square-o) { color: var(--mdb-text3) !important; }
    html body #mMenu .fa:not(.favorited) { color: var(--mdb-text2) !important; }

    /* Links */
    html body a, html body .plainlinks a, html body .linkColor, html body .toggleLink, html body .toctogglelabel,
    html body a.external, html body .mw-parser-output a.external, html body #footer a, html body #p-personal li a { color: var(--mdb-link) !important; }
    html body a:visited, html body .mw-parser-output a.external:visited { color: var(--mdb-visited) !important; }
    html body a.new, html body a.cat-disamb, html body #catlinks a.mw-redirect, html body .explorerRes a.mw-redirect { color: var(--mdb-red) !important; }
    html body .blacklinks a, html body a.blacklinks, html body .unlinked a, html body .my-buttons a, html body .my-buttons span.a { color: var(--mdb-text) !important; }
    html body :is(.darkorange, .orangelinks a, a.orangelinks, .highlighted a, .tabMenu li.selected, .tabMenu li.selected a) { color: var(--mdb-orange) !important; }

    /* Boxes */
    html body :is(.greybox, .catlinks, .toc, #toc, .toccolours, code, pre, .pre, .mw-code, .navi, .MultiToggleContent, .MultiPlayerInfo,
        div.noarticletext, div.mw-js-message, .mw-message-box, .cs-comment, .cs-comment-header, .commenttop, .comments, .commentpost, .commenttextfield,
        .topInfo, .quickGo, .explorerTitlePl, .explorerResult, .mpSectionMixes, #mpMixesDBtable, #mpMixesDBsloganSL, .gallerybox, .gallerybox .thumb,
        figure, figcaption, fieldset, #preferences, #preftoc li.selected, .prefsection table, .greyboxshadow, .greyboxshadow2, .dl_maintable,
        .pageheader, .pageheader-box1, .pageheader-box2, .pageheader-box3, .faWrapper, .quotesWithImageWrapper, .template-preview-slimmer,
        .fafafa, .textarea-template, .mw-notification, .mMenuOverlay, #mMenu, #mOverlayInput, .suggestions-results, .suggestions-special,
        .mwe-popups-container, .oo-ui-popupWidget-popup) {
        background-color: var(--mdb-raised) !important; color: var(--mdb-text); border-color: var(--mdb-line) !important;
    }
    html body :is(.standardBox, .info, .fffddf, #shutdown-notice, .greyboxhead, #mpMixesDBintro, .editintro, .usermessage, .mw-message-box-warning, .cellboxdiv:hover, table#cellboxtable td:hover, .highlightHoverBG) { background-color: var(--mdb-tint-yellow) !important; color: var(--mdb-text) !important; }
    html body :is(.infoGreen, .greenInfobox, .noeditmoveicons.repeat, .CategoryText, .mw-message-box-success) { background-color: var(--mdb-tint-green) !important; }
    html body :is(.errorbox, .fake, div.warning, span.warning, #MultiID, .noeditmoveicons.fake, .mw-message-box-error) { background-color: var(--mdb-tint-red) !important; }
    html body :is(hr, .divider) { background-color: var(--mdb-line); border-color: var(--mdb-line) !important; color: var(--mdb-line); }

    /* Preview lightbox: the site paints the three cells of its top bar light blue.
       The ids are needed, .faWrapper alone (in the Boxes list) loses to the site's rule order */
    html body #lightboxNavWrapper :is(.faWrapper, #lightboxNavPrev, #lightboxNavNext), html body :is(#lightboxNavPrev, #lightboxNavNext) {
        background: var(--mdb-raised) !important; color: var(--mdb-text); border-color: var(--mdb-line) !important;
    }

    /* Explorer form: the site's light dotted separators look like noise on dark */
    html body :is(.dottedTop, table.ExplorerForm :is(th, td)) { border-top-style: solid !important; border-top-color: var(--mdb-line) !important; }

    /* Explorer and category results: light title bar and tracklist box */
    html body :is(.explorerTitle, .explorerTitlePl) { background-color: var(--mdb-hover) !important; color: var(--mdb-text); border-color: var(--mdb-line) !important; }
    html body .ExplorerTracklist { background-color: var(--mdb-surface) !important; color: var(--mdb-text) !important; border-color: var(--mdb-line) !important; }
    html body :is(.mixesdb-disclosures-multi > details, .mixesdb-disclosures-multi > details > summary, .mixesdb-disclosure-body,
        .mixesdb-editorial-box-selected, .addMix2, .cs-expanded .cs-comment-header, div.mw-lag-warn-normal, div.mw-lag-warn-high) {
        background-color: var(--mdb-raised) !important; color: var(--mdb-text); border-color: var(--mdb-line) !important;
    }

    /* Tables */
    html body table:is(.wikitable, .mw_metadata, .filedetails) { background: var(--mdb-surface) !important; color: var(--mdb-text) !important; }
    html body table:is(.wikitable, .mw_metadata, .filedetails, .listing) :is(th, td), html body table#cellboxtable td {
        background-color: transparent !important; color: var(--mdb-text) !important; border-color: var(--mdb-line-strong) !important;
    }
    html body table:is(.wikitable, .mw_metadata, .filedetails) th, html body td.th { background-color: var(--mdb-raised) !important; }
    html body :is(tr.even, table.wikitable tr) { background-color: transparent !important; }
    html body :is(.tablehover:hover, tr.highlight td, .page-Special_RecentChanges #mw-content-text table tr:hover) { background-color: var(--mdb-hover) !important; }

    /* Tabs */
    html body #p-cactions li, html body[class*="ns-"] #p-cactions li a { background-color: var(--mdb-raised) !important; border-color: var(--mdb-line) !important; }
    /* Header bars (tabs, user links): no box of their own, they sit on the page background */
    html body :is(#p-personal, #p-cactions, #p-cactions-mobile) .pBody { background-color: transparent !important; border-color: transparent !important; }
    html body #p-cactions li.selected { border-color: var(--mdb-orange) !important; }
    html body #p-cactions li a:hover { background-color: var(--mdb-hover) !important; }
    html body :is(.tabMenu, .tabMenu li, #myContribsOutput) { background: transparent !important; border-color: var(--mdb-line) !important; }
    html body .tabMenu li.selected { border-bottom-color: var(--mdb-orange) !important; }

    /* Form fields and buttons */
    html body :is(input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="image"]), textarea, select),
    html body .oo-ui-inputWidget-input {
        background-color: var(--mdb-bg) !important; color: var(--mdb-text) !important; border-color: var(--mdb-line-strong) !important;
    }
    /* Fields: the site's bluish border and OOUI's light inner shadow look like a bevel on dark.
       The :not(#..) pair matches everything and only beats the site's id selectors */
    html body :is(input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="image"]), textarea, select):not(#_):not(#__) { border-color: var(--mdb-line-strong) !important; box-shadow: none !important; }
    html body :is(input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="image"]), textarea, select):not(#_):not(#__):focus { border-color: var(--mdb-link) !important; outline: none; }
    html body :is(input[type="submit"], input[type="button"], input[type="cancel"], button:not(.gsc-search-button), .mw-ui-button, .oo-ui-buttonElement-framed > .oo-ui-buttonElement-button) {
        background: var(--mdb-hover) !important; color: var(--mdb-text) !important; border-color: var(--mdb-line) !important;
    }
    html body :is(button, .mw-ui-button, .oo-ui-buttonElement-button) :is(a, .oo-ui-labelElement-label) { color: var(--mdb-text) !important; }
    html body .oo-ui-flaggedElement-progressive.oo-ui-buttonElement-framed > .oo-ui-buttonElement-button { background: #0a64d8 !important; }
    /* black OOUI and toolbar icons */
    html body :is(.oo-ui-iconElement-icon, .oo-ui-indicatorElement-indicator, .wikiEditor-ui-toolbar .tool-select .label, .mw-echo-notifications-badge::before) { filter: invert(.85) hue-rotate(180deg); }

    /* Edit page: WikiEditor and CodeMirror */
    html body :is(.wikiEditor-ui, .wikiEditor-ui-view, .wikiEditor-ui-top, .wikiEditor-ui-toolbar, .wikiEditor-ui-toolbar .section,
        .wikiEditor-ui-toolbar .group, .wikiEditor-ui-toolbar .booklet > .index, .wikiEditor-ui-toolbar .booklet > .pages, .oo-ui-toolbar-bar) {
        background: var(--mdb-raised) !important; color: var(--mdb-text); border-color: var(--mdb-line) !important;
    }
    /* no box for the edit options, but the site's black text has to go */
    html body .editOptions { color: var(--mdb-text); }
    html body #userscriptsToolbarRow .oo-ui-buttonElement-button { background: var(--mdb-hover) !important; }

    /* Edit page: wikitext in yellow. The id lifts it above the form field colors */
    html body #wpTextbox1 { color: #ffd60a !important; }

    /* Diffs */
    /* Tinted cells instead of the site's frame with its thick left bar */
    html body td:is(.diff-context, .diff-addedline, .diff-deletedline) { border: 0 !important; }
    html body td.diff-context { background: var(--mdb-raised) !important; }
    /* the site paints the unchanged lines black, on the div inside the cell */
    html body td.diff-context, html body td.diff-context div { color: var(--mdb-text2) !important; }

    /* Tracklist Importer's "Diff" block. Original and Candidate are a textarea with invisible
       text on top of a <pre> that shows it: the textarea must stay see-through, or the general
       form field background above covers the text and both boxes look empty */
    html body #mdb-tlImporter-diff .mdb-tlImporter-hl-input { background: transparent !important; color: transparent !important; caret-color: var(--mdb-text); }
    html body #mdb-tlImporter-diff pre.mdb-tlImporter-pre { background-color: var(--mdb-bg) !important; border-color: var(--mdb-line-strong) !important; }
    html body :is(.mdb-tlImporter-col-help, .mdb-tlImporter-wide-toggle, .mdb-tlImporter-down-toggle) { color: var(--mdb-text2) !important; }
    html body :is(.mdb-tlImporter-changed, .mdb-tlImporter-unused) { background-color: rgba(255,159,10,.3) !important; }
    html body .mdb-tlImporter-used { background-color: rgba(50,215,75,.25) !important; }
    html body #mdb-tlImporter-diff .mdb-tlImporter-hand-note { background-color: var(--mdb-tint-yellow) !important; color: var(--mdb-text) !important; border-color: var(--mdb-line) !important; }
    /* the site sets "background: none !important" on these cells */
    html body td.diff-addedline { background: rgba(10,132,255,.16) !important; }
    html body td.diff-deletedline { background: rgba(255,159,10,.13) !important; }
    /* changed words: nearly solid, a light tint is hard to tell from the cell */
    html body td.diff-addedline .diffchange { background: #0a64d8; color: #fff; }
    html body td.diff-deletedline .diffchange { background: #a86400; color: #fff; }

    /* History: the site paints the two compared revisions near white with black text */
    html body #pagehistory li.selected { background-color: var(--mdb-raised) !important; color: var(--mdb-text) !important; outline-color: var(--mdb-line-strong) !important; }

    /* Players and images: dim what stays bright */
    html body :is(.mixesdb-player-tabs > button, .mixesdb-native-player-label, .mixesdb-player-label) { background: var(--mdb-raised) !important; color: var(--mdb-text2) !important; border-color: var(--mdb-line) !important; }
    html body .mixesdb-player-tabs > button[aria-pressed="true"] { background: var(--mdb-hover) !important; color: var(--mdb-text) !important; }
    html body #content img:not(.thumbimage) { filter: brightness(.9); }
    /* The site frames images and thumbnails in light grey on white, a glaring edge on dark */
    html body #content :is(img, .thumb, .thumbinner, .gallerybox .thumb, figure, figcaption, .mw-file-element) { border-color: transparent !important; }
    html body #content :is(img, .mw-file-element) { background-color: transparent !important; }
    html body #p-logo-new { background-color: #d8d8da !important; border-color: var(--mdb-line) !important; }

    /* Search page (Codex components) and Tracklist Editor buttons */
    html body :is(.mixesdb-advanced-search-builder-card, .mixesdb-advanced-search-builder-card__body, .mixesdb-advanced-search-toggle,
        .mixesdb-advanced-search button, .cdx-button, .cdx-tabs__list__item, .cdx-menu, .cdx-menu-item, .cdx-chip-input__chips, .cdx-chip,
        .cdx-text-input__input, .cdx-select-vue__handle, .cdx-card, .mixesdb-search-quick-links) {
        background-color: var(--mdb-raised) !important; color: var(--mdb-text) !important; border-color: var(--mdb-line) !important;
    }
    html body .mw-search-profile-tabs, html body .mw-search-profile-tabs li { background: var(--mdb-raised) !important; border-color: var(--mdb-line) !important; }
    html body .cdx-menu-item:hover { background-color: var(--mdb-hover) !important; }
    html body .cdx-label__label__text { color: var(--mdb-text) !important; }
    html body a.tlEditor-button, html body #tlEditor a.tlEditor-button {
        background: var(--mdb-raised) !important; color: var(--mdb-link) !important; border-color: var(--mdb-line) !important;
    }
    html body a.tlEditor-button:hover, html body a.tlEditor-button.selected, html body a.tlEditor-button.active { background: var(--mdb-hover) !important; }

    /* Search page: the "No results found" box with its example searches is near white on the site */
    html body .mixesdb-advanced-search-onboarding { background: transparent !important; color: var(--mdb-text); border-color: var(--mdb-line) !important; }
    html body .mixesdb-advanced-search-onboarding__hint-query { color: var(--mdb-link) !important; }
    html body .mixesdb-advanced-search button.mixesdb-advanced-search-onboarding__hint:hover { background-color: var(--mdb-hover) !important; }

    /* Logged-in edit page: the Insert buttons and the upload drop zone */
    html body .mw-charinsert-item, html body .my-buttons a, html body .my-buttons span.a, html body #dropzone {
        background: var(--mdb-hover) !important; color: var(--mdb-text) !important; border-color: var(--mdb-line) !important;
    }

    /* Watch and favorite tabs; #p-cactions twice over to beat the site's "li#ca-unwatch a" */
    html body #p-cactions li#ca-unwatch a { background-color: var(--mdb-tint-yellow) !important; }
    html body #p-cactions li#ca-unfavorite a { background-color: var(--mdb-tint-green) !important; }

    /* Play, heart and star icons: the site fades them to 30-55 %, which turns muddy on dark */
    html body :is(.playerLinkAfter, .favLinkAfter) { opacity: 1 !important; }
    html body :is(.pageIcon, .playerLinkAfter, .favLinkAfter, .external, .hotness) > :is(.fa-play-circle, .fa-google, .fa-heart, .fa-star) { opacity: .75 !important; }

    /* Mix pages: the icons in front of the title are dimmed until hovered. The last rule
       cancels the .75 above there, or Players and Google would be fainter than the rest */
    html body #pageIcons > * { opacity: .5; }
    html body #pageIcons > *:is(:hover, :focus-visible) { opacity: 1; }
    html body #pageIcons .pageIcon > * { opacity: 1 !important; }

    /* Players have no dark look of their own: invert hearthis.at and SoundCloud, hue turned
       back so the accent colors stay. Other embeds hold videos or covers and are only dimmed */
    html body #content iframe { filter: brightness(.85); }
    html body #content iframe:is([src*="hearthis.at"], [src*="soundcloud.com"]) { filter: invert(.88) hue-rotate(180deg); }
    html body #column-one [id^="p-logo"] { filter: brightness(1.25); }

    ::selection { background-color: #b35c00; color: #fff; }
}`;

    // At document-start <head> may not exist yet; <html> always does. A <style>
    // directly under <html> is applied just the same.
    function addStyle( id, css ) {
        const style = document.createElement( "style" );
        style.id = id;
        style.textContent = css;
        ( document.head || document.documentElement ).appendChild( style );
        return style;
    }
    addStyle( "mdb-mixesdb-dark-link-css", CSS );
    const darkStyle = addStyle( "mdb-mixesdb-dark-css", DARK_CSS );

    /*
     * Modes
     *
     * Darker (default): page and content greys swapped, so the content is
     * darker than its surroundings. Lighter: content lighter. Off: no dark
     * mode. Remembered per browser. The attribute sits on <html> and is set at
     * document-start, so nothing flashes; a data attribute because MediaWiki
     * rewrites <html>'s classes.
     */

    const MODE_KEY = "mdbDarkMode";
    const MODES = [ "Darker", "Lighter", "Off" ];

    function getMode() {
        const mode = localStorage.getItem( MODE_KEY );
        return MODES.includes( mode ) ? mode : MODES[0];
    }

    // Tells a player frame whether its iframe is inverted (see above)
    function tellPlayer( frameWindow, origin ) {
        frameWindow.postMessage( { mdbDarkOn: getMode() !== "Off" }, origin );
    }

    const PLAYER_ORIGINS = [ "https://w.soundcloud.com", "https://hearthis.at" ];

    window.addEventListener( "message", function( event ) {
        if( event.data === "mdbDarkAsk" && PLAYER_ORIGINS.includes( event.origin ) ) tellPlayer( event.source, event.origin );
    } );

    function applyMode() {
        const mode = getMode();
        console.log( "[MixesDB Dark Mode] mode", mode );
        darkStyle.media = mode === "Off" ? "not all" : "all";
        document.documentElement.toggleAttribute( "data-mdb-dark-darker", mode === "Darker" );

        document.querySelectorAll( "iframe" ).forEach( function( frame ) {
            const origin = PLAYER_ORIGINS.find( function( o ) { return frame.src.startsWith( o + "/" ); } );
            if( origin ) tellPlayer( frame.contentWindow, origin );
        } );
    }

    // The switch: a link at the end of the "tools" box in the sidebar
    function addModeLink() {
        const list = document.querySelector( "#p-tb ul" );
        if( !list ) return;

        const item = document.createElement( "li" );
        item.id = "t-mdbDarkMode";

        const link = document.createElement( "a" );
        link.href = "#";

        const label = function() {
            link.textContent = "Dark mode: " + getMode();
        };
        label();

        link.addEventListener( "click", function( event ) {
            event.preventDefault();
            localStorage.setItem( MODE_KEY, MODES[ ( MODES.indexOf( getMode() ) + 1 ) % MODES.length ] );
            applyMode();
            label();
        } );

        item.appendChild( link );
        list.appendChild( item );
    }

    applyMode();

    if( document.readyState === "loading" ) {
        document.addEventListener( "DOMContentLoaded", addModeLink );
    } else {
        addModeLink();
    }

})();

/*
 * ## Changelog
 * 2027.01.02.1  The icons in front of the page title are dimmed until hovered.
 * 2027.01.01.4  Dark top bar in the preview lightbox.
 * 2027.01.01.3  Renamed to "MixesDB Dark Mode".
 * 2027.01.01.2  Renamed to "MixesDB Dark mode". Tools box link cycles Darker
 *               (default), Lighter, Off.
 * 2027.01.01.1  New script: the dark mode of the MixesDB script (history up to
 *               2027.01.01.31 there).
 */
