=== VARZ Builder ===
Contributors: exstheme
Tags: page builder, visual editor, css framework, varz
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 8.2
Stable tag: 1.1.0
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
* **Bunny Fonts (fonts.bunny.net) or Google Fonts (fonts.googleapis.com, fonts.gstatic.com)** - only with a theme other than VARZ, and only when web fonts are chosen in the design tokens: the font stylesheet is loaded on the site's pages, so visitors' browsers request the fonts from the chosen service (their IP address and browser details reach it). With the VARZ theme the fonts are self-hosted and no request is made. Bunny Fonts: [terms](https://bunny.net/tos/), [privacy](https://bunny.net/privacy/). Google Fonts: [terms](https://developers.google.com/terms), [privacy](https://policies.google.com/privacy).

== Screenshots ==

1. The editor: drag elements onto the page - every one is styled with VARZ variables in its own style attribute.
2. Style any CSS property per breakpoint and state, with per-side spacing and design variables by name.
3. Visual editors for gradients, shadows, transforms and transitions.
4. Global design settings: colors, fonts, buttons and form fields for the whole site.
5. Every page responsive: switch breakpoints to adjust tablets and phones.
6. VARZ blocks in the block editor with their own style panel - and the full builder one click away.

== Changelog ==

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
