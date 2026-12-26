=== VARZ Builder ===
Contributors: exstheme
Tags: page builder, visual editor, css framework, varz
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 8.2
Stable tag: 1.2.1
License: GPLv3 or later
License URI: https://www.gnu.org/licenses/gpl-3.0.html

Responsive pages without extra CSS: every style lives in the HTML as a VARZ variable, and one small framework file covers them all.

== Description ==

**Write almost any amount of responsive HTML without adding, generating or compiling a single line of CSS.**

VARZ Builder is a visual page builder for the [VARZ CSS framework](https://varz.dev/). Every style - for **every screen size and every state** - is a CSS variable right in the element's style attribute:

`style="--d:grid; --gtc:1fr 1fr; --gtc-m:1fr; --hov-bgc:#eee"`

**One small framework file (about 7 KB gzipped) understands all of them**, so a page with a thousand styled elements loads the same stylesheet as an empty one:

* ⚡ **No CSS generated** per page, per post or per element - nothing to compile, cache, purge or regenerate
* 🧩 **No post meta, no custom tables** - the markup itself is the single source of truth
* 📦 **Portable HTML** - it works anywhere the framework is loaded: another site, a block, a template

https://youtu.be/PQvOHHBOO_w

### ✨ Features

* 🎨 **Visual builder** - "Edit with VARZ" in the post list, the admin bar and the block editor. Drag and drop elements, a style editor for every CSS property with breakpoints (desktop, tablet, mobile) and states (hover, focus, ...), background images from the Media Library, overlays, shadows.
* ⭐ **Icon element** - 118 icons and your own, searchable, with looks (plain, circle, square, outline); size, color and background from the style editor.
* 🖱️ **Interactive elements** powered by varz.js - tabs, accordions, popups, side panels, slider, gallery with lightbox, click-to-play video.
* 🧱 **VARZ blocks for the block editor** - section (background overlay with filters and blend modes), container, grid, column, heading, text, buttons, image, tabs, accordion, slider, gallery. A round trip between the builder and the blocks.
* 📐 **Patterns** - ready sections, including a simple contact form.
* 🎛️ **Site-wide design tokens** - colors, typography, fonts, buttons and form fields in one place, shared with the VARZ theme.
* 🔗 **Menu item icons** (optional) - an icon for each menu item, shown in every menu: 118 built-in icons and your own (pasted SVG code, cleaned to plain shapes).
* 🌍 **Translation ready.**

### 🛠️ Works with any theme

* **VARZ theme** - the builder uses the theme's colors, tokens and its copy of the framework.
* **Other themes** - a "VARZ full width" page template (the theme's header and footer, the content at the full width; classic and block themes). VARZ colors stay light on the theme's light background (filter `varz_builder_color_scheme`: `''` follows the visitor's system, `'dark'`).
* **Framework assets manager** (themes without the framework) - one bundled build loads: 5 or 3 breakpoints, with or without the reset, plain (`--p`) or prefixed (`--vz-p`) names, on VARZ pages only or on every page. With the VARZ theme the names follow its choice in Customizer > WordPress styles & scripts.

### 🧹 Extras

* **VARZ > Settings > Clean up** (each off by default, front end only) - emoji, jQuery Migrate, generator tags, RSD, shortlink, REST API and oEmbed links, feed links, Dashicons for visitors, WordPress block styles.
* **VARZ > Variable names** - converts saved content between plain and prefixed names (preview first, a revision for every converted item).

### 📚 Links

* [Documentation](https://varz.dev/wordpress/varz-builder/docs/)
* [Online builder](https://varz.dev/builder/) - try it without WordPress
* [VARZ CSS framework](https://varz.dev/)
* [Video presentation](https://youtu.be/PQvOHHBOO_w)

== Installation ==

1. In your admin panel, go to **Plugins > Add New**, search for **VARZ Builder**, click **Install Now**, then **Activate**.
2. Go to **VARZ > Settings** to choose the post types and user roles that can use the builder.
3. Open any page and click **Edit with VARZ**.

To install from a file instead: **Plugins > Add New > Upload Plugin**, choose the plugin's .zip file, then **Install Now** and **Activate**.

== Frequently Asked Questions ==

= Does the plugin generate CSS for my pages? Is it fast? =

**No CSS is generated - ever.** Builder pages and VARZ blocks keep every style in the element's own style attribute (`style="--p:24px; --p-s:12px"`), and one small framework file reads them all: about 7 KB gzipped, the same file for every page, cached by the browser after the first visit. There are no per-page or per-block stylesheets, no CSS files written to the uploads folder, nothing to compile, purge or regenerate after an update, and no extra database queries for styles. The only other CSS is a short list of your design tokens (colors, fonts, buttons) as CSS variables - the same on every page. A page with ten elements and a page with a thousand load the same CSS.

= Who can use the builder? =

Administrators always; other roles (by default editors) can be allowed in **VARZ > Settings**, for the post types chosen there. For users without the `unfiltered_html` capability WordPress filters the saved markup as usual: VARZ styles are kept, scripts, forms and embeds are removed.

= What happens to my pages if I deactivate the plugin? =

The content stays plain HTML with inline styles, so it still renders with the VARZ theme, which includes the framework. With other themes the framework stylesheet comes from the plugin; without it the VARZ variables have no effect.

= How do I show menu item icons in my theme's own menus? =

Enable **Menu item icons** in **VARZ > Settings** and pick the icons in **Appearance > Menus**. They show in every menu printed with `wp_nav_menu()`. Themes that build menus themselves can use the `varz_menu_item_icon` filter. Own icons: paste their SVG code under **Custom icons** in **VARZ > Settings**; developers can also use the `varz_builder_icon_shapes` filter.

= Does the plugin collect any data? =

No, it does not track visitors. Web fonts chosen in the design tokens: with the VARZ theme they are self-hosted by the theme; with other themes the font stylesheet is loaded from the font service you picked (fonts.bunny.net or fonts.googleapis.com), so visitors' browsers connect to it.

== External services ==

The plugin connects to these services only when a user acts on the matching feature:

* **VARZ starter sites (cdn.varz.dev)** - the list of starter sites and their packages for **VARZ > Starter sites**. The list ([index.json](https://cdn.varz.dev/demos/index.json)) and its screenshots are requested when an administrator clicks **Show starter sites** on **VARZ > Starter sites** (remembered in that browser afterwards); a package (a zip file with pages, settings and images) is downloaded when the administrator imports that starter site. No personal data is sent - only the request itself (WordPress adds the site address to the User-Agent header of server requests). Packages can also be uploaded from a file, without the service. [Terms of use](https://varz.dev/terms/), [privacy policy](https://varz.dev/privacy/).
* **WordPress.org plugin directory (api.wordpress.org, downloads.wordpress.org)** - when an administrator imports a starter site that uses plugins and keeps **Install the plugins** on, those plugins are looked up and installed from WordPress.org, as on the **Plugins > Add New** screen. [Privacy policy](https://wordpress.org/about/privacy/).
* **YouTube (youtube-nocookie.com, i.ytimg.com) and Vimeo (player.vimeo.com)** - only on pages where a user adds a video element with a YouTube or Vimeo link. A **Video embed** loads the player when the page opens; a **Video (click to play)** loads it when a visitor clicks the video, and its cover image is loaded from i.ytimg.com when the YouTube thumbnail is chosen as the cover. Visitors' browsers then contact the video service (their IP address and browser details reach it). YouTube: [terms](https://www.youtube.com/t/terms), [privacy](https://policies.google.com/privacy). Vimeo: [terms](https://vimeo.com/terms), [privacy](https://vimeo.com/privacy).
* **OpenStreetMap (www.openstreetmap.org, nominatim.openstreetmap.org) and Google Maps (maps.google.com)** - only on pages where a user adds a **Map (click to load)** element. The map is loaded from the chosen service when a visitor clicks **Show map** (or when the map comes into view, if **Load at once** is chosen); before that no request is made. Visitors' browsers then contact the map service (their IP address and browser details reach it). In the editor, the **Find** button sends the typed address to OpenStreetMap's search (Nominatim) once, from the editor's browser, to look up its coordinates. OpenStreetMap: [terms](https://wiki.osmfoundation.org/wiki/Terms_of_Use), [privacy](https://osmfoundation.org/wiki/Privacy_Policy), [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/). Google Maps: [terms](https://maps.google.com/help/terms_maps/), [privacy](https://policies.google.com/privacy).
* **Bunny Fonts (fonts.bunny.net) or Google Fonts (fonts.googleapis.com, fonts.gstatic.com)** - only with a theme other than VARZ, and only when web fonts are chosen in the design tokens: the font stylesheet is loaded on the site's pages, so visitors' browsers request the fonts from the chosen service (their IP address and browser details reach it). With the VARZ theme the fonts are self-hosted and no request is made. Bunny Fonts: [terms](https://bunny.net/tos/), [privacy](https://bunny.net/privacy/). Google Fonts: [terms](https://developers.google.com/terms), [privacy](https://policies.google.com/privacy).

== Screenshots ==

1. The editor: drag elements onto the page - every one is styled with VARZ variables in its own style attribute.
2. Style any CSS property per breakpoint and state, with per-side spacing and design variables by name.
3. Visual editors for gradients, shadows, transforms and transitions.
4. Global design settings: colors, fonts, buttons and form fields for the whole site.
5. Every page responsive: switch breakpoints to adjust tablets and phones.
6. VARZ blocks in the block editor with their own style panel - and the full builder one click away.

== Changelog ==

= 1.2.1 =
* Fixed: with the VARZ theme and an SEO plugin (Rank Math), the Shop page loaded the plugin's copy of the VARZ framework instead of the theme's.
* Fixed: opening or closing a dropdown or panel inside a sticky or fixed element no longer scrolls the page.
* **New: "Add your own icon" link** under the icon list of buttons and Icon elements. It opens Customizer > Icons with the VARZ theme, or the Custom icons list in VARZ > Settings with other themes, in a new tab - your own icons then appear in the same list.

= 1.2.0 =
* **New: Library window** in the builder - open it with the **Library** button at the top of the Add panel, or **Add from library** on an empty page. Three tabs: **Sections**, **Pages** and **Patterns**, with categories and search. Every item is a live preview of its real markup in your site's own styles (theme, colors, fonts, dark scheme); click one for a large preview at Desktop, Tablet or Phone width, then **Insert** - or double-click to insert at once. Keyboard usable, Esc closes.
* **New: 24 ready-made sections** that belong to the plugin and work with any theme: heroes, page header, services, feature details, values, process steps, stats, story, team, pricing, testimonials, quote, client logos, scrolling words band, FAQ, calls to action, contact with form, contact details and map. They use your theme's colors (light and dark scheme), icons you can change in the Element tab, and placeholder logos and avatars instead of photos.
* **New: 5 page layouts** made from the sections - Home, About, Services, Contact and Landing page. Inserting a page on a page that already has content asks whether to add it at the end or replace the content (one undo step either way).
* Patterns (the plugin's and the ones a theme adds) moved from the Add panel to the Library's Patterns tab, with previews. The builder no longer loads them with the editor: the Library asks the server for its content the first time it opens, so the editor starts lighter. The block editor's patterns are unchanged.
* For developers: the `varz_builder_library_sections`, `varz_builder_library_pages` and `varz_builder_library_categories` filters add sections, pages and categories.
* Forms: while a message is being sent, the submit button shows a spinner and the status line says "Sending..." (also read out by screen readers) - before, nothing showed until the reply came. A form's own text: data-varz-form-sending.
* Fixed: the Container block (block editor) has the container's side padding - it read the design token as one value and got none at the sides, 20px at the bottom instead.
* Fixed: forms outside the page content (widgets, synced patterns, popups, theme parts) send too - the form script now loads wherever a form is printed, once per page.
* Fixed: the scrolling logo strip with reduced motion (animations turned off): a still row the visitor can scroll sideways when it is wider than the screen (centered when it fits) - before, it was cut off on phones.
* Fixed: the strip's "Pause animation" checkbox takes the section's text color (it was grey, hard to read on colored or dark backgrounds).

= 1.1.1 =
* **New: Audio, PDF (click to load) and Cookie / notice bar elements.** Audio uses the browser's own player and loads the file only on play. PDF shows a "Show PDF" button and loads nothing before the click; a download link stays under it. The notice bar sits at the bottom of the page until the visitor clicks OK, and the browser remembers that for the whole site (localStorage, no cookies). It is a notice, not a consent manager: it blocks no scripts.
* **New: Testimonial, Pricing plan, Pricing table (3 plans), Team member and Logo strip elements** in the Components group - cards in the theme colors (dark scheme included), no script. The **scrolling logo strip** moves with CSS only, pauses on hover and focus and with its **Pause animation** checkbox (keyboard users can stop it), and is a still row for visitors who prefer reduced motion; its small stylesheet is added only to pages that use it.
* **New: Table, Progress bar, Skill bars and Tooltip elements** in the Basic group. Tables scroll sideways on small screens; progress bars tell screen readers their value (`role="progressbar"`, kept for users without the unfiltered_html capability); the tooltip shows on hover and keyboard focus with CSS only and is linked to its button for screen readers.
* **New: Map (click to load) element** in the Media group. It shows a cover image (a map screenshot or a photo of the place) or a plain box with the address, a **Show map** button and an "Open in OpenStreetMap / Google Maps" link. Nothing loads from the map site (no request, script or cookie) until the visitor clicks; then the map appears in the same box, with a title for screen readers. OpenStreetMap or Google Maps, no API key and no map scripts. In the Element tab: the address (**Find** looks up its latitude and longitude), the zoom, the cover image and the shape. The small script that loads the map is added only to pages with a map, and several maps work on one page.
* **New: "Load at once" for maps, videos and PDFs.** One checkbox in the Element tab turns a map or a video into a plain embed that loads with the page (lazily, when it comes into view) and back to click to load - the settings, cover image and button stay. For videos it replaces the "Switch to..." button.
* **New: popups and side panels that open by themselves.** In the Element tab of a Popup or Side panel, **Open automatically**: after some seconds on the page, after scrolling a part of the page, or when the pointer leaves the window (exit intent, on desktop). Choose how often: until the visitor closes it (default), on every page view, once per visit or once every few days - remembered in the browser, no cookies. Its button still opens it, it closes as before (Esc, the close button, a click outside), and two never open at once. The small script is added only to pages that use it.
* **New: checkboxes, radio buttons and a newsletter form** in the Buttons & forms group: **Checkbox** (with its label), **Styled checkbox**, **Switch**, **Checkbox group** and **Radio group** (a fieldset with a legend, for screen readers; drawn boxes in the input colors, the accent color when checked, a focus ring) and **Newsletter form** - an email field and a button in one row that stack on phones. They work in VARZ forms: the checked values reach the email (a checkbox group as "Option 1, Option 3"), the styled boxes need no extra CSS or script (VARZ checked and focus states), a required checkbox or radio group is checked by the browser, and `data-varz-form-required` on a checkbox group asks for at least one box.
* **New: Table of contents, Breadcrumbs, Share links and Follow elements** in the Dynamic group, built on the server on every page view. The table of contents lists the page's headings (H2, H2 - H3 or H2 - H4; headings get an ID when they have none) and can highlight the section in view; breadcrumbs show the trail to pages, posts and archives with schema.org markup; share links (X, Facebook, LinkedIn, WhatsApp, Telegram, Reddit, email, copy link) are plain links - no scripts from other sites; Follow shows icon links to your profiles, the icon taken from each address. Settings in the Element tab.
* **New: Counter, Countdown and Before / after elements, and a Stats row pattern.** The **counter** counts up to its number when it comes into view; the number is in the page as written (1,200 / 4.5), so search engines, visitors without JavaScript and screen readers get the real one, and visitors who prefer reduced motion see it still. The **countdown** counts days, hours, minutes and seconds to a date and time in the site's time zone or a fixed UTC offset - the same moment for every visitor - and shows a text of your own when the time is up; screen readers read the time left when they reach it instead of hearing every second. **Before / after** shows two images split by a divider that visitors drag or move with the arrow keys (a real slider for screen readers), with labels. Settings in the Element tab; each small script is added only to pages that use it.
* **Fix: Page HTML export works for every element.** The exported page now carries the scripts and styles of the elements it uses (maps, videos, sliders, lightbox, popups, counters, countdowns, before / after, PDF, the scrolling logo strip), taken from the same list the site loads them by; elements that need WordPress (posts, forms, table of contents, breadcrumbs, share and follow links) are named in the export note.
* **Fix: code blocks wrap long lines** (VARZ CSS reset) instead of scrolling sideways - a scrolling box could not be reached with the keyboard.

= 1.1.0 =
* **New: edit text in the Element tab.** When the selected element holds only text (a heading, a paragraph, a link or a button, also with an icon), a **Content** field shows its text next to the other fields. Typing there updates the page at once; the icon and the spacing around the text stay.
* **New: dropdowns for attributes with a few fixed values.** `target` (`_self`, `_blank`, `_parent`, `_top`), `loading`, `decoding` and `fetchpriority` are now chosen from a list, like the tag. A value set by hand that is not in the list is kept.
* **New: Replace image on the canvas.** A selected image shows a Media Library button first in its toolbar, and a double-click on an image opens the library. The toolbar buttons are larger and keep their real size when the canvas is shown scaled down.
* **New: two starter sites in VARZ > Starter sites** - **Plotline**, a SaaS product site, and **Wavelength**, a one-day conference - each in a WordPress blocks and a VARZ Builder version, with their own header, footer and extras.
* **Lightbox: the picture and its caption change together.** While the next image loads, the old picture and caption hide and a loader shows; the counter moves at once. The neighbouring images are preloaded at the size the viewer shows.
* **Clean up: the WordPress block styles switch works with the VARZ theme too.** With the block styles off, the theme palette's color classes are still printed.
* **Fix: readable Media Library window in the builder** - no screen reader headings, normal sizes and a light window in dark mode.
* **Fix: starter sites with WooCommerce products** - imported products now show in "On sale" lists and price filters right away (the product lookup table is refreshed for each product).

= 1.0.3 =
* **New: a Video section for both video elements.** Select a **Video embed** or a **Video (click to play)** on the page and the Element tab opens with its settings first: paste the video link in the form you copied it - a YouTube watch link, youtu.be, Shorts or a live link, with a start time (`?t=1m30s`), or a Vimeo link - and the builder writes the player address itself (YouTube's privacy-enhanced youtube-nocookie.com player for embeds). Also there: the video title for screen readers, the cover image of click-to-play videos (the YouTube thumbnail in one click, the Media Library or any address), the shape (16:9, 4:3, 1:1 or 9:16 - a Shorts link picks 9:16 itself) and a button that turns one kind into the other, keeping the link, title and shape.
* **Fix: embedded videos and maps can be selected on the page.** A click on a video or map in the builder canvas went to the embedded page (YouTube started playing), so the element could not be selected, moved or deleted there. A click now selects it; on the site the embeds work as before.
* **Fix: code samples stay code.** Opening a page in the builder turned escaped text into markup - a code sample showing `&lt;h3&gt;` became a real heading, and saving the page stored it so. The page now reaches the builder unchanged. Pages saved with an earlier version keep the decoded markup: correct such samples once.
* **Fix: readable fields in the Customizer and on the Widgets screen.** With a classic theme other than VARZ, the framework's reset reached WordPress's own fields on these two screens (they draw their block editor in the admin page itself), and on systems in dark mode text areas became dark on dark. The framework is no longer loaded on these two screens.
* Tested up to WordPress 7.2.

= 1.0.2 =
* Online builder: the word "null" no longer shows in the Element tab.

= 1.0.1 =
* Classic editor: an "Edit with VARZ" button in the title line, next to "Add New".

= 1.0.0 =
* Initial release.

== Source code ==

The plugin's own scripts and styles are unminified (`assets/js`, `assets/css`). The bundled VARZ framework comes minified (`assets/vendor`): the readable VARZ.js sources are in `assets/vendor/src`, and the readable (unminified) CSS builds and scripts of the framework are at [github.com/exstheme/varz](https://github.com/exstheme/varz).

== Third-party resources ==

* **VARZ CSS framework and varz.js** - [varz.dev](https://varz.dev/) - MIT License, [github.com/exstheme/varz](https://github.com/exstheme/varz) (compatible with GPLv3).
* **Interface icons: Material Symbols by Google** - [fonts.google.com/icons](https://fonts.google.com/icons) - [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) (compatible with GPLv3). Path data is embedded in `assets/js/icons.js`.
* **Menu item icons: Lucide** - [lucide.dev](https://lucide.dev) - [ISC License](https://github.com/lucide-icons/lucide/blob/main/LICENSE) (compatible with GPLv3). Path data is embedded in `includes/icons.php`.
* **Fonts** selected by users are loaded from [Bunny Fonts](https://fonts.bunny.net/) - each font under its own license.
