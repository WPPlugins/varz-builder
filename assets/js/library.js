/**
 * Elements library: plain HTML snippets styled with VARZ inline variables.
 * Filterable from other scripts: VZB.library.items.push({ id, title, group, icon, html }), icon = VZB.icons key.
 */
window.VZB = window.VZB || {};

VZB.library = ( function () {
	// translations: wp-i18n, text domain varz-builder - sample content is inserted in the site language
	var __ = wp.i18n.__;
	var sprintf = wp.i18n.sprintf;
	// sample image: bundled with the plugin (next to this script: assets/js -> assets/img)
	var IMG = ( document.currentScript ? document.currentScript.src : '' ).replace( /js\/library\.js.*$/, 'img/placeholder.svg' );
	/** translated text for HTML: < > " escaped (entities like &times; stay) */
	function t( text ) {
		return String( text ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );
	}

	/**
	 * Token based styles: --{key}:var(--vz-{component}-{key}, fallback);
	 * every relevant prop references a token, so components follow global theming (Global -> Design tokens)
	 * and the fallback keeps the markup working without varz-tokens.css.
	 * variant: color keys come from --vz-{component}-{variant}-{key}
	 */
	function tok( component, keys, variant, variantKeys ) {
		return keys.map( function ( key ) {
			var source = variant && variantKeys.indexOf( key ) > -1 ? component + '-' + variant : component;
			return '--' + key + ':' + VZB.tokens.withFallback( 'var(--vz-' + source + '-' + key + ')' ) + ';';
		} ).join( '' );
	}

	var BTN_KEYS = [ 'd', 'ai', 'jc', 'g', 'p', 'fs', 'fw', 'lh', 'td', 'br', 'bw', 'bs', 'bc', 'bgc', 'c', 'bsh', 'tr', 'hov-bc', 'hov-bgc', 'hov-c' ];
	var BTN_COLOR_KEYS = [ 'bc', 'bgc', 'c', 'hov-bc', 'hov-bgc', 'hov-c' ];
	var INPUT_KEYS = [ 'w', 'mih', 'p', 'fs', 'br', 'bw', 'bs', 'bc', 'bgc', 'c', 'tr', 'foc-bc', 'foc-ol', 'foc-bs' ];
	var CARD_KEYS = [ 'd', 'fld', 'g', 'p', 'br', 'bw', 'bs', 'bc', 'bgc', 'bsh', 'tr', 'hov-bs' ];

	var btn = tok( 'btn', BTN_KEYS );
	var input = tok( 'input', INPUT_KEYS );
	var label = tok( 'label', [ 'd', 'fs', 'fw', 'mbe' ] );
	var container = tok( 'container', [ 'maw', 'p' ] ) + '--m:0 auto;';
	var field = function ( title, control ) {
		return '<div style="--mbe:16px;"><label style="' + label + '">' + title + '</label>' + control + '</div>';
	};


	/* ---------- interactive: VARZ activator (varz.js) - data-vz-* attributes toggle the .vz class ---------- */

	// ids are made unique by the editor on insert (uniqueIds), references follow
	// tabs and accordion: the same markup as the VARZ blocks - they convert to blocks and back
	function tabs( pill ) {
		var tab = pill
			? '--p:8px 18px;--br:999px;--bw:0;--bgc:var(--vz-c-bg);--c:var(--vz-c-font);--fw:600;--cur:pointer;--tr:background-color .2s,color .2s;--hov-c:var(--vz-c-dark);--vz-bgc:var(--vz-c-accent);--vz-c:var(--vz-c-white);'
			: '--p:10px 16px;--mbe:-1px;--bgc:transparent;--bw:0 0 2px;--bs:solid;--bc:transparent;--c:var(--vz-c-muted);--fw:600;--cur:pointer;--tr:color .2s,border-color .2s;--hov-c:var(--vz-c-dark);--vz-c:var(--vz-c-dark);--vz-bc:var(--vz-c-accent);';
		var list = pill ? '--d:flex;--flw:wrap;--g:8px;--mbe:16px;' : '--d:flex;--flw:wrap;--g:4px;--mbe:16px;--bw:0 0 1px;--bs:solid;--bc:var(--vz-c-border);';
		var buttons = '';
		var panels = '';
		[ 1, 2, 3 ].forEach( function ( n ) {
			var active = n === 1;
			buttons += '<button type="button" role="tab" id="tab-' + n + '-label"' + ( active ? ' class="vz" aria-selected="true"' : ' aria-selected="false"' ) +
				' aria-controls="tab-' + n + '" data-varz data-vz-activate="self,selector" data-vz-deactivate="siblings,selectorSiblings" data-vz-selector="#tab-' + n + '" style="' + tab + '">' + t( sprintf( /* translators: %d: tab number */ __( 'Tab %d', 'varz-builder' ), n ) ) + '</button>';
			panels += '<div id="tab-' + n + '" role="tabpanel" aria-labelledby="tab-' + n + '-label"' + ( active ? ' class="vz"' : '' ) + ' style="--d:none;--vz-d:block;">' +
				'<p style="--m:0;">' + t( sprintf( /* translators: %d: tab number */ __( 'Content of tab %d.', 'varz-builder' ), n ) ) + '</p></div>';
		} );
		return '<div><div role="tablist" style="' + list + '">' + buttons + '</div><div>' + panels + '</div></div>';
	}

	// one open at a time (single) or several (multi); the first item is open by default (class="vz")
	function accordion( single ) {
		var trigger = single
			? 'data-varz data-vz-activate="parent" data-vz-deactivate="parentSiblings" data-vz-self-deactivation="true"'
			: 'data-varz data-vz-toggle="parent"';
		var items = '';
		[ 1, 2, 3 ].forEach( function ( n ) {
			items += '<div' + ( n === 1 ? ' class="vz"' : '' ) + ' style="--bw:1px;--bs:solid;--bc:var(--vz-c-border);--br:8px;--of:hidden;">' +
				'<button type="button" aria-expanded="' + ( n === 1 ? 'true' : 'false' ) + '" ' + trigger + ' style="--d:flex;--jc:space-between;--ai:center;--g:16px;--w:100%;--p:14px 16px;--bgc:transparent;--bw:0;--c:inherit;--fw:600;--ta:left;--cur:pointer;">' +
				'<span>' + t( sprintf( /* translators: %d: item number */ __( 'Question %d', 'varz-builder' ), n ) ) + '</span><span aria-hidden="true" style="--fs:20px;--lh:1;--tr:transform .2s;--a-vz-tf:rotate(45deg);">+</span></button>' +
				'<div style="--d:none;--p-vz-d:block;--p:0 16px 16px;"><p style="--m:0;">' + t( sprintf( /* translators: %d: item number */ __( 'Answer %d.', 'varz-builder' ), n ) ) + '</p></div></div>';
		} );
		return '<div' + ( single ? '' : ' data-varz-accordion="multiple"' ) + ' style="--d:flex;--fld:column;--g:8px;">' + items + '</div>';
	}

	var closeBtn = function ( target, extra ) {
		return '<button type="button" aria-label="' + t( __( 'Close', 'varz-builder' ) ) + '" data-varz data-vz-deactivate="selector" data-vz-selector="#' + target + '" style="--d:inline-flex;--ai:center;--jc:center;--w:36px;--h:36px;--p:0;--bw:0;--br:50%;--bgc:transparent;--c:inherit;--fs:22px;--lh:1;--cur:pointer;--hov-bgc:var(--vz-c-bg);' + ( extra || '' ) + '">&times;</button>';
	};
	var opener = function ( target, text ) {
		return '<button type="button" aria-controls="' + target + '" data-varz data-vz-activate="selector" data-vz-selector="#' + target + '" data-vz-deactivate-on="esc" style="' + btn + '">' + text + '</button>';
	};
	// full screen layer: the backdrop is a close button behind the box
	var backdrop = function ( target ) {
		return '<button type="button" tabindex="-1" aria-hidden="true" data-varz data-vz-deactivate="selector" data-vz-selector="#' + target + '" style="--pos:absolute;--t:0;--r:0;--b:0;--l:0;--w:100%;--p:0;--bw:0;--bgc:rgba(0,0,0,.55);--cur:default;"></button>';
	};

	var modal = '<div class="varz-modal">' + opener( 'modal-1', t( __( 'Open popup', 'varz-builder' ) ) ) +
		'<div id="modal-1" data-vz-focus data-vz-trap data-vz-lock role="dialog" aria-modal="true" aria-label="' + t( __( 'Popup', 'varz-builder' ) ) + '" style="--d:none;--vz-d:flex;--pos:fixed;--t:0;--r:0;--b:0;--l:0;--z:1000;--ai:center;--jc:center;--p:16px;">' +
		backdrop( 'modal-1' ) +
		'<div style="--pos:relative;--w:100%;--maw:520px;--mah:calc(100vh - 32px);--oy:auto;--p:24px;--br:12px;--bgc:var(--vz-c-light);--c:var(--vz-c-font);--bsh:0 20px 60px rgba(0,0,0,.3);">' +
		'<div style="--d:flex;--jc:space-between;--ai:center;--g:16px;--mbe:12px;"><h3 style="--m:0;">' + t( __( 'Popup title', 'varz-builder' ) ) + '</h3>' + closeBtn( 'modal-1' ) + '</div>' +
		'<p style="--m:0;">' + t( __( 'Popup content. Closes with the &times; button, a click outside or Esc.', 'varz-builder' ) ) + '</p></div></div></div>';

	var offcanvas = '<div class="varz-offcanvas">' + opener( 'offcanvas-1', t( __( 'Open panel', 'varz-builder' ) ) ) +
		'<div id="offcanvas-1" data-vz-focus data-vz-trap data-vz-lock role="dialog" aria-modal="true" aria-label="' + t( __( 'Side panel', 'varz-builder' ) ) + '" style="--pos:fixed;--t:0;--r:0;--b:0;--l:0;--z:1000;--v:hidden;--vz-v:visible;--o:0;--vz-o:1;--tr:opacity .25s,visibility .25s;">' +
		backdrop( 'offcanvas-1' ) +
		'<div style="--pos:absolute;--t:0;--r:0;--b:0;--w:360px;--maw:90vw;--oy:auto;--p:24px;--bgc:var(--vz-c-light);--c:var(--vz-c-font);--tf:translateX(100%);--p-vz-tf:translateX(0);--tr:transform .25s;">' +
		'<div style="--d:flex;--jc:space-between;--ai:center;--g:16px;--mbe:16px;"><h3 style="--m:0;">' + t( __( 'Panel', 'varz-builder' ) ) + '</h3>' + closeBtn( 'offcanvas-1' ) + '</div>' +
		'<p style="--m:0;">' + t( __( 'Side panel content.', 'varz-builder' ) ) + '</p></div></div></div>';

	var dropdown = '<div class="varz-dropdown" style="--pos:relative;--d:inline-block;">' +
		'<button type="button" aria-haspopup="true" aria-expanded="false" data-varz data-vz-toggle="parent" data-vz-deactivate-on="click,esc" style="' + btn + '">' + t( __( 'Menu', 'varz-builder' ) ) + ' <span aria-hidden="true" style="--d:inline-block;--tr:transform .2s;--a-vz-tf:rotate(180deg);">&#9662;</span></button>' +
		'<div style="--d:none;--p-vz-d:block;--pos:absolute;--t:calc(100% + 6px);--l:0;--z:20;--miw:200px;--p:6px;--br:8px;--bw:1px;--bs:solid;--bc:var(--vz-c-border);--bgc:var(--vz-c-light);--bsh:0 10px 30px rgba(0,0,0,.15);">' +
		[ __( 'First item', 'varz-builder' ), __( 'Second item', 'varz-builder' ), __( 'Third item', 'varz-builder' ) ].map( function ( item ) {
			return '<a href="#" style="--d:block;--p:8px 12px;--br:6px;--c:var(--vz-c-font);--td:none;--hov-bgc:var(--vz-c-bg);">' + t( item ) + '</a>';
		} ).join( '' ) + '</div></div>';

	var readMore = '<div class="varz-read-more">' +
		'<div style="--mah:4.8em;--of:hidden;--p-vz-mah:none;">' +
		'<p style="--m:0 0 1em;">' + t( __( 'First paragraph of a longer text. Only the first three lines are visible until the reader opens the rest, so a long description, biography or FAQ answer does not push the rest of the page down.', 'varz-builder' ) ) + '</p>' +
		'<p style="--m:0 0 1em;">' + t( __( 'Second paragraph, hidden at first. Edit the text right on the page - while this element is selected in the builder, the full text is shown.', 'varz-builder' ) ) + '</p>' +
		'<p style="--m:0;">' + t( __( 'Last paragraph, shown after a click on "Read more".', 'varz-builder' ) ) + '</p></div>' +
		'<button type="button" aria-expanded="false" data-varz data-vz-toggle="parent" style="--mbs:8px;--p:0;--bw:0;--bgc:transparent;--c:var(--vz-link,var(--vz-c-accent2));--fw:600;--cur:pointer;--hov-td:underline;">' +
		'<span style="--a-vz-d:none;">' + t( __( 'Read more', 'varz-builder' ) ) + '</span><span style="--d:none;--a-vz-d:inline;">' + t( __( 'Show less', 'varz-builder' ) ) + '</span></button></div>';

	/* ---------- slider and gallery: shared markup (components.js) - same as the VARZ blocks ---------- */

	var C = VZB.components;
	var slider = C.slider.html( {
		label: t( __( 'Featured', 'varz-builder' ) ),
		autoplay: 5000,
		loop: true,
		arrows: true,
		dots: true,
		dotLook: 'pill',
		slides: [ 1, 2, 3 ].map( function ( n ) {
			return '<div style="' + C.slider.slide + ( n === 2 ? ';--bgc:var(--vz-c-accent2);--c:var(--vz-c-white)' : '' ) + '">' +
				'<h3>' + t( sprintf( /* translators: %d: slide number */ __( 'Slide %d', 'varz-builder' ), n ) ) + '</h3>' +
				'<p>' + t( __( 'Swipe, drag or use the arrows. Each slide can hold any elements and its own background.', 'varz-builder' ) ) + '</p></div>';
		} ),
	} );
	var gallery = C.gallery.html( {
		// a gallery in the viewer: links with the same group
		group: 'gallery-' + Math.random().toString( 36 ).slice( 2, 7 ),
		images: [ 1, 2, 3, 4, 5, 6, 7, 8 ].map( function () {
			return { full: IMG, url: IMG, alt: '' };
		} ),
	} );

	var items = [
		// layout
		{ id: 'section', group: __( 'Layout', 'varz-builder' ), title: __( 'Section', 'varz-builder' ), icon: 'view-day',
			html: '<section style="' + tok( 'section', [ 'p' ] ) + '"><div style="' + container + '"></div></section>' },
		{ id: 'container', group: __( 'Layout', 'varz-builder' ), title: __( 'Container', 'varz-builder' ), icon: 'crop-free',
			html: '<div style="' + container + '"></div>' },
		{ id: 'box', group: __( 'Layout', 'varz-builder' ), title: __( 'Div', 'varz-builder' ), icon: 'check-box-outline-blank',
			html: '<div style="--p:20px;"></div>' },
		{ id: 'row', group: __( 'Layout', 'varz-builder' ), title: __( 'Flex row', 'varz-builder' ), icon: 'view-column',
			html: '<div style="--d:flex;--flw:wrap;--g:20px;--ai:center;"><div style="--fl:1;--miw:200px;"></div><div style="--fl:1;--miw:200px;"></div></div>' },
		{ id: 'col', group: __( 'Layout', 'varz-builder' ), title: __( 'Flex column', 'varz-builder' ), icon: 'view-agenda',
			html: '<div style="--d:flex;--fld:column;--g:16px;"></div>' },
		{ id: 'grid2', group: __( 'Layout', 'varz-builder' ), title: __( 'Grid 2', 'varz-builder' ), icon: 'view-column-2',
			html: '<div style="--d:grid;--gtc:1fr 1fr;--gtc-m:1fr;--g:24px;"><div></div><div></div></div>' },
		{ id: 'grid3', group: __( 'Layout', 'varz-builder' ), title: __( 'Grid 3', 'varz-builder' ), icon: 'view-week',
			html: '<div style="--d:grid;--gtc:1fr 1fr 1fr;--gtc-l:1fr 1fr;--gtc-m:1fr;--g:24px;"><div></div><div></div><div></div></div>' },
		{ id: 'grid4', group: __( 'Layout', 'varz-builder' ), title: __( 'Grid 4', 'varz-builder' ), icon: 'grid-view',
			html: '<div style="--d:grid;--gtc:repeat(4,1fr);--gtc-l:1fr 1fr;--gtc-s:1fr;--g:24px;"><div></div><div></div><div></div><div></div></div>' },

		// basic
		{ id: 'heading', group: __( 'Basic', 'varz-builder' ), title: __( 'Heading', 'varz-builder' ), icon: 'title',
			html: '<h2>' + t( __( 'Heading text', 'varz-builder' ) ) + '</h2>' },
		{ id: 'text', group: __( 'Basic', 'varz-builder' ), title: __( 'Paragraph', 'varz-builder' ), icon: 'subject',
			html: '<p>' + t( __( 'Write your text here. Double click to edit it right on the page.', 'varz-builder' ) ) + '</p>' },
		{ id: 'link', group: __( 'Basic', 'varz-builder' ), title: __( 'Link', 'varz-builder' ), icon: 'link',
			html: '<a href="#">' + t( __( 'Link text', 'varz-builder' ) ) + '</a>' },
		{ id: 'image', group: __( 'Basic', 'varz-builder' ), title: __( 'Image', 'varz-builder' ), icon: 'image',
			html: '<img src="' + IMG + '" alt="" style="--d:block;--maw:100%;--h:auto;" loading="lazy">' },
		{ id: 'list', group: __( 'Basic', 'varz-builder' ), title: __( 'List', 'varz-builder' ), icon: 'format-list-bulleted',
			html: '<ul><li>' + t( __( 'First item', 'varz-builder' ) ) + '</li><li>' + t( __( 'Second item', 'varz-builder' ) ) + '</li><li>' + t( __( 'Third item', 'varz-builder' ) ) + '</li></ul>' },
		{ id: 'quote', group: __( 'Basic', 'varz-builder' ), title: __( 'Quote', 'varz-builder' ), icon: 'format-quote',
			html: '<blockquote style="--m:0 0 1em;--p:8px 0 8px 20px;--bw:0 0 0 4px;--bs:solid;--bc:var(--vz-c-accent);"><p style="--m:0;">' + t( __( 'Quote text', 'varz-builder' ) ) + '</p></blockquote>' },
		{ id: 'divider', group: __( 'Basic', 'varz-builder' ), title: __( 'Divider', 'varz-builder' ), icon: 'horizontal-rule',
			html: '<hr style="--bw:1px 0 0;--bs:solid;--bc:var(--vz-c-border);--m:24px 0;">' },
		{ id: 'spacer', group: __( 'Basic', 'varz-builder' ), title: __( 'Spacer', 'varz-builder' ), icon: 'space-bar',
			html: '<div style="--h:40px;" aria-hidden="true"></div>' },
		{ id: 'icon', group: __( 'Basic', 'varz-builder' ), title: __( 'Icon', 'varz-builder' ), icon: 'auto-awesome',
			// pick another one in the Element panel; size = font size, color = text color
			html: '<span data-vz-icon="star" aria-hidden="true" style="--d:inline-flex;--ai:center;--jc:center;--fs:32px;--lh:1;--c:var(--vz-c-accent);"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/></svg></span>' },
		{ id: 'span', group: __( 'Basic', 'varz-builder' ), title: __( 'Inline text', 'varz-builder' ), icon: 'text-fields',
			html: '<span>' + t( __( 'Inline text', 'varz-builder' ) ) + '</span>' },

		// media
		{ id: 'video', group: __( 'Media', 'varz-builder' ), title: __( 'Video embed', 'varz-builder' ), icon: 'smart-display',
			html: '<div style="--pos:relative;--ar:16/9;"><iframe src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?enablejsapi=1" title="' + t( __( 'Video', 'varz-builder' ) ) + '" style="--pos:absolute;--t:0;--l:0;--w:100%;--h:100%;--bw:0;" allowfullscreen loading="lazy"></iframe></div>' },
		{ id: 'video-facade', group: __( 'Media', 'varz-builder' ), title: __( 'Video (click to play)', 'varz-builder' ), icon: 'play-circle',
			html: C.video.html( { url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', poster: IMG, title: t( __( 'Video title', 'varz-builder' ) ) } ) },
		{ id: 'gallery', group: __( 'Media', 'varz-builder' ), title: __( 'Gallery', 'varz-builder' ), icon: 'grid-view', html: gallery },
		{ id: 'figure', group: __( 'Media', 'varz-builder' ), title: __( 'Figure', 'varz-builder' ), icon: 'art-track',
			html: '<figure style="--m:0;"><img src="' + IMG + '" alt="" style="--d:block;--maw:100%;--h:auto;" loading="lazy"><figcaption style="--fs:14px;--c:var(--vz-c-muted);--mbs:8px;">' + t( __( 'Caption', 'varz-builder' ) ) + '</figcaption></figure>' },

		// components
		{ id: 'card', group: __( 'Components', 'varz-builder' ), title: __( 'Card', 'varz-builder' ), icon: 'article',
			html: '<article style="' + tok( 'card', CARD_KEYS ) + '"><h3 style="--m:0;">' + t( __( 'Card title', 'varz-builder' ) ) + '</h3><p style="--m:0;">' + t( __( 'Short card description text.', 'varz-builder' ) ) + '</p><a href="#" style="--as:start;">' + t( __( 'Read more', 'varz-builder' ) ) + '</a></article>' },
		{ id: 'hero', group: __( 'Components', 'varz-builder' ), title: __( 'Hero', 'varz-builder' ), icon: 'wallpaper',
			html: '<section style="--p:100px 20px;--p-m:60px 16px;--ta:center;--bgc:var(--vz-c-light);"><div style="--maw:800px;--m:0 auto;"><h1 style="--fs:48px;--fs-m:32px;--mbe:.4em;">' + t( __( 'Big hero title', 'varz-builder' ) ) + '</h1><p style="--fs:20px;--c:var(--vz-c-muted);">' + t( __( 'Supporting text that explains the value.', 'varz-builder' ) ) + '</p><a href="#" style="' + btn + '">' + t( __( 'Get started', 'varz-builder' ) ) + '</a></div></section>' },
		{ id: 'features', group: __( 'Components', 'varz-builder' ), title: __( 'Features', 'varz-builder' ), icon: 'auto-awesome',
			html: '<div style="--d:grid;--gtc:1fr 1fr 1fr;--gtc-m:1fr;--g:32px;"><div><h3>' + t( __( 'Fast', 'varz-builder' ) ) + '</h3><p>' + t( __( 'One micro CSS file.', 'varz-builder' ) ) + '</p></div><div><h3>' + t( __( 'Simple', 'varz-builder' ) ) + '</h3><p>' + t( __( 'Styles in the style attribute.', 'varz-builder' ) ) + '</p></div><div><h3>' + t( __( 'Responsive', 'varz-builder' ) ) + '</h3><p>' + t( __( 'Breakpoint suffixes: -g -x -l -m -s.', 'varz-builder' ) ) + '</p></div></div>' },
		{ id: 'cta', group: __( 'Components', 'varz-builder' ), title: __( 'Call to action', 'varz-builder' ), icon: 'campaign',
			html: '<div style="--d:flex;--flw:wrap;--jc:space-between;--ai:center;--g:20px;--p:32px;--br:8px;--bgc:var(--vz-c-dark);--c:var(--vz-c-light);"><h3 style="--m:0;">' + t( __( 'Ready to start?', 'varz-builder' ) ) + '</h3><a href="#" style="' + btn + '">' + t( __( 'Contact us', 'varz-builder' ) ) + '</a></div>' },

		// theme components: 100% design tokens
		{ id: 'btn-primary', group: __( 'Buttons & forms', 'varz-builder' ), title: __( 'Button', 'varz-builder' ), icon: 'smart-button',
			html: '<a href="#" style="' + btn + '">' + t( __( 'Button', 'varz-builder' ) ) + '</a>' },
		{ id: 'btn-outline', group: __( 'Buttons & forms', 'varz-builder' ), title: __( 'Outline button', 'varz-builder' ), icon: 'smart-button',
			html: '<a href="#" style="' + tok( 'btn', BTN_KEYS, 'outline', BTN_COLOR_KEYS ) + '">' + t( __( 'Button', 'varz-builder' ) ) + '</a>' },
		{ id: 'btn-secondary', group: __( 'Buttons & forms', 'varz-builder' ), title: __( 'Secondary button', 'varz-builder' ), icon: 'smart-button',
			html: '<a href="#" style="' + tok( 'btn', BTN_KEYS, 'secondary', BTN_COLOR_KEYS ) + '">' + t( __( 'Button', 'varz-builder' ) ) + '</a>' },
		{ id: 'input', group: __( 'Buttons & forms', 'varz-builder' ), title: __( 'Input', 'varz-builder' ), icon: 'text-fields',
			html: field( t( __( 'Label', 'varz-builder' ) ), '<input type="text" name="field" placeholder="' + t( __( 'Placeholder', 'varz-builder' ) ) + '" style="' + input + '">' ) },
		{ id: 'textarea', group: __( 'Buttons & forms', 'varz-builder' ), title: __( 'Textarea', 'varz-builder' ), icon: 'subject',
			html: field( t( __( 'Message', 'varz-builder' ) ), '<textarea name="message" rows="4" style="' + input + '"></textarea>' ) },
		{ id: 'select', group: __( 'Buttons & forms', 'varz-builder' ), title: __( 'Select', 'varz-builder' ), icon: 'unfold-more',
			html: field( t( __( 'Choose', 'varz-builder' ) ), '<select name="choice" style="' + input + '"><option>' + t( __( 'Option 1', 'varz-builder' ) ) + '</option><option>' + t( __( 'Option 2', 'varz-builder' ) ) + '</option></select>' ) },

		// interactive: work on the page and in Preview mode (P); hidden parts are shown while selected
		{ id: 'tabs', group: __( 'Interactive', 'varz-builder' ), title: __( 'Tabs', 'varz-builder' ), icon: 'tabs', html: tabs( false ) },
		{ id: 'tabs-pill', group: __( 'Interactive', 'varz-builder' ), title: __( 'Tabs - pills', 'varz-builder' ), icon: 'tabs', html: tabs( true ) },
		{ id: 'accordion', group: __( 'Interactive', 'varz-builder' ), title: __( 'Accordion', 'varz-builder' ), icon: 'unfold-more', html: accordion( true ) },
		{ id: 'accordion-multi', group: __( 'Interactive', 'varz-builder' ), title: __( 'Accordion - multi', 'varz-builder' ), icon: 'unfold-more', html: accordion( false ) },
		{ id: 'modal', group: __( 'Interactive', 'varz-builder' ), title: __( 'Popup', 'varz-builder' ), icon: 'popup', html: modal },
		{ id: 'offcanvas', group: __( 'Interactive', 'varz-builder' ), title: __( 'Side panel', 'varz-builder' ), icon: 'side-panel', html: offcanvas },
		{ id: 'dropdown', group: __( 'Interactive', 'varz-builder' ), title: __( 'Dropdown', 'varz-builder' ), icon: 'dropdown', html: dropdown },
		{ id: 'slider', group: __( 'Interactive', 'varz-builder' ), title: __( 'Slider', 'varz-builder' ), icon: 'view-column', html: slider },
		{ id: 'read-more', group: __( 'Interactive', 'varz-builder' ), title: __( 'Read more', 'varz-builder' ), icon: 'read-more', html: readMore },

		// dynamic: filled on the server on every page view (the editor shows a preview, settings in the Element panel)
		{ id: 'posts', group: __( 'Dynamic', 'varz-builder' ), title: __( 'Posts', 'varz-builder' ), icon: 'grid-view',
			html: '<div data-varz-posts="{&quot;readMore&quot;:&quot;' + t( __( 'Read more', 'varz-builder' ) ) + '&quot;}"></div>' },

		// advanced
		{ id: 'html', group: __( 'Advanced', 'varz-builder' ), title: __( 'Custom HTML', 'varz-builder' ), icon: 'code', html: null },
		// pasted Markdown, turned into page elements once (markdown.js)
		{ id: 'markdown', group: __( 'Advanced', 'varz-builder' ), title: __( 'Markdown', 'varz-builder' ), icon: 'subject', html: null, markdown: true },
	];

	return { items: items };
}() );
