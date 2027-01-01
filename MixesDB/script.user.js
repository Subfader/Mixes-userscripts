// ==UserScript==
// @name         MixesDB (by Subfader)
// @namespace    https://github.com/Subfader/Mixes-userscripts
// @author       Subfader
// @version      2027.01.01.27
// @description  MixesDB tweaks. Monospace text (tracklists, text boxes) in 11px. Dark mode that follows the macOS appearance. Hides the "Mark as patrolled" link. Search results page: hides the quick links box lets the results use the full width and highlights the searched words, also on a page opened from the results. A search from the hearthis.at Upload Helper that lands on a mix page opens the editor and clicks "Paste player URL" (not on Fake/Repeat pages); with the popup option "Edit directly if only 1 search result" also when the search finds exactly one mix page. After the save it waits 1 s and clicks the Upload Helper popup's "Next" (popup option "Auto go to next", on by default). Tracklist Editor (edit pages and standalone): button "[mm] > [h:m:s]", repairs the quotes the editor breaks in rows like ? ("Lyrics"). Edit pages: the text box starts 250px higher and can be resized at its bottom right corner; second toolbar row with the buttons "[mm] > [h:m:s]" and "{{Subfader IDs/}}". Tells the SubMixes app on the same Mac when a mix page was saved.
// @homepageURL  https://www.mixesdb.com/w/Help:MixesDB_userscripts
// @supportURL   https://discord.com/channels/1258107262833262603/1261652394799005858
// @updateURL    https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB/script.user.js
// @downloadURL  https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/MixesDB/script.user.js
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

// @match covers every wiki page (/w/*) because the search results page comes
// in several URL shapes (/w/Special:Search?search=…, /w/index.php?search=…&title=Special:Search,
// the same with &fulltext=1). Instead of testing the URL, every search page rule
// is scoped to the body class MediaWiki puts on that page ("mw-special-Search"),
// so it is inert everywhere else. Rules meant for every page (the patrol link)
// have no such prefix.
//
// The standalone Tracklist Editor (/tools/tracklist_editor/) is not a wiki page:
// no "mw", none of the classes above. Only the Tracklist Editor parts run there.
//
// @run-at document-start + CSS kept inline (no script.css loaded via loadRawCss):
// the style is in place before the page renders, so the quick links box never
// flashes up and the results never jump from narrow to wide. loadRawCss() would
// fetch the file from GitHub after page load and show both for a moment.
//
// @grant none: the paste part needs the page's own "mw" (mw.config, mw.notify),
// like the Paste Player URLs script.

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
        if( window.top !== window.self && /^https:\/\/(www\.)?mixesdb\.com\//.test( document.referrer ) ) {
            const artworkStyle = document.createElement( "style" );
            artworkStyle.textContent = "@media screen and (prefers-color-scheme: dark) {"
                // SoundCloud: .sc-artwork; hearthis.at: its only image, the cover
                + ( location.hostname === "hearthis.at" ? "img" : ".sc-artwork" )
                + " { filter: invert(1) hue-rotate(180deg) contrast(1.316) !important; } }";
            document.documentElement.appendChild( artworkStyle );
        }
        return;
    }

    // Everything below is for the wiki itself, not for MixesDB pages in a frame
    if( window.top !== window.self ) return;

    /*
     * CSS
     */

    // Every search page selector is prefixed with this body class, see the
    // comment above.
    const SEARCH_PAGE = "body.mw-special-Search";

    const CSS = [
        // Every page: MediaWiki's "[Mark as patrolled]" link (shown to users with
        // the patrol right on new pages and on diffs). Not wanted (user request);
        // limited to the content area as asked, so a patrol link MediaWiki may put
        // elsewhere (e.g. in a special page's own markup) stays visible.
        "#mw-content-text .patrollink { display: none; }",

        // Every page: the "Powered by MediaWiki" icon in the footer, not wanted.
        "#f-poweredbyico { display: none !important; }",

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
        SEARCH_PAGE + " .mw-search-results-info { width: inherit !important; }",

        // Search results and opened result: the searched words, see "Highlighted keywords".
        // Translucent, so it works on light and dark and keeps the text color.
        "::highlight(mdb-keywords) { background-color: rgba(255,176,0,.38); }",

        // Every monospace text (the site's "Consolas, monospace" rules:
        // tracklists, text boxes, search fields, code) in 11px instead of the
        // site's 12 or 13px. The list is the site's own selectors, read from its
        // style sheets on 2027-01-01.
        'body.non-mobile.ns-0 ol,' +
        'body.non-mobile.ns-100 ol,' +
        'body.non-mobile .transcluded ol,' +
        'body.non-mobile #Tracklist + ul,' +
        'body.non-mobile #Tracklist + :not(.mw-heading2):not(h2) + ul,' +
        'body.non-mobile #Tracklist + :not(.mw-heading2):not(h2) + :not(.mw-heading2):not(h2) + ul,' +
        'body.non-mobile #Tracklist + :not(.mw-heading2):not(h2) + :not(.mw-heading2):not(h2) + :not(.mw-heading2):not(h2) + ul,' +
        'body.non-mobile #Tracklist + :not(.mw-heading2):not(h2) + :not(.mw-heading2):not(h2) + :not(.mw-heading2):not(h2) + :not(.mw-heading2):not(h2) + ul,' +
        'body.non-mobile #Tracklist + :not(.mw-heading2):not(h2) + :not(.mw-heading2):not(h2) + :not(.mw-heading2):not(h2) + :not(.mw-heading2):not(h2) + :not(.mw-heading2):not(h2) + ul,' +
        'body.non-mobile .ExplorerTracklist + ul,' +
        'body.non-mobile .ExplorerTracklist + * + ul,' +
        'body.non-mobile .ExplorerTracklist + * + * + ul,' +
        'body.non-mobile .ExplorerTracklist + * + * + * + ul,' +
        'body.non-mobile.ns-0 div#mw-content-text div.list,' +
        'body.non-mobile #lightbox.ns-0 div.list,' +
        'body.non-mobile .transcluded div.list,' +
        'body.non-mobile.ns-12 div#mw-content-text div.list,' +
        'body.non-mobile.ns-4 div#mw-content-text div.list,' +
        'body.non-mobile #tracklist li,' +
        'body.non-mobile #tracklist div.list,' +
        'body.non-mobile .ExplorerTracklist div.list,' +
        'body.non-mobile .ExplorerTracklist li,' +
        'div.list div a,' +
        '#lightbox li.aff-api-todo,' +
        '#lightbox .affList-apiDone,' +
        '#wpTextbox1,' +
        '#tlEditor-textarea,' +
        '#tlEditor-formActions textarea,' +
        'textarea#dropzone-info,' +
        '.ajaxUpload-Textarea,' +
        '.diff-editfont-monospace .diff-context,' +
        '.wikiEditor-ui textarea#find,' +
        '.wikiEditor-ui textarea#replace,' +
        '.page-Special_ReplaceText textarea,' +
        '.page-Special_ReplaceText input,' +
        'input#searchText,' +
        'input.add,' +
        'td.mw-input input,' +
        'td.mw-input textarea,' +
        'input#mw-search-cat,' +
        'input#searchInput,' +
        'div.gsc-input-box input,' +
        'input#catSearch,' +
        'input#search,' +
        '.flow-board input.mw-ui-input,' +
        '#powerSearchText,' +
        'input[name="wpNewTitleMain"],' +
        '.cs-comments textarea,' +
        'code,' +
        'tt,' +
        '.tt,' +
        'pre,' +
        'div.mw-geshi pre,' +
        'div.mw-geshi div,' +
        'a.fontNormal,' +
        '.monospace,' +
        '.mono,' +
        '.my-buttons-addMix a,' +
        '.playDur,' +
        '.idSampleDuration,' +
        // Diffs ("Show changes", history): cells and the divs holding the text;
        // not the +/- marker column, which keeps its larger size.
        'table.diff td:not(.diff-marker),' +
        'table.diff td:not(.diff-marker) div { font-size: 11px !important; }',

        // Edit pages: the corner to drag the text box taller or smaller.
        // WikiEditor turns it off ("resize: none") for its own drag bar, which
        // the site hides. The minimum keeps the box from being dragged to
        // nothing. See "Resizable text box" for the box around it.
        "textarea#wpTextbox1 { resize: vertical !important; min-height: 5em !important; }",

        // The dark mode option is of no use on a light page, DARK_CSS shows it.
        "#t-mdbDarkSwap { display: none; }"
    ].join( "\n" );

    /*
     * Dark mode
     *
     * Follows the macOS appearance (prefers-color-scheme), no switch of its own.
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

    /* Option "Darker content" (link in the tools box): the two greys change places */
    /* boxes and hover step down with the content, else they glare on it */
    html[data-mdb-dark-swap] { --mdb-bg: #1d1d1f; --mdb-surface: #161617; --mdb-raised: #1e1e20; --mdb-hover: #29292c; }

    /* only of use while the page is dark, hidden otherwise (see CSS) */
    html body #t-mdbDarkSwap { display: list-item; }

    /* Page and surfaces */
    html, html body { background: var(--mdb-bg) !important; color: var(--mdb-text); }
    html body #content, html body .mw-body, html body[class*="ns-"] #content,
    html body .mw-portlet > div, html body .pBody, html body #lightbox, html body #searchBody, html body .menu-toggle {
        background-color: var(--mdb-surface) !important; color: var(--mdb-text); border-color: var(--mdb-line) !important;
    }

    /* "Darker content": the sidebar panels only slightly set off from the page; not the header bars */
    html[data-mdb-dark-swap] body :is(.mw-portlet > div, .pBody):not(:is(#p-personal, #p-cactions, #p-cactions-mobile) *) { background-color: #1a1a1c !important; }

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
    html body :is(input[type="submit"], input[type="button"], input[type="cancel"], button:not(.gsc-search-button), .mw-ui-button, .oo-ui-buttonElement-framed > .oo-ui-buttonElement-button) {
        background: var(--mdb-hover) !important; color: var(--mdb-text) !important; border-color: var(--mdb-line) !important;
    }
    html body :is(button, .mw-ui-button, .oo-ui-buttonElement-button) :is(a, .oo-ui-labelElement-label) { color: var(--mdb-text) !important; }
    html body .oo-ui-flaggedElement-progressive.oo-ui-buttonElement-framed > .oo-ui-buttonElement-button { background: #0a64d8 !important; }
    /* black OOUI and toolbar icons */
    html body :is(.oo-ui-iconElement-icon, .oo-ui-indicatorElement-indicator, .wikiEditor-ui-toolbar .tool-select .label, .mw-echo-notifications-badge::before) { filter: invert(.85) hue-rotate(180deg); }

    /* Edit page: WikiEditor and CodeMirror */
    html body :is(.wikiEditor-ui, .wikiEditor-ui-view, .wikiEditor-ui-top, .wikiEditor-ui-toolbar, .wikiEditor-ui-toolbar .section,
        .wikiEditor-ui-toolbar .group, .wikiEditor-ui-toolbar .booklet > .index, .wikiEditor-ui-toolbar .booklet > .pages, .editOptions, .oo-ui-toolbar-bar) {
        background: var(--mdb-raised) !important; color: var(--mdb-text); border-color: var(--mdb-line) !important;
    }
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

    /* Players have no dark look of their own: invert hearthis.at and SoundCloud, hue turned
       back so the accent colors stay. Other embeds hold videos or covers and are only dimmed */
    html body #content iframe { filter: brightness(.85); }
    html body #content iframe:is([src*="hearthis.at"], [src*="soundcloud.com"]) { filter: invert(.88) hue-rotate(180deg); }
    html body #column-one [id^="p-logo"] { filter: brightness(1.25); }

    ::selection { background-color: #b35c00; color: #fff; }
}`;

    // At document-start <head> may not exist yet; <html> always does. A <style>
    // directly under <html> is applied just the same.
    const style = document.createElement( "style" );
    style.id = "mdb-mixesdb-css";
    style.textContent = CSS + "\n" + DARK_CSS;
    ( document.head || document.documentElement ).appendChild( style );

    /*
     * Dark mode option "Darker content"
     *
     * Swaps the page and content greys. Off by default, remembered per browser.
     * The attribute sits on <html> and is set at document-start, so nothing
     * flashes; a data attribute because MediaWiki rewrites <html>'s classes.
     */

    const DARK_SWAP_KEY = "mdbDarkSwap";

    function applyDarkSwap() {
        document.documentElement.toggleAttribute( "data-mdb-dark-swap", localStorage.getItem( DARK_SWAP_KEY ) === "1" );
    }

    // The switch: a link at the end of the "tools" box in the sidebar
    function addDarkSwapLink() {
        const list = document.querySelector( "#p-tb ul" );
        if( !list ) return;

        const item = document.createElement( "li" );
        item.id = "t-mdbDarkSwap";

        const link = document.createElement( "a" );
        link.href = "#";

        const label = function() {
            link.textContent = localStorage.getItem( DARK_SWAP_KEY ) === "1" ? "Dark mode: Lighter" : "Dark mode: Darker";
        };
        label();

        link.addEventListener( "click", function( event ) {
            event.preventDefault();
            localStorage.setItem( DARK_SWAP_KEY, localStorage.getItem( DARK_SWAP_KEY ) === "1" ? "0" : "1" );
            applyDarkSwap();
            label();
        } );

        item.appendChild( link );
        list.appendChild( item );
    }

    applyDarkSwap();

    if( document.readyState === "loading" ) {
        document.addEventListener( "DOMContentLoaded", addDarkSwapLink );
    } else {
        addDarkSwapLink();
    }

    // The standalone Tracklist Editor, the only page we run on that is no wiki page.
    const IS_STANDALONE_EDITOR = location.pathname.startsWith( "/tools/tracklist_editor" );


    /*
     * Highlighted keywords (search results page and the opened result)
     *
     * Marks every searched word in the result titles and text snippets,
     * neighbouring words as one mark ("all the hits") to keep it calm. Filter
     * options (incategory:"…", intitle:…), excluded words (-word) and AND/OR/NOT
     * are no keywords.
     *
     * A link clicked in a result takes the search words along in its hash, so
     * the opened page is marked too. The hash (unlike sessionStorage or a click
     * handler) also works for a new tab and a middle click.
     *
     * Uses the CSS Custom Highlight API: nothing in the page is changed, which
     * matters because MixesDB's search app draws (and redraws) the results.
     */

    const HIGHLIGHT_HASH = "#mdb-highlight=";

    // The search words of the results page, "" elsewhere and without a search.
    const searchQuery = () => new URL( location.href ).searchParams.get( "search" ) || "";

    const keywordPattern = ( query ) => {
        const words = [];
        // first drop the filter options, with quoted or plain value
        const rest = query.replace( /-?[a-z]+:("[^"]*"?|\S*)/gi, " " );
        for ( const [ , phrase, word ] of rest.matchAll( /(?<![^\s])(?:"([^"]*)"|([^\s"]+))/g ) ) {
            if ( word && ( word.startsWith( "-" ) || /^(AND|OR|NOT)$/.test( word ) ) ) continue;
            const term = ( phrase || word || "" ).replace( /[*~]\d*/g, "" ).trim();
            if ( term ) words.push( term.replace( /[.*+?^${}()|[\]\\]/g, "\\$&" ).replace( /\s+/g, "\\s+" ) );
        }
        if ( !words.length ) return null;
        // longest first, so a phrase wins over one of its words
        const any = "(?:" + words.sort( ( a, b ) => b.length - a.length ).join( "|" ) + ")(?![\\p{L}\\p{N}])";
        return new RegExp( "(?<![\\p{L}\\p{N}])" + any + "(?:\\s+" + any + ")*", "giu" );
    };

    // Mark all matches below the root elements. A phrase's words can sit in
    // separate spans or links, so the text is searched block by block and the
    // positions are mapped back to the text nodes.
    const markKeywords = ( roots, pattern ) => {
        const blocks = new Map();
        for ( const root of roots ) {
            const walker = document.createTreeWalker( root, NodeFilter.SHOW_TEXT );
            while ( walker.nextNode() ) {
                const node = walker.currentNode;
                if ( node.parentElement.closest( "script, style, textarea" ) ) continue;
                const block = node.parentElement.closest( "li, p, td, th, dt, dd, h1, h2, h3, h4, div" );
                if ( !blocks.has( block ) ) blocks.set( block, { nodes: [], text: "" } );
                const entry = blocks.get( block );
                entry.nodes.push( { node: node, start: entry.text.length } );
                entry.text += node.data;
            }
        }

        const ranges = [];
        for ( const { nodes, text } of blocks.values() ) {
            const position = ( index ) => {
                const entry = nodes.findLast( ( n ) => n.start <= index );
                return [ entry.node, index - entry.start ];
            };
            for ( const match of text.matchAll( pattern ) ) {
                const range = new Range();
                range.setStart( ...position( match.index ) );
                const [ endNode, endOffset ] = position( match.index + match[ 0 ].length - 1 );
                range.setEnd( endNode, endOffset + 1 );
                ranges.push( range );
            }
        }
        // "window.": CSS is our own style string in this script
        window.CSS.highlights.set( "mdb-keywords", new window.Highlight( ...ranges ) );
        console.log( "[MixesDB] Search words: " + ranges.length + " marks" );
    };

    // Give a result link the search words, before the browser follows it
    const tagResultLink = ( event ) => {
        const link = event.target.closest?.( "li.mw-search-result a[href]" );
        if ( !link || link.origin !== location.origin || !link.pathname.startsWith( "/w/" ) ) return;
        // a link to a section keeps its own hash
        if ( link.hash && !link.hash.startsWith( HIGHLIGHT_HASH ) ) return;
        if ( keywordPattern( searchQuery() ) ) link.hash = HIGHLIGHT_HASH + encodeURIComponent( searchQuery() );
    };

    const highlightKeywords = () => {
        if ( !window.CSS || !window.CSS.highlights || !window.Highlight ) return;

        const content = document.getElementById( "content" ) || document.body;
        const onResults = document.body.matches( SEARCH_PAGE.replace( "body", "" ) );
        let query = "";

        if ( onResults ) {
            // mousedown comes before click, middle click and the context menu,
            // keydown before Enter on a focused link
            document.addEventListener( "mousedown", tagResultLink, true );
            document.addEventListener( "keydown", tagResultLink, true );
        } else if ( location.hash.startsWith( HIGHLIGHT_HASH ) ) {
            try {
                query = decodeURIComponent( location.hash.slice( HIGHLIGHT_HASH.length ) );
            } catch ( error ) {
                console.log( "[MixesDB] Search words: unreadable hash", location.hash );
            }
            // keep the address clean for copying and bookmarking
            history.replaceState( history.state, "", location.pathname + location.search );
        }

        if ( !onResults && !keywordPattern( query ) ) return;

        const paint = () => {
            const pattern = keywordPattern( onResults ? searchQuery() : query );
            const roots = !pattern ? [] : onResults
                ? content.querySelectorAll( "li.mw-search-result :is(.mw-search-result-heading > a, .searchresult, .searchalttitle)" )
                : [ content ];
            markKeywords( roots, pattern );
        };

        // The page content shows up and changes without a page load (search
        // results, paging, tracklist format), so repaint once the DOM settled.
        let timer;
        new MutationObserver( () => {
            clearTimeout( timer );
            timer = setTimeout( paint, 100 );
        } ).observe( content, { childList: true, subtree: true, characterData: true } );
        paint();
    };

    if ( document.readyState === "loading" ) {
        document.addEventListener( "DOMContentLoaded", highlightKeywords, { once: true } );
    } else {
        highlightKeywords();
    }


    /*
     * Resizable text box (edit pages)
     *
     * The corner itself is CSS (see above). WikiEditor wraps the text box in a
     * div with a fixed height, so a dragged text box would run over whatever is
     * below it. That div gets the height of the text box while it is dragged.
     * Until then nothing is touched: the text box is "height: 100%" of the div,
     * and WikiEditor's start height counts.
     */

    const syncTextBoxHeight = () => {
        const textarea = document.getElementById( "wpTextbox1" );
        if ( !textarea || !window.ResizeObserver ) return;
        new ResizeObserver( () => {
            // The browser writes the dragged height into the style attribute.
            // None there = not dragged. The div is looked up each time, because
            // WikiEditor adds it later.
            const wrapper = textarea.closest( ".wikiEditor-ui-text" );
            if ( !wrapper || !textarea.style.height ) return;
            wrapper.style.height = textarea.offsetHeight + "px";
        } ).observe( textarea );
        console.log( "[MixesDB] Text box: resizable" );
    };

    if ( document.readyState === "loading" ) {
        document.addEventListener( "DOMContentLoaded", syncTextBoxHeight, { once: true } );
    } else {
        syncTextBoxHeight();
    }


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
     *   - hash on Special:Search = no exact match, results list -> nothing to
     *                             do, unless the option "Edit directly if only
     *                             1 search result" is on and there is exactly
     *                             one mix page (see further down)
     *   - no hash               = any other visit, also the reload after
     *                             saving -> nothing to do, no loop possible
     *
     * Mix page: unless it is in Category:Fake or Category:Repeat, and if the
     * clipboard holds that same player URL, click "Edit" (the hash goes
     * along). Edit page: wait for the "Paste player URL"
     * button of the Paste Player URLs script, wait 300 ms, click it. That
     * script reads the clipboard, adds the URL to {{Player}} and saves.
     *
     * The clipboard check is why the URL travels in the hash: the Upload
     * Helper does not wait for its copy to succeed, and a failed copy leaves
     * an older URL in the clipboard - which the Paste button would then save
     * into the wrong mix page.
     *
     * Logs are always on: this part only runs when the hash (or the save
     * flag, see "After the paste is saved" below) is there.
     */

    const PASTE_HASH = "mdb-paste-player=";
    // The tool span WikiEditor builds for the Paste Player URLs script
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

    // Same comparison as the Paste Player URLs script (normUrl / extractUrls):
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

    // Pages in these categories get no automatic paste (user request
    // 2026-12-05): a fake or repeat page has the right title but is not
    // where the player belongs. wgCategories holds the page's categories
    // without the "Category:" prefix, hidden ones included (checked
    // 2026-12-05 on 2007-06-30_-_Ben_Liebrand_-_In_The_Mix: "Repeat").
    const NO_PASTE_CATEGORIES = [ "Fake", "Repeat" ];

    const onMixPage = ( playerUrl ) => {
        const blocked = ( mw.config.get( "wgCategories" ) || [] ).find( ( cat ) => NO_PASTE_CATEGORIES.includes( cat ) );
        if ( blocked ) {
            notify( "This page is in Category:" + blocked + ", so the player URL was not pasted.", "warn" );
            return;
        }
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

    /*
     * After the paste is saved: wait 1 s, then "Next ›"
     *
     * User request 2026-12-05: once the automatic paste is saved, go on to
     * the next track by itself. "Next ›" is the button in the bar the
     * hearthis.at Upload Helper puts on top of its MixesDB popup window. Its
     * click copies the next track's player URL and searches its title - so
     * every exact match runs Edit -> Paste -> save -> Next again, and the run
     * stops by itself at the first track without an exact title match (no
     * mix page = no paste, no save), at the last track (Next greyed out) or
     * when the popup is closed.
     *
     * Edit page: right before the Paste click, a submit listener is armed.
     * Only a submit of the edit form through "Save changes" (wpSave) within
     * SAVE_WINDOW counts - that is the save the Paste Player URLs script
     * triggers with save.click(). A Paste that failed (URL already there,
     * clipboard empty) never submits, and a manual save much later is not
     * taken for ours. The submit writes a flag to sessionStorage, which
     * belongs to this window alone (the popup's MixesDB tab, not other
     * MixesDB tabs) and survives the form POST and its redirect.
     *
     * Next page load: the flag is read and removed at once (one shot). Only
     * the view of the SAME page with a NEWER revision than the edit page had
     * (wgCurRevisionId, set on edit pages too, checked 2026-12-05) proves the
     * save went through. An edit conflict, a preview or a captcha lands on
     * action=submit instead -> no Next, the run stops there.
     *
     * Then 1 s (user's wording: "after page is saved: wait 1s then go NEXT"),
     * focus (the Next click writes to the clipboard, which needs a focused
     * document), and the click once the button is enabled - it can still be
     * searching for the next track that is not on MixesDB.
     *
     * Option "Auto go to next" (user request 2026-12-06, checkbox in the
     * Upload Helper's bar, on by default = the behaviour before it existed):
     * off stops the run after the save. It is read on every poll of the
     * Next button, so unticking it during the 1 s or while Next still
     * searches stops too. Ticking it on the saved page goes Next at once
     * (no 1 s: the user just clicked), like a tick of "Edit directly if
     * only 1 search result" on its results page. Same delegated "change"
     * listener as there; the Upload Helper's own handler on the box has
     * stored the value before ours runs.
     */

    const SAVED_KEY = "mdbPastePlayerSaved";
    const SAVE_WINDOW = 15000;   // ms from the Paste click to its save's submit
    const SAVED_MAX_AGE = 60000; // ms from that submit to the saved page's load
    const NEXT_DELAY = 1000;     // ms between the saved page and the Next click (user request)
    // The Upload Helper's bar (NAV_ID "ht-helper-popup-nav") and its Next
    // button (data-dir "next"). Renaming either there breaks this silently.
    const NEXT_BUTTON = '#ht-helper-popup-nav button[data-dir="next"]';
    const BAR_TIMEOUT = 10000;   // no bar by then = not in the Upload Helper's popup
    // "Auto go to next": localStorage of www.mixesdb.com, written by the
    // Upload Helper's checkbox. Anything but "0" is on (default on). Key,
    // data-option and label class: rename on both sides or not at all.
    const AUTO_NEXT_KEY = "htHelperAutoNext";
    const AUTO_NEXT_BOX = '#ht-helper-popup-nav label.ht-helper-nav-option[data-option="auto-next"] input[type="checkbox"]';
    const SEARCH_TIMEOUT = 60000; // Next still searching by then = give up

    const watchSave = ( playerUrl ) => {
        const clicked = Date.now();
        const page = mw.config.get( "wgPageName" );
        const baseRev = mw.config.get( "wgCurRevisionId" );
        const onSubmit = ( event ) => {
            if ( Date.now() - clicked > SAVE_WINDOW ) {
                document.removeEventListener( "submit", onSubmit, true );
                return;
            }
            if ( !event.target || event.target.id !== "editform" ) return;
            if ( !event.submitter || event.submitter.id !== "wpSave" ) return;
            document.removeEventListener( "submit", onSubmit, true );
            try {
                sessionStorage.setItem( SAVED_KEY, JSON.stringify( { page, baseRev, url: playerUrl, ts: Date.now() } ) );
                log( "save submitted (base rev " + baseRev + ") – the saved page goes on to Next" );
            } catch ( e ) {
                log( "could not write the save flag (" + e.name + ") – no Next after this save" );
            }
        };
        // Capture phase: runs before any of the site's submit handlers.
        document.addEventListener( "submit", onSubmit, true );
    };

    // Read and remove at document-start, so the flag is used by exactly one
    // page load, whatever that page is. null = no flag.
    const takeFlag = ( key ) => {
        let raw;
        try {
            raw = sessionStorage.getItem( key );
            if ( raw === null ) return null;
            sessionStorage.removeItem( key );
        } catch ( e ) {
            return null;
        }
        try {
            return JSON.parse( raw ) || {};
        } catch ( e ) {
            return {};
        }
    };

    const autoNextWanted = () => {
        try {
            return localStorage.getItem( AUTO_NEXT_KEY ) !== "0";
        } catch ( e ) {
            return true;
        }
    };

    // Saved, but "Auto go to next" is off: go Next as soon as it is ticked.
    // Once per page; the listener stays for the page's lifetime (untick +
    // tick again tries again).
    let waitingForAutoNextTick = false;
    const waitForAutoNextTick = () => {
        if ( waitingForAutoNextTick ) return;
        waitingForAutoNextTick = true;
        document.addEventListener( "change", ( event ) => {
            const box = event.target;
            if ( !box || !box.matches || !box.matches( AUTO_NEXT_BOX ) || !box.checked ) return;
            log( "\"Auto go to next\" ticked – going Next" );
            whenFocused( clickNext );
        } );
    };

    const clickNext = () => {
        const started = Date.now();
        const poll = () => {
            if ( !autoNextWanted() ) {
                log( "saved, \"Auto go to next\" is off – stop here (ticking it goes Next)" );
                waitForAutoNextTick();
                return;
            }
            const button = document.querySelector( NEXT_BUTTON );
            if ( button && !button.disabled ) {
                log( "clicking Next ›:", ( button.title || "" ).split( "\n" )[ 0 ] );
                button.click();
                return;
            }
            if ( button && !button.classList.contains( "is-searching" ) ) {
                notify( "Saved. There is no next track on the hearthis.at page that is not on MixesDB." );
                return;
            }
            const waited = Date.now() - started;
            if ( !button && waited > BAR_TIMEOUT ) {
                log( "no Next button of the hearthis.at Upload Helper (not in its popup?) – stop" );
                return;
            }
            if ( waited > SEARCH_TIMEOUT ) {
                notify( "Saved. Next is still looking for a track after " + SEARCH_TIMEOUT / 1000 + " s – click it yourself.", "warn" );
                return;
            }
            setTimeout( poll, 100 );
        };
        poll();
    };

    const afterSave = ( saved ) => {
        const age = Date.now() - saved.ts;
        if ( !( age >= 0 && age < SAVED_MAX_AGE ) ) {
            log( "save flag too old or broken – no Next:", JSON.stringify( saved ) );
            return;
        }
        const action = mw.config.get( "wgAction" );
        const page = mw.config.get( "wgPageName" );
        const rev = mw.config.get( "wgCurRevisionId" );
        if ( action !== "view" || page !== saved.page ) {
            log( "the save did not land on the page (" + action + ", " + page + ") – no Next" );
            return;
        }
        if ( !( Number.isInteger( saved.baseRev ) && rev > saved.baseRev ) ) {
            log( "no new revision (" + saved.baseRev + " -> " + rev + ") – no Next" );
            return;
        }
        log( "saved as rev " + rev + ", Next in " + NEXT_DELAY + " ms" );
        setTimeout( () => whenFocused( clickNext ), NEXT_DELAY );
    };

    /*
     * No exact match, but exactly 1 search result -> open it
     *
     * User request 2026-12-06: option "Edit directly if only 1 search
     * result" in the bar of the Upload Helper's popup. When one of its
     * searches (hash = it came from the Upload Helper, never a search typed
     * here) lands on the search results and they list exactly one mix page,
     * that page is opened WITH the hash. There the exact-match run above
     * takes over unchanged: Fake/Repeat check, clipboard check, Edit, Paste,
     * save, Next. So a run through the popup's tracks now also goes on
     * after a search with a single hit.
     *
     * - The checkbox is drawn by the Upload Helper; both scripts read the
     *   same localStorage key of www.mixesdb.com ('1' = on). Rename it on
     *   both sides or not at all. Read when the results are there, so a
     *   box ticked while they load still counts.
     * - The results are drawn by MixesDB's own search app after the page
     *   load (the HTML has only "#mixesdb-advanced-search-mount"; ~0.5 s,
     *   checked 2026-12-06). Its count line "Showing 1-1 of 1 results"
     *   says when they are complete; the list items alone can't tell "1
     *   result" from "the rest is still coming".
     * - Only a result in the main namespace (mix pages,
     *   "mw-search-result-ns-0") and only a link on this site under /w/.
     * - Ticked while the results already show (user request 2026-12-06:
     *   "when checked you should auto edit and insert, just like with title
     *   match"): a results page reached through the hash keeps listening
     *   for the box being ticked and then looks at the results again, so
     *   the single result opens right away instead of from the next search.
     *   The box is found by its selector in the Upload Helper's bar
     *   (OPTION_BOX); the bar is redrawn on every state message, hence one
     *   delegated listener on the document instead of one on the box. The
     *   Upload Helper's own change handler sits on the box itself, so it
     *   has stored the new value before this one runs (bubbling).
     * - Only while the results are still the ones of OUR search. A new
     *   search from the search box loads a new page (checked 2026-12-06),
     *   which has no hash and so no listener - but the search app is
     *   client-side and could swap the results in place one day, and those
     *   must not get this player URL. So the "search" parameter of the
     *   address is compared with the one the page was loaded with (the app
     *   keeps it and only adds "&mode=simple&fulltext=1&profile=…", checked
     *   2026-12-06).
     */

    const SINGLE_RESULT_KEY = "htHelperEditSingleResult";
    const RESULT_COUNT = ".mixesdb-advanced-search-result-count";
    const RESULT_ITEMS = "ul.mw-search-results > li.mw-search-result";
    const RESULTS_TIMEOUT = 20000; // ms for the search app to show its results
    // The option's checkbox in the Upload Helper's bar (data-option
    // "single-result"; the other box there is "Auto go to next"). Renaming
    // the label class or data-option there breaks "tick = go" silently (the
    // option itself still works from the next search).
    const OPTION_BOX = '#ht-helper-popup-nav label.ht-helper-nav-option[data-option="single-result"] input[type="checkbox"]';

    // The search words of an address, spaces normalised, or "" when there
    // are none. Read at document-start for the page's own address, before
    // the search app rewrites it.
    const searchTermOf = ( href ) => {
        try {
            return ( new URL( href ).searchParams.get( "search" ) || "" ).trim().replace( /\s+/g, " " );
        } catch ( e ) {
            return "";
        }
    };
    const landedSearchTerm = searchTermOf( location.href );

    // On the results of our search with the option off: wait for it to be
    // ticked. Once per page, the listener stays for the page's lifetime
    // (untick + tick again looks again).
    let waitingForTick = false;
    const waitForTick = ( playerUrl ) => {
        if ( waitingForTick ) return;
        waitingForTick = true;
        document.addEventListener( "change", ( event ) => {
            const box = event.target;
            if ( !box || !box.matches || !box.matches( OPTION_BOX ) || !box.checked ) return;
            log( "\"Edit directly if only 1 search result\" ticked – looking at the results again" );
            onSearchPage( playerUrl );
        } );
    };

    const singleResultWanted = () => {
        try {
            return localStorage.getItem( SINGLE_RESULT_KEY ) === "1";
        } catch ( e ) {
            return false;
        }
    };

    // "Showing 1-7 of 7 results" -> 7, "… of 1,234 results" -> 1234,
    // anything else (still loading, wording changed) -> NaN.
    const resultTotal = ( text ) => {
        const match = /\bof\s+([\d,.]+)\s+results?\b/i.exec( text || "" );
        return match ? Number( match[ 1 ].replace( /\D/g, "" ) ) : NaN;
    };

    const onSearchPage = ( playerUrl ) => {
        const started = Date.now();
        const poll = () => {
            const countEl = document.querySelector( RESULT_COUNT );
            const total = countEl ? resultTotal( countEl.textContent ) : NaN;
            const items = document.querySelectorAll( RESULT_ITEMS );
            // Not ready: no count line yet, or it says 1 and the list is
            // not drawn yet.
            if ( isNaN( total ) || ( total === 1 && items.length === 0 ) ) {
                if ( Date.now() - started > RESULTS_TIMEOUT ) {
                    log( "no exact title match, and the search results never showed up – stop" );
                    return;
                }
                setTimeout( poll, 100 );
                return;
            }
            if ( !singleResultWanted() ) {
                log( "no exact title match (" + total + " results; \"Edit directly if only 1 search result\" is off – ticking it looks again)" );
                waitForTick( playerUrl );
                return;
            }
            const term = searchTermOf( location.href );
            if ( !landedSearchTerm || term !== landedSearchTerm ) {
                log( "the results are not the ones of the Upload Helper's search any more (" + JSON.stringify( landedSearchTerm ) + " -> " + JSON.stringify( term ) + ") – nothing to do" );
                return;
            }
            if ( total !== 1 || items.length !== 1 ) {
                log( "no exact title match, " + total + " results (" + items.length + " listed) – nothing to do" );
                return;
            }
            const item = items[ 0 ];
            const link = item.querySelector( ".mw-search-result-heading a[href]" );
            if ( !item.classList.contains( "mw-search-result-ns-0" ) || !link ) {
                log( "the only result is no mix page – nothing to do:", item.className );
                return;
            }
            let url;
            try {
                url = new URL( link.getAttribute( "href" ), location.href );
            } catch ( e ) {
                url = null;
            }
            if ( !url || url.origin !== location.origin || !url.pathname.startsWith( "/w/" ) ) {
                log( "the only result has an odd link – nothing to do:", link.getAttribute( "href" ) );
                return;
            }
            url.hash = PASTE_HASH + encodeURIComponent( playerUrl );
            log( "no exact title match, but exactly 1 search result – opening it:", url.href );
            location.assign( url.href );
        };
        poll();
    };

    const onEditPage = ( playerUrl ) => {
        const started = Date.now();
        const poll = () => {
            const button = document.querySelector( PASTE_BUTTON );
            if ( button ) {
                log( "button found, clicking in " + PASTE_DELAY + " ms (" + playerUrl + ")" );
                setTimeout( () => {
                    watchSave( playerUrl );
                    button.click();
                }, PASTE_DELAY );
                return;
            }
            if ( Date.now() - started > BUTTON_TIMEOUT ) {
                notify( '"Paste player URL" button not found – is the Paste Player URLs script installed?', "error" );
                return;
            }
            setTimeout( poll, 100 );
        };
        // The Paste button reads the clipboard too, which needs focus.
        whenFocused( poll );
    };

    /*
     * Saved mix page -> tell the SubMixes app
     *
     * User request 2026-12-29: the SubMixes app shows the tracklists of mix
     * pages and should read a page again as soon as it was saved here. The
     * app (repo SubMixes, MixesDBSaveListener) listens on this Mac only, at
     * 127.0.0.1. Port, path, "page" and the hash below are a contract: change
     * them on both sides or not at all.
     *
     * - Why not a submixes:// link: it would put the app in front of the
     *   browser after every save, and start it when it isn't running.
     * - On only in browsers the app has opened a MixesDB page in: its links
     *   end in "mdbSubMixes=1", which is remembered in localStorage. Chrome
     *   asks once whether mixesdb.com may talk to programs on this computer,
     *   and nobody without the app should ever see that question.
     * - "Saved" is proven like for the paste above (see watchSave() and
     *   afterSave()): the edit form was sent with "Save changes", and the next
     *   page is the view of the same page with a newer revision. A flag of its
     *   own, because the paste's flag means "go Next".
     * - The app not running is normal: the request fails, nothing happens.
     */

    const SUBMIXES_HASH = /[#&]mdbSubMixes=1(?=&|$)/;
    const SUBMIXES_ON_KEY = "mdbSubMixesCallback";
    const SUBMIXES_SAVED_KEY = "mdbSubMixesSaved";
    const SUBMIXES_URL = "http://127.0.0.1:47826/mixesdb-saved?page=";

    const logSubMixes = ( ...args ) => console.log( "[MixesDB] SubMixes callback:", ...args );

    const subMixesWanted = () => {
        try {
            if ( SUBMIXES_HASH.test( location.hash ) ) {
                localStorage.setItem( SUBMIXES_ON_KEY, "1" );
                // Alone in the hash it has done its job. Behind the app's "Merge" link the
                // hash stays as it is: the Tracklist Importer still has to read it.
                if ( location.hash === "#mdbSubMixes=1" ) {
                    history.replaceState( history.state, "", location.pathname + location.search );
                }
            }
            return localStorage.getItem( SUBMIXES_ON_KEY ) === "1";
        } catch ( e ) {
            return false;
        }
    };

    const watchSaveForSubMixes = () => {
        document.addEventListener( "submit", ( event ) => {
            if ( !event.target || event.target.id !== "editform" ) return;
            if ( !event.submitter || event.submitter.id !== "wpSave" ) return;
            if ( !window.mw || !mw.config || mw.config.get( "wgNamespaceNumber" ) !== 0 ) return;
            try {
                sessionStorage.setItem( SUBMIXES_SAVED_KEY, JSON.stringify( {
                    page: mw.config.get( "wgPageName" ),
                    baseRev: mw.config.get( "wgCurRevisionId" ),
                    ts: Date.now()
                } ) );
            } catch ( e ) {
                logSubMixes( "could not write the save flag (" + e.name + ")" );
            }
        }, true );
    };

    const tellSubMixes = async ( saved ) => {
        const age = Date.now() - saved.ts;
        const rev = mw.config.get( "wgCurRevisionId" );
        if ( !( age >= 0 && age < SAVED_MAX_AGE ) || !isMixPage() || mw.config.get( "wgPageName" ) !== saved.page
            || !( Number.isInteger( saved.baseRev ) && rev > saved.baseRev ) ) {
            logSubMixes( "not saved – nothing to tell:", JSON.stringify( saved ), "now rev", rev );
            return;
        }
        const pageId = mw.config.get( "wgArticleId" );
        try {
            const answer = await ( await fetch( SUBMIXES_URL + pageId, { method: "POST" } ) ).json();
            logSubMixes( "page " + pageId + ( answer.known ? " – the app reads it again" : " – no mix in the app is linked to it" ) );
        } catch ( e ) {
            logSubMixes( "app not reached (not running, or the browser does not allow it):", e.message );
        }
    };

    if ( !IS_STANDALONE_EDITOR && subMixesWanted() ) {
        const savedForSubMixes = takeFlag( SUBMIXES_SAVED_KEY );
        if ( savedForSubMixes ) whenReady( () => tellSubMixes( savedForSubMixes ) );
        watchSaveForSubMixes();
    }

    // Both at document-start: the flag and the hash are taken off before
    // anything else can see them. Not in the standalone Tracklist Editor: opened
    // between a save and the saved page, it would use up the one-shot flag.
    const saved = IS_STANDALONE_EDITOR ? null : takeFlag( SAVED_KEY );
    if ( saved ) whenReady( () => afterSave( saved ) );

    const pastePlayerUrl = IS_STANDALONE_EDITOR ? null : takePasteHash();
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
                } else if ( mw.config.get( "wgCanonicalSpecialPageName" ) === "Search" ) {
                    onSearchPage( pastePlayerUrl );
                } else {
                    log( "no exact title match (" + mw.config.get( "wgPageName" ) + ") – nothing to do" );
                }
            } );
        }
    }

    /*
     * Tracklist Editor: "[mm] > [h:m:s]" button
     *
     * Turns minute cues into clock times ("[155]" -> "[2:35]"), placed right
     * before the site's own "[h:m:s] > [m]" button (type "durToMins"). That one
     * is NOT the way back: it reads "[2:35]" as 2 minutes 35 seconds.
     * It changes the text right here in the browser, without the Tracklist
     * Editor API, and touches nothing but the cues.
     */

    const DUR_TO_MINS_BUTTON = "#tlEditor-button-durToMins"; // the site's button
    const MINS_TO_DUR_ID = "mdb-tlEditor-minsToDur";
    const EDITOR_TIMEOUT = 20000;

    const logEditor = ( ...args ) => console.log( "[MixesDB] [mm] > [h:m:s]:", ...args );

    // The cue is the bracket a row starts with (after the optional "#" of the
    // wiki list) – "[303]" at the end of a row is a label.
    const ROW_CUE = /^([ \t]*(?:#[ \t]*)?\[)([\d?:]+)(?=\])/gm;

    // Splits a cue into its parts as written, null if it is none. Same reading
    // as the Tracklist Cue Switcher: "[NN:NN]" is minutes and seconds, "[N:NN]"
    // is hours and minutes.
    const parseCue = ( cue ) => {
        let m = cue.match( /^(?=[\d?]{2,3}(?::|$))(\d*\?*)(?::([\d?]{2}))?$/ );
        if ( m ) return { total: m[ 1 ], secs: m[ 2 ] };
        m = cue.match( /^(\d{1,2}|\?):([\d?]{2})(?::([\d?]{2}))?$/ );
        return m ? { hour: m[ 1 ], mins: m[ 2 ], secs: m[ 3 ] } : null;
    };

    // The hour a cue is in, null if the cue alone doesn't tell: "064" -> 1,
    // "12?" -> 2 (120 to 129), "??" -> null (0 to 99).
    const hourOf = ( parts ) => {
        if ( !parts || parts.hour === "?" ) return null;
        if ( parts.hour ) return Number( parts.hour );
        const min = Math.floor( Number( parts.total.replace( /\?/g, "0" ) ) / 60 );
        const max = Math.floor( Number( parts.total.replace( /\?/g, "9" ) ) / 60 );
        return min === max ? min : null;
    };

    // One format for the whole tracklist, like in the other userscripts:
    // - No cue has real seconds (always so when all cues are minutes): the ":00"
    //   would say nothing, so every cue becomes H:MM ("155" -> "2:35"), also
    //   those already written with ":00".
    // - Else the seconds stay and the minute cues get ":00": H:MM:SS as soon as
    //   one cue is at 60 minutes or later, MM:SS if none is.
    // From 10 hours on the seconds stay as well: "[10:05]" would be read as
    // 10 minutes 5 seconds.
    // Unknown cues follow the Tracklist Cue Switcher: "12?" -> "2:0?", and "??"
    // gets its hour from the cues around it if both are in the same one ("0:??"),
    // else "?:??".
    const convertCues = ( text ) => {
        const cues = Array.from( text.matchAll( ROW_CUE ), ( match ) => parseCue( match[ 2 ] ) );
        const hours = cues.map( hourOf );
        const withSecs = hours.some( ( hour ) => hour >= 10 ) ||
            cues.some( ( parts ) => parts && parts.secs && !/^(00|\?\?)$/.test( parts.secs ) );
        const withHour = !withSecs || cues.some( ( parts, i ) => hours[ i ] > 0 ||
            ( parts && parts.total && Number( parts.total.replace( /\?/g, "0" ) ) >= 60 ) );

        const convert = ( cue, i ) => {
            const parts = cues[ i ];
            if ( !parts || ( withSecs && ( parts.hour || parts.secs ) ) ) return cue;
            if ( parts.hour ) return ( hours[ i ] === null ? "?" : hours[ i ] ) + ":" + parts.mins;

            const isUnknown = parts.total.includes( "?" );
            let hour = hours[ i ];
            let mins = "??";
            if ( hour === null ) {
                const known = ( h ) => h !== null;
                const before = hours.slice( 0, i ).filter( known ).pop() || 0; // a mix starts in hour 0
                const after = hours.slice( i + 1 ).find( known );
                hour = before === after ? before : "?";
            } else {
                mins = String( Number( parts.total.replace( /\?/g, "0" ) ) % 60 ).padStart( 2, "0" );
                if ( isUnknown ) mins = mins[ 0 ] + "?";
            }
            return ( withHour ? hour + ":" : "" ) + mins +
                ( withSecs ? ":" + ( isUnknown ? "??" : "00" ) : "" );
        };

        let i = 0;
        let count = 0;
        const converted = text.replace( ROW_CUE, ( match, start, cue ) => {
            const newCue = convert( cue, i++ );
            if ( newCue !== cue ) count++;
            return start + newCue;
        } );
        return { text: converted, count, format: ( withHour ? "H:" : "" ) + "MM" + ( withSecs ? ":SS" : "" ) };
    };

    // Selects the whole tracklist, ready to copy. The site's own buttons end the
    // same way. The focus is needed for Cmd+C to reach the textarea (the click
    // left it on the button); preventScroll keeps the page where it is.
    const selectEditorText = ( textarea ) => {
        textarea.focus( { preventScroll: true } );
        textarea.select();
        logEditor( "selected " + ( textarea.selectionEnd - textarea.selectionStart ) +
            " of " + textarea.value.length + " characters" );
    };

    // Puts a button's finished text into the editor. Every button we add to the
    // Tracklist Editor has to end here, so Undo, the feedback box, the active
    // button and the selection work the same for all of them.
    const showInEditor = ( button, textarea, text ) => {
        const before = textarea.value;
        textarea.value = text;
        // Lets the site copy the change into the page's text box and resize the
        // editor; both listen for "input", which a script's change does not fire.
        textarea.dispatchEvent( new Event( "input", { bubbles: true } ) );

        // The site's feedback box is about the text before the change. Looked up
        // next to the textarea, because the Tracklist Importer can have a box
        // with the same id further up.
        const feedback = document.querySelector( "#tlEditor-textarea ~ #tlEditor-feedback" );
        if ( feedback ) feedback.remove();

        // Same as the site's own setUndo(), which is not reachable from here:
        // its Undo button puts back whatever is in data-text.
        const undo = document.querySelector( "#tlEditor-undo" );
        const redo = document.querySelector( "#tlEditor-redo" );
        if ( undo ) {
            undo.setAttribute( "data-text", before );
            undo.disabled = false;
            undo.style.display = "";
        }
        if ( redo ) {
            redo.setAttribute( "data-text", "" );
            redo.disabled = true;
        }

        document.querySelectorAll( "#tlEditor-menu .active" ).forEach( ( el ) => el.classList.remove( "active" ) );
        button.classList.add( "active" );

        // Last, because setting the text above drops any selection.
        selectEditorText( textarea );
    };

    const onMinsToDurClick = ( event ) => {
        // The site binds its API call to every ".tlEditor-button" and would send
        // this one off without a type. This listener is a capturing one, so it
        // runs first no matter which of the two was added first.
        event.preventDefault();
        event.stopImmediatePropagation();

        const textarea = document.querySelector( "#tlEditor-textarea" );
        if ( !textarea ) return logEditor( "no #tlEditor-textarea – nothing to do" );

        const result = convertCues( textarea.value );
        logEditor( result.count + " cues converted to " + result.format );
        // Nothing to convert: the text is already the finished one. It is only
        // selected, so Undo keeps the step before.
        if ( !result.count ) return selectEditorText( textarea );

        showInEditor( event.currentTarget, textarea, result.text );
    };

    const addMinsToDurButton = ( durToMins ) => {
        const button = document.createElement( "a" );
        button.id = MINS_TO_DUR_ID;
        button.className = "tlEditor-button nobr";
        button.href = "javascript:void(0)";
        button.target = "_top";
        button.title = 'Switch "[mm]" or "[mmm]" to "[h:mm]", e.g. "[059]" to "[0:59]" and "[155]" to "[2:35]" (with seconds if other cues in the tracklist have them)';
        button.textContent = "[mm] > [h:m:s]";
        button.addEventListener( "click", onMinsToDurClick, true );

        const item = document.createElement( "li" );
        item.append( button );
        // The space keeps the gap the site's own buttons have between them.
        durToMins.closest( "li" ).before( item, " " );
        logEditor( "button added" );
    };

    /*
     * Tracklist Editor: repair what its API breaks
     *
     * Every answer of the Tracklist Editor API passes through here before the
     * site puts it into the editor, whatever button asked for it. So Undo, the
     * selection and the copy in the page's text box work as always.
     *
     * Known bug, quotes (checked 2026-12-29). In a row like
     *     ''? ("Beautiful") [Label]''
     * the API turns every " into ' and then turns the outer pair back. For the
     * closing one it takes the last ' of the row, which belongs to the closing
     * '' (italics), and drops what it doesn't expect there:
     *     ''? ("Beautiful') [Label] '")
     * Other rows only keep the ' ("? ('Beautiful') [Label]"), and in italics
     * that can end in three of them in a row, which is wiki code for bold.
     * In normal tracks " to ' is the API's wanted style and stays:
     *     Artist - Track ('Beautiful' Mix)
     *
     * The quotes come from the row as it was sent, everything else from the
     * answer. Without such a row (sent broken already, or the API changed its
     * words) the known pattern is undone.
     */

    const EDITOR_API = "/tools/api/api.php";
    // "# [1:39] " in front of a track.
    const ROW_PREFIX = /^\s*(?:#\s*)?(?:\[[\d?:]+\]\s*)?/;
    // What the API makes of the '' at the end of a row (it can add '' behind it).
    const BROKEN_END = / '"\)(?:'')?$/;
    // An unknown track with something in brackets, also "Artist - ? (".
    const UNKNOWN_TRACK = /(?:^|\s)\? ?\(/;
    const QUOTES = /["'“”„‘’‚´`]/;
    const QUOTES_AND_SPACES = /[\s"'“”„‘’‚´`]+/g;

    const logRepair = ( ...args ) => console.log( "[MixesDB] Tracklist Editor repair:", ...args );

    // Splits a row into prefix, italics and track. "letters" is the track without
    // quotes and spaces, "gaps" are the quotes and spaces around each letter.
    const readRow = ( row ) => {
        const prefix = row.match( ROW_PREFIX )[ 0 ];
        let track = row.slice( prefix.length ).trimEnd();
        const isBroken = BROKEN_END.test( track );
        if ( isBroken ) track = track.replace( BROKEN_END, "" ).replace( /^''/, "" );
        const italics = track.match( /^''(.+)''$/ );
        if ( italics ) track = italics[ 1 ];
        const letters = Array.from( track.replace( QUOTES_AND_SPACES, "" ) );
        return {
            row, prefix, track, isBroken, letters,
            isItalic: isBroken || !!italics,
            gaps: track.split( /[^\s"'“”„‘’‚´`]/u ),
            key: letters.join( "" ).toLowerCase()
        };
    };

    // The answer's track with the quotes of the sent one. Quotes only the answer
    // has are kept, they are spelling fixes ("Dont" to "Don't").
    const withSentQuotes = ( answer, sent ) => answer.gaps.map( ( gap, i ) => {
        const sentGap = sent.gaps[ i ];
        const newGap = QUOTES.test( sentGap )
            ? sentGap.replace( /[“”„]/g, '"' ).replace( /[‘’‚´`]/g, "'" ).replace( /\s+/g, " " )
            : gap;
        return newGap + ( answer.letters[ i ] || "" );
    } ).join( "" );

    // ? ('Beautiful') -> ? ("Beautiful"), whatever mix of quotes is around it.
    const quoteUnknown = ( track ) =>
        track.replace( /((?:^|\s)\? ?\()["']((?:[^()]|\([^()]*\))+?)["']\)/g, '$1"$2")' );

    const repairRow = ( row, sentRows ) => {
        const answer = readRow( row );
        const match = sentRows.get( answer.key );
        const sent = match && match.letters.length === answer.letters.length ? match : null;
        const isNewBold = !!sent && row.includes( "'''" ) && !sent.row.includes( "'''" );
        const isUnknown = UNKNOWN_TRACK.test( answer.track );
        if ( !answer.isBroken && !isUnknown && !isNewBold ) return row;

        let track = sent ? withSentQuotes( answer, sent ) : answer.track;
        if ( isUnknown ) track = quoteUnknown( track );
        if ( !answer.isBroken && track === answer.track ) return row;

        const italics = answer.isItalic || ( sent && sent.isItalic ) ? "''" : "";
        return answer.prefix + italics + track + italics;
    };

    // By content, not by row number: "Flip order" and others move rows.
    const repairAnswer = ( text, sentText ) => {
        const sentRows = new Map();
        sentText.split( "\n" ).map( readRow ).forEach( ( sent ) => {
            if ( sent.key && !sent.isBroken && !sentRows.has( sent.key ) ) sentRows.set( sent.key, sent );
        } );
        return text.split( "\n" ).map( ( row ) => {
            const repaired = repairRow( row, sentRows );
            if ( repaired !== row ) logRepair( row, "->", repaired );
            return repaired;
        } ).join( "\n" );
    };

    // dataFilter gets the raw answer before the site's own code sees it. An answer
    // we can't read goes on unchanged.
    const hookEditorApi = ( $ ) => {
        $.ajaxPrefilter( ( options, original ) => {
            const data = original.data;
            if ( !data || data.query !== "tracklistEditor" || !String( options.url ).includes( EDITOR_API ) ) return;
            options.dataFilter = ( raw ) => {
                try {
                    const answer = JSON.parse( raw );
                    if ( !answer || !answer.text ) return raw;
                    const text = repairAnswer( answer.text, String( data.text || "" ) );
                    if ( text === answer.text ) return raw;
                    answer.text = text;
                    return JSON.stringify( answer );
                } catch ( e ) {
                    logRepair( "answer left as it is:", e );
                    return raw;
                }
            };
        } );
        logRepair( "active" );
    };

    // The Tracklist Editor and the site's jQuery can show up after the page is
    // parsed, hence the poll.
    const waitFor = ( find, then, missing ) => {
        const started = Date.now();
        const poll = () => {
            const found = find();
            if ( found ) return then( found );
            if ( Date.now() - started > EDITOR_TIMEOUT ) return logEditor( missing );
            setTimeout( poll, 200 );
        };
        poll();
    };

    /*
     * Higher text box (edit pages)
     *
     * WikiEditor measures the text box once and writes that height on the div
     * around it (see "Resizable text box"). Adding to the div after that is
     * enough, the text box fills it.
     */

    const EXTRA_HEIGHT = 250; // px (user request)

    const raiseTextBox = ( wrapper ) => {
        // Already dragged by the user: that height counts.
        if ( document.getElementById( "wpTextbox1" ).style.height ) return;
        const before = wrapper.offsetHeight;
        wrapper.style.height = before + EXTRA_HEIGHT + "px";
        console.log( "[MixesDB] Text box: height " + before + " -> " + wrapper.offsetHeight + " px" );
    };

    /*
     * Second toolbar row (edit pages): "[mm] > [h:m:s]" (mix pages only) and
     * "{{Subfader IDs/}}". "Paste player URL" of Paste Player URLs sits there too.
     *
     * "[mm] > [h:m:s]" does the same conversion as the Tracklist Editor's button, but on the page's
     * own text box, and only inside its "== Tracklist ==" section.
     */

    // Puts text over start–end of the text box. insertText keeps the browser's own
    // undo (Cmd+Z) and fires "input", which the site needs to keep its Tracklist
    // Editor in step. Setting the value does neither, so it is only the fallback.
    const replaceInTextarea = ( textarea, start, end, insert ) => {
        const text = textarea.value;
        const expected = text.slice( 0, start ) + insert + text.slice( end );
        textarea.focus( { preventScroll: true } );
        textarea.setSelectionRange( start, end );
        document.execCommand( "insertText", false, insert );
        if ( textarea.value !== expected ) {
            textarea.value = expected;
            textarea.dispatchEvent( new Event( "input", { bubbles: true } ) );
        }
    };

    // The section's body: from the end of the "== Tracklist ==" line to the next
    // heading or the first category. Copy of tlImporter_findTracklistSection() in
    // shared/tracklist_importer/merge_core.js (this script loads no shared files).
    const findTracklistSection = ( pageText ) => {
        const head = /^[ \t]*==\s*Tracklist\s*==[ \t]*$/mi.exec( pageText );
        if ( !head ) return null;
        const start = head.index + head[ 0 ].length;
        const next = /^[ \t]*(==[^=].*==[ \t]*|\[\[Category:[^\]]*\]\].*)$/mi.exec( pageText.slice( start ) );
        return { start, end: next ? start + next.index : pageText.length };
    };

    const onToolbarMinsToDur = ( textarea ) => {
        const tell = ( msg, type ) => {
            logEditor( "toolbar:", msg );
            mw.notify( msg, { title: "[mm] > [h:m:s]", type } );
        };
        const text = textarea.value;
        const section = findTracklistSection( text );
        if ( !section ) return tell( "This text has no \"== Tracklist ==\" section.", "warn" );

        const result = convertCues( text.slice( section.start, section.end ) );
        if ( !result.count ) return tell( "No cues to convert in the tracklist.", "info" );

        const scrollTop = textarea.scrollTop;
        const caret = textarea.selectionStart;
        replaceInTextarea( textarea, section.start, section.end, result.text );
        textarea.setSelectionRange( caret, caret );
        textarea.scrollTop = scrollTop;
        logEditor( "toolbar: " + result.count + " cues converted to " + result.format );
    };

    // At the cursor. Selected text becomes the template's name (behind the "/"),
    // without the blanks around it, which stay outside. The cursor ends up in front
    // of the "}}": behind the name, or ready to type it.
    const SUBFADER_IDS = "{{Subfader IDs/}}";

    const onToolbarSubfaderIds = ( textarea ) => {
        const { selectionStart: start, selectionEnd: end, scrollTop } = textarea;
        const [ , before, name, after ] = /^(\s*)([\s\S]*?)(\s*)$/.exec( textarea.value.slice( start, end ) );
        const nameAt = SUBFADER_IDS.indexOf( "}}" );
        const insert = SUBFADER_IDS.slice( 0, nameAt ) + name + SUBFADER_IDS.slice( nameAt );
        replaceInTextarea( textarea, start, end, before + insert + after );
        const caret = start + before.length + nameAt + name.length;
        textarea.setSelectionRange( caret, caret );
        textarea.scrollTop = scrollTop;
        logEditor( "toolbar: " + insert + " inserted at " + start );
    };

    const TOOLBAR_BUTTONS = [
        {
            id: "mdbMinsToDur",
            text: "[mm] > [h:m:s]",
            title: 'Tracklist: switch "[mm]" or "[mmm]" to "[h:mm]", e.g. "[155]" to "[2:35]"',
            filters: [ "body.ns-0" ], // mix pages, like the site's own tracklist buttons
            position: 2, // 1 is "Paste player URL"
            onClick: onToolbarMinsToDur
        },
        {
            id: "mdbSubfaderIds",
            text: SUBFADER_IDS,
            title: "Insert " + SUBFADER_IDS + " at the cursor",
            position: 3,
            onClick: onToolbarSubfaderIds
        }
    ];

    // Second toolbar row for the buttons of all our userscripts. Whichever script
    // comes first creates it. The same function is in Paste_Player_URLs/script.user.js –
    // change both. The id must not start with "mdb": shared/global.js removes such
    // elements when the URL changes.
    // WikiEditor can only add buttons to its own row, so they are added there and
    // moved here right away. "position" keeps the order fixed, whichever script
    // runs first.
    const moveToUserscriptsRow = ( button, position ) => {
        let row = document.getElementById( "userscriptsToolbarRow" );
        if ( !row ) {
            row = document.createElement( "div" );
            row.id = "userscriptsToolbarRow";
            row.className = "section"; // WikiEditor's own styles for buttons
            // The label rule undoes the site's big bold text on buttons without an icon.
            row.innerHTML = `<style>
                #userscriptsToolbarRow { clear: both; border-top: 1px solid #eee; }
                #userscriptsToolbarRow .group { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; float: none; border-right: 0; }
                #userscriptsToolbarRow .oo-ui-buttonElement-button { margin: 0; border-radius: 3px; background: #e4e7ea; }
                #userscriptsToolbarRow .oo-ui-buttonElement-button:hover { background: #d5d9dd; }
                #userscriptsToolbarRow .oo-ui-labelElement-label { font-size: inherit; font-weight: normal; }
            </style><div class="group"></div>`;
            button.closest( ".wikiEditor-ui-toolbar" ).appendChild( row );
        }
        button.style.order = position;
        row.querySelector( ".group" ).appendChild( button );
    };

    const addToolbarButton = ( $textarea, { id, text, title, filters, position, onClick } ) => {
        const findButton = () => document.querySelector( '[rel="' + id + '"]' );
        if ( findButton() ) return;
        const groups = document.querySelectorAll( ".wikiEditor-ui-toolbar .section-main .group" );
        const lastGroup = groups.length ? groups[ groups.length - 1 ].getAttribute( "rel" ) : "insert";
        const tool = {
            label: title,
            type: "button",
            oouiIcon: "nothing",
            action: { type: "callback", execute: () => onClick( $textarea[ 0 ] ) }
        };
        if ( filters ) tool.filters = filters;
        $textarea.wikiEditor( "addToToolbar", { section: "main", group: lastGroup, tools: { [ id ]: tool } } );
        const button = findButton();
        if ( !button ) return logEditor( "toolbar: " + text + " not added" + ( filters ? " (no mix page)" : "" ) );
        // Same markup as the site's text buttons ("[Cat]").
        const icon = button.querySelector( ".oo-ui-iconElement-icon" );
        const label = button.querySelector( ".oo-ui-labelElement-label" );
        if ( icon ) icon.className = "fa fa-lg fa-nothing has-label";
        if ( label ) label.textContent = text;
        moveToUserscriptsRow( button, position );
        logEditor( "toolbar: " + text + " added" );
    };

    const addToolbarButtons = ( $textarea ) => {
        if ( !$textarea[ 0 ] || $textarea[ 0 ].id !== "wpTextbox1" ) return;
        TOOLBAR_BUTTONS.forEach( ( button ) => addToolbarButton( $textarea, button ) );
    };

    // Only after the site's own toolbar module, which creates the group we add to:
    // mw.hook runs its handlers in the order they were added, and also
    // right away if the toolbar is there already.
    const watchToolbar = () => {
        let registered = false;
        const register = () => {
            if ( registered ) return;
            registered = true;
            mw.hook( "wikiEditor.toolbarReady" ).add( addToolbarButtons );
        };
        waitFor( () => mw.loader && mw.loader.using && mw.hook,
            () => mw.loader.using( "ext.mixesdb.wiki-editor-custom-toolbar" ).then( register, register ),
            "toolbar: mw.loader never showed up – buttons not added" );
        setTimeout( register, 5000 ); // in case that module never answers
    };

    if ( IS_STANDALONE_EDITOR || [ "edit", "submit" ].includes( new URLSearchParams( location.search ).get( "action" ) ) ) {
        waitFor( () => document.querySelector( "li > " + DUR_TO_MINS_BUTTON ), addMinsToDurButton,
            "no " + DUR_TO_MINS_BUTTON + " on this page – button not added" );
        waitFor( () => window.jQuery && window.jQuery.ajaxPrefilter && window.jQuery, hookEditorApi,
            "no jQuery on this page – the editor's quotes are not repaired" );
    }
    if ( !IS_STANDALONE_EDITOR && [ "edit", "submit" ].includes( new URLSearchParams( location.search ).get( "action" ) ) ) {
        waitFor( () => {
            const wrapper = document.querySelector( ".wikiEditor-ui-text" );
            return wrapper && wrapper.style.height && wrapper.querySelector( "#wpTextbox1" ) && wrapper;
        }, raiseTextBox, "no WikiEditor on this page – text box height unchanged" );
        whenReady( watchToolbar );
    }

})();

/*
 * ## Changelog
 * 2027.01.01.27  Dark mode: the artwork in SoundCloud and hearthis.at players keeps its colors.
 * 2027.01.01.26  Dark mode: the move arrow has the same grey as the edit and preview icons.
 * 2027.01.01.25  Dark mode: the text in the edit box is yellow.
 * 2027.01.01.24  Dark mode: the search page's "No results found" box is dark too.
 * 2027.01.01.23 Diffs in 11px.
 * 2027.01.01.22 Dark mode: the tools box link is now "Dark mode: Darker" / "Dark mode: Lighter".
 * 2027.01.01.21 Dark mode, "Darker content": darker page background, calmer sidebar panels.
 * 2027.01.01.20 Dark mode, "Darker content": darker again.
 * 2027.01.01.19 Dark mode, "Darker content": boxes and hover darker too.
 * 2027.01.01.18 Dark mode: option "Darker content" in the tools box, swaps the two greys.
 * 2027.01.01.17 Dark mode: dark compared revisions in the history, footer without background.
 * 2027.01.01.16  All monospace text (tracklists, text boxes, search fields) in 11px.
 * 2027.01.01.15  A page opened from the search results (also in a new tab) has the
 *               searched words highlighted too.
 * 2027.01.01.14  Search results page: the searched words are highlighted in titles
 *               and snippets, neighbouring ones as one mark.
 * 2027.01.01.13 Dark mode: no lighter bar behind the header tabs and user links.
 * 2027.01.01.12 Dark mode: visited links more violet again.
 * 2027.01.01.11 Dark mode: changed words in diffs much stronger marked.
 * 2027.01.01.10 Dark mode: diff lines with a transparent background color instead of
 *               a border.
 * 2027.01.01.9  Dark mode: white page and tabs on template, talk and other non-mix
 *               namespaces (e.g. when creating a new template).
 * 2027.01.01.8  Footer: "Powered by MediaWiki" icon hidden.
 * 2027.01.01.7  Dark mode: solid, dark separators in the Explorer form instead of dotted ones.
 * 2027.01.01.6  Dark mode: empty looking Diff boxes of the Tracklist Importer, black unchanged
 *               lines in "Show changes".
 * 2027.01.01.6  Dark mode: visited links only slightly different from the link blue.
 * 2027.01.01.5  Dark mode: Explorer result title bars and tracklists, other leftover light boxes.
 * 2027.01.01.4  Dark mode: bluer violet for visited links.
 * 2027.01.01.3  Dark mode: no light borders around images, darker violet for visited links.
 * 2027.01.01.2  Dark mode: Insert buttons, upload drop zone, watch/favorite tabs,
 *               brighter play/heart/star icons, dark hearthis.at/SoundCloud players.
 * 2027.01.01.1  Dark mode: follows the system appearance (prefers-color-scheme),
 *               colors after macOS dark mode.
 * 2026.12.31.3  "{{Subfader IDs/}}": selected text is put behind the "/"
 *               instead of being replaced.
 * 2026.12.31.2  Second toolbar row: every button has its own background,
 *               all texts in the same small, normal font.
 * 2026.12.31.1  Edit pages: second toolbar row for the buttons of our userscripts.
 *               "[mm] > [h:m:s]" moved there. New button "{{Subfader IDs/}}": inserts
 *               that text, with the cursor behind the "/".
 * 2026.12.30.2  Edit pages: the text box starts 250px higher. Mix pages: button
 *               "[mm] > [h:m:s]" in the toolbar above it, changes only the cues in
 *               the "== Tracklist ==" section.
 * 2026.12.30.1  Edit pages: the text box can be resized at its bottom right
 *               corner.
 * 2026.12.29.3  Mix pages: after a save the SubMixes app on the same Mac is told,
 *               so it reads the page's tracklist again. Only in browsers in
 *               which the app has opened a MixesDB page.
 * 2026.12.29.2  Also runs in the standalone Tracklist Editor
 *               (/tools/tracklist_editor/): button "[mm] > [h:m:s]". Both editors:
 *               quotes the Tracklist Editor breaks in rows like
 *               ''? ("Lyrics") [Label]'' are repaired in every answer.
 * 2026.12.29.1  "[mm] > [h:m:s]": the finished text is selected, ready to copy.
 * 2026.12.27.3  "[mm] > [h:m:s]": no seconds if they would all be 00 ("[2:35]"
 *               instead of "[2:35:00]"); existing ":00" are removed too.
 * 2026.12.27.2  "[mm] > [h:m:s]": one format for the whole tracklist – with a
 *               cue at 60 minutes or later every cue gets the hour ("[0:06:00]"
 *               instead of "[06:00]" next to "[1:04:00]"). Fully unknown cues
 *               ("[??]", "[1??]") are converted too.
 * 2026.12.27.1  Edit pages: button "[mm] > [h:m:s]" in the Tracklist Editor, right
 *               before the site's "[h:m:s] > [m]".
 * 2026.12.07.2  Every page: MediaWiki's "Mark as patrolled" link
 *               (#mw-content-text .patrollink) is hidden.
 * 2026.12.07.1  The "Tracklist format" dropdown is no longer hidden here – that
 *               moved to the Tracklist Cue Switcher (user request).
 * 2026.12.06.4  The Next after a save follows the new "Auto go to next" option
 *               in the Upload Helper's popup bar (on by default); ticking it
 *               on the saved page goes Next at once.
 * 2026.12.06.3  Mix pages: MixesDB's "Tracklist format" dropdown
 *               (.mixesdb-format-picker) is hidden.
 * 2026.12.06.2  Ticking "Edit directly if only 1 search result" while the
 *               results of such a search show opens the single result right
 *               away (and pastes, like on an exact match) instead of waiting
 *               for the next search.
 * 2026.12.06.1  Option "Edit directly if only 1 search result" (checkbox in the
 *               Upload Helper's popup bar): a search from it without an exact
 *               match but with exactly one mix page in the results opens that
 *               page and pastes there like on an exact match.
 * 2026.12.05.3  After that automatic paste is saved: wait 1 s, then click
 *               "Next ›" in the hearthis.at Upload Helper's popup bar. No
 *               automatic paste on pages in Category:Fake or Category:Repeat.
 * 2026.12.05.2  A search from the hearthis.at Upload Helper (hash
 *               "#mdb-paste-player=<URL>") that lands on a mix page clicks Edit
 *               and then, 300 ms after it shows up, "Paste player URL" - if the
 *               clipboard holds that URL.
 * 2026.12.05.1  New script. Search results page: quick links box hidden, results
 *               use the full width.
 */
