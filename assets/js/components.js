/**
 * VARZ components markup (slider, gallery, video, map, audio, PDF) - one source for the builder library, the VARZ blocks and
 * the markup <-> blocks converter, so the same markup comes out of every editor.
 * Behaviour: varz-slider.js / varz-lightbox.js / varz-video.js (assets/vendor), map.js, pdf.js (assets/js) - loaded only
 * on pages that use them.
 */
window.VZB = window.VZB || {};

VZB.components = ( function () {
	function icon( path, style ) {
		return '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" style="' + style + '"><path d="' + path + '"/></svg>';
	}

	var PREV = 'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z';
	var NEXT = 'M8.6 7.4 10 6l6 6-6 6-1.4-1.4 4.6-4.6z';
	var PLAY = 'M8 5v14l11-7z';

	function esc( text ) {
		return String( text ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( /"/g, '&quot;' );
	}
	var PAUSE = 'M6 5h4v14H6zm8 0h4v14h-4z';

	var slider = {
		// track + arrows: arrows are centred on the slides, not on the dots row
		wrap: '--pos:relative',
		track: '--d:flex;--ox:auto;--sst:x mandatory;--sbw:none;--osb:contain;--cur:grab;--br:12px;--foc-ol:3px solid var(--vz-c-accent);--foc-olo:3px',
		slide: '--flb:100%;--fls:0;--ssa:start;--d:flex;--fld:column;--jc:center;--g:12px;--p:48px 64px;--p-m:32px 24px;--mih:320px;--bgc:var(--vz-c-bg)',
		arrow: '--pos:absolute;--t:50%;--tf:translateY(-50%);--d:inline-flex;--ai:center;--jc:center;--w:44px;--h:44px;--p:0;--bw:0;--br:50%;--bgc:rgba(0,0,0,.45);--c:#fff;--cur:pointer;--hov-bgc:rgba(0,0,0,.7)',
		bar: '--d:flex;--jc:center;--ai:center;--g:8px;--mbs:12px',
		play: '--d:inline-flex;--ai:center;--jc:center;--w:32px;--h:32px;--p:0;--bw:1px;--bs:solid;--bc:var(--vz-c-border);--br:50%;--bgc:transparent;--c:var(--vz-c-dark);--cur:pointer',
		dots: '--d:flex;--g:2px',
		dot: '--d:inline-flex;--ai:center;--jc:center;--w:24px;--h:24px;--p:0;--bw:0;--bgc:transparent;--cur:pointer',
		dotMark: '--d:block;--w:10px;--h:10px;--br:50%;--bgc:var(--vz-c-border);--p-vz-bgc:var(--vz-c-accent);--tr:background-color .2s,transform .2s;--p-vz-tf:scale(1.3)',

		// looks (the same as varz-slider.js for data-vz-dots / data-vz-arrows); no look = the markup above
		dotLooks: {
			round: '',
			pill: '--d:block;--w:8px;--h:8px;--br:999px;--bgc:var(--vz-c-border);--p-vz-w:24px;--p-vz-bgc:var(--vz-c-accent);--tr:width .25s,background-color .25s',
			square: '--d:block;--w:10px;--h:10px;--br:2px;--bgc:var(--vz-c-border);--p-vz-bgc:var(--vz-c-accent);--tr:background-color .2s',
			line: '--d:block;--w:20px;--h:3px;--br:2px;--bgc:var(--vz-c-border);--p-vz-bgc:var(--vz-c-accent);--tr:background-color .2s',
			ring: '--d:block;--w:10px;--h:10px;--br:50%;--bw:2px;--bs:solid;--bc:var(--vz-c-border);--bgc:transparent;--p-vz-bc:var(--vz-c-accent);--p-vz-bgc:var(--vz-c-accent);--tr:background-color .2s,border-color .2s',
			number: '--d:inline-flex;--ai:center;--jc:center;--w:24px;--h:24px;--br:50%;--fs:12px;--fw:600;--lh:1;--c:var(--vz-c-muted);--p-vz-bgc:var(--vz-c-accent);--p-vz-c:#fff;--tr:background-color .2s,color .2s',
		},
		arrowLooks: {
			round: '',
			square: '--br:8px',
			outline: '--bgc:transparent;--bw:2px;--bs:solid;--bc:rgba(255,255,255,.8);--hov-bgc:rgba(0,0,0,.35)',
			plain: '--w:36px;--br:0;--bgc:transparent;--o:.85;--hov-o:1;--hov-bgc:transparent;--fil:drop-shadow(0 1px 3px rgba(0,0,0,.6))',
		},
		// arrows next to the dots ("bar" in the arrows look)
		arrowBar: '--d:inline-flex;--ai:center;--jc:center;--w:32px;--h:32px;--p:0;--bw:1px;--bs:solid;--bc:var(--vz-c-border);--br:50%;--bgc:transparent;--c:var(--vz-c-dark);--cur:pointer;--hov-bc:var(--vz-c-accent);--hov-c:var(--vz-c-accent)',
		arrowBarLooks: {
			round: '',
			square: '--br:6px',
			outline: '--bw:2px',
			plain: '--bw:0;--br:0',
		},

		/** "outline bar" -> { look: 'outline', bar: true } (unknown / empty: round, over the slides) */
		arrowLook: function ( value ) {
			var words = String( value || '' ).trim().split( /\s+/ );
			var look = words.filter( function ( w ) {
				return w && slider.arrowLooks.hasOwnProperty( w );
			} )[ 0 ];
			return { look: look || 'round', bar: words.indexOf( 'bar' ) > -1 };
		},

		/**
		 * Previous / next buttons over the slides (labels come from the script) - none when they go to the bar.
		 *
		 * @param {string} look data-vz-arrows value
		 */
		arrows: function ( look ) {
			var l = slider.arrowLook( look );
			if ( l.bar ) {
				return '';
			}
			var extra = slider.arrowLooks[ l.look ] ? ';' + slider.arrowLooks[ l.look ] : '';
			return '<button type="button" data-varz-prev style="' + slider.arrow + extra + ';--l:12px">' + icon( PREV, '--d:block' ) + '</button>' +
				'<button type="button" data-varz-next style="' + slider.arrow + extra + ';--r:12px">' + icon( NEXT, '--d:block' ) + '</button>';
		},

		/**
		 * Row under the slides: pause / play (with autoplay), the dot template, arrows with the "bar" look.
		 *
		 * @param {Object} o { play: bool, dots: bool, arrows: bool, dotLook: string, arrowLook: string }
		 */
		controls: function ( o ) {
			var l = slider.arrowLook( o.arrowLook );
			var bar = o.arrows && l.bar;
			if ( ! o.play && ! o.dots && ! bar ) {
				return '';
			}
			var arrow = slider.arrowBar + ( slider.arrowBarLooks[ l.look ] ? ';' + slider.arrowBarLooks[ l.look ] : '' );
			var look = slider.dotLooks[ o.dotLook ] || '';
			var mark = '<span' + ( 'number' === o.dotLook ? ' data-varz-dot-number' : '' ) + ' style="' + ( look || slider.dotMark ) + '"></span>';
			return '<div style="' + slider.bar + '">' +
				( o.play ? '<button type="button" data-varz-play hidden style="' + slider.play + '">' + icon( PLAY, '--d:block;--p-vz-d:none' ) + icon( PAUSE, '--d:none;--p-vz-d:block' ) + '</button>' : '' ) +
				( bar ? '<button type="button" data-varz-prev style="' + arrow + '">' + icon( PREV, '--d:block' ) + '</button>' : '' ) +
				( o.dots ? '<div data-varz-dots style="' + slider.dots + ( look ? ';--ai:center' : '' ) + '"><button type="button" data-varz-dot hidden style="' + slider.dot + ( look ? ';--w:auto;--miw:24px;--p:0 2px' : '' ) + '">' + mark + '</button></div>' : '' ) +
				( bar ? '<button type="button" data-varz-next style="' + arrow + '">' + icon( NEXT, '--d:block' ) + '</button>' : '' ) +
				'</div>';
		},

		/**
		 * The whole slider (builder library).
		 *
		 * @param {Object} o { slides: [ html ], autoplay: ms, loop, arrows, dots, label, dotLook, arrowLook }
		 */
		html: function ( o ) {
			return '<div data-varz-slider' + ( o.autoplay ? ' data-vz-autoplay="' + o.autoplay + '"' : '' ) + ( o.loop ? ' data-vz-loop' : '' ) +
				( o.dotLook ? ' data-vz-dots="' + o.dotLook + '"' : '' ) + ( o.arrowLook ? ' data-vz-arrows="' + o.arrowLook + '"' : '' ) +
				( o.label ? ' aria-label="' + o.label + '"' : '' ) + '>' +
				'<div style="' + slider.wrap + '"><div data-varz-track style="' + slider.track + '">' + o.slides.join( '' ) + '</div>' +
				( o.arrows ? slider.arrows( o.arrowLook ) : '' ) + '</div>' +
				slider.controls( { play: !! o.autoplay, dots: o.dots, arrows: o.arrows, dotLook: o.dotLook, arrowLook: o.arrowLook } ) +
				'</div>';
		},
	};

	var gallery = {
		list: '--d:grid;--gtc:repeat(4,minmax(0,1fr));--gtc-l:repeat(3,minmax(0,1fr));--gtc-s:repeat(2,minmax(0,1fr));--g:12px;--m:0;--p:0;--lst:none',
		link: '--d:block;--br:8px;--of:hidden;--foc-ol:3px solid var(--vz-c-accent);--foc-olo:3px',
		image: '--d:block;--w:100%;--h:auto;--ar:1;--obf:cover;--tr:transform .3s;--hov-tf:scale(1.05)',

		/**
		 * @param {Object} o { group, images: [ { full, url, alt } ] }
		 */
		html: function ( o ) {
			return '<ul data-varz-gallery style="' + gallery.list + '">' + o.images.map( function ( img ) {
				return '<li><a href="' + img.full + '" data-varz-lightbox="' + o.group + '" style="' + gallery.link + '">' +
					'<img src="' + img.url + '" alt="' + ( img.alt || '' ) + '" loading="lazy" style="' + gallery.image + '"></a></li>';
			} ).join( '' ) + '</ul>';
		},
	};

	// click-to-play facade: the player (YouTube, Vimeo, video file) loads on click, the link is the fallback
	var video = {
		link: '--pos:relative;--d:block;--ar:16/9;--br:12px;--of:hidden;--bgc:#000;--foc-ol:3px solid var(--vz-c-accent);--foc-olo:3px',
		poster: '--d:block;--w:100%;--h:100%;--obf:cover;--o:.85;--tr:opacity .2s;--p-hov-o:1',
		play: '--pos:absolute;--t:50%;--l:50%;--tf:translate(-50%,-50%);--d:flex;--ai:center;--jc:center;--w:72px;--h:72px;--br:50%;--bgc:rgba(0,0,0,.6);--c:#fff;--tr:transform .2s,background-color .2s;--p-hov-tf:translate(-50%,-50%) scale(1.1);--p-hov-bgc:var(--vz-c-accent)',

		/**
		 * @param {Object} o { url, poster, title }
		 */
		html: function ( o ) {
			return '<a href="' + o.url + '" data-varz-video style="' + video.link + '">' +
				'<img src="' + o.poster + '" alt="' + ( o.title || '' ) + '" loading="lazy" style="' + video.poster + '">' +
				'<span aria-hidden="true" style="' + video.play + '">' + icon( PLAY, '--d:block;--mis:4px' ) + '</span></a>';
		},
	};

	// click-to-load map: before the click nothing comes from the map site (no request, script or cookie) -
	// a cover (an image or the address on the box color) with a "Show map" button (assets/js/map.js swaps in the iframe) and
	// an "Open in ..." link that works without it. Settings live on the box: data-vz-map (osm | google),
	// data-vz-lat, data-vz-lon, data-vz-zoom, data-vz-address. "Load at once": the plain iframe in the same box.
	var map = {
		box: '--pos:relative;--d:flex;--ai:center;--jc:center;--ar:16/9;--p:16px;--br:12px;--of:hidden;--bgc:var(--vz-c-light);--c:var(--vz-c-font);--bw:1px;--bs:solid;--bc:var(--vz-c-border)',
		image: '--pos:absolute;--t:0;--l:0;--w:100%;--h:100%;--obf:cover',
		panel: '--pos:relative;--d:flex;--fld:column;--ai:center;--g:8px;--maw:100%;--p:16px 20px;--br:12px;--bgc:var(--vz-c-bg);--c:var(--vz-c-font);--ta:center;--bsh:0 4px 16px rgba(0,0,0,.12)',
		address: '--m:0;--fw:600',
		button: '--d:inline-flex;--ai:center;--g:6px;--p:8px 18px;--fs:15px;--fw:600;--br:8px;--bw:0;--bgc:var(--vz-c-accent);--c:#fff;--cur:pointer;--foc-ol:3px solid var(--vz-c-accent);--foc-olo:3px',
		open: '--fs:14px',
		// the Icon element's markup (change it in the Element panel like any icon)
		icon: '<span data-vz-icon="map" aria-hidden="true" style="--d:inline-flex;--ai:center;--lh:1;--fs:18px"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/></svg></span>',
		frame: '--pos:absolute;--t:0;--l:0;--w:100%;--h:100%;--bw:0',

		/** the settings of a map box (the facade or the plain iframe) */
		read: function ( box ) {
			var num = function ( name, min, max ) {
				var n = parseFloat( box.getAttribute( name ) );
				return isFinite( n ) ? Math.min( max, Math.max( min, n ) ) : '';
			};
			return {
				provider: box.getAttribute( 'data-vz-map' ) === 'google' ? 'google' : 'osm',
				lat: num( 'data-vz-lat', -85, 85 ),
				lon: num( 'data-vz-lon', -180, 180 ),
				zoom: num( 'data-vz-zoom', 1, 19 ) || 15,
				address: box.getAttribute( 'data-vz-address' ) || '',
			};
		},

		/** the iframe address (no API key: the OpenStreetMap export page / the Google Maps embed output) */
		embedUrl: function ( o ) {
			var zoom = Math.round( o.zoom ) || 15;
			if ( o.provider === 'google' ) {
				var q = o.address || ( o.lat !== '' && o.lon !== '' ? o.lat + ',' + o.lon : '' );
				return q ? 'https://maps.google.com/maps?q=' + encodeURIComponent( q ) + '&z=' + zoom + '&output=embed' : '';
			}
			if ( o.lat === '' || o.lon === '' ) {
				return '';
			}
			// the area an 800 x 450 frame shows at this zoom (the embed page fits the box into the frame)
			var dx = 562.5 / Math.pow( 2, zoom );
			var dy = dx * 0.5625 * Math.cos( o.lat * Math.PI / 180 );
			var r = function ( n ) {
				return Math.round( n * 1e6 ) / 1e6;
			};
			return 'https://www.openstreetmap.org/export/embed.html?bbox=' + [ r( o.lon - dx ), r( o.lat - dy ), r( o.lon + dx ), r( o.lat + dy ) ].join( '%2C' ) +
				'&layer=mapnik&marker=' + o.lat + '%2C' + o.lon;
		},

		/** the map site's own page: the link people follow (works without the embed) */
		openUrl: function ( o ) {
			var zoom = Math.round( o.zoom ) || 15;
			if ( o.provider === 'google' ) {
				var q = o.address || ( o.lat !== '' && o.lon !== '' ? o.lat + ',' + o.lon : '' );
				return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent( q );
			}
			return o.lat === '' || o.lon === '' ? 'https://www.openstreetmap.org/search?query=' + encodeURIComponent( o.address ) :
				'https://www.openstreetmap.org/?mlat=' + o.lat + '&mlon=' + o.lon + '#map=' + zoom + '/' + o.lat + '/' + o.lon;
		},

		/** the settings as box attributes */
		attrs: function ( o ) {
			return ' data-vz-map="' + o.provider + '" data-vz-lat="' + o.lat + '" data-vz-lon="' + o.lon + '" data-vz-zoom="' + Math.round( o.zoom ) + '" data-vz-address="' + esc( o.address ) + '"';
		},

		/**
		 * @param {Object} o { provider, lat, lon, zoom, address, image, eager, title, button, texts: { show, open } }
		 *                   title: the iframe's accessible name (eager); texts: translated by the caller;
 *                   button: the button style (default: map.button)
		 */
		html: function ( o ) {
			var box = '<div' + map.attrs( o ) + ' style="' + map.box + '">';
			if ( o.eager ) {
				return box + '<iframe src="' + esc( map.embedUrl( o ) ) + '" title="' + esc( o.title || '' ) + '" style="' + map.frame + '" loading="lazy" allowfullscreen></iframe></div>';
			}
			return box + ( o.image ? '<img src="' + esc( o.image ) + '" alt="" loading="lazy" style="' + map.image + '">' : '' ) +
				'<div style="' + map.panel + '">' + ( o.address ? '<p style="' + map.address + '">' + esc( o.address ) + '</p>' : '' ) +
				'<button type="button" data-varz-map="' + esc( map.embedUrl( o ) ) + '" style="' + ( o.button || map.button ) + '">' + map.icon + '<span>' + esc( o.texts.show ) + '</span></button>' +
				'<a href="' + esc( map.openUrl( o ) ) + '" target="_blank" rel="noopener" style="' + map.open + '">' + esc( o.texts.open ) + '</a></div></div>';
		},
	};


	// audio: the browser's own player (preload="none": the file loads on play) under a title and a caption.
	// The title is the player's accessible name too (aria-label, kept in step by the Element panel).
	var audio = {
		box: '--m:0;--d:flex;--fld:column;--g:10px;--p:16px 20px;--br:12px;--bw:1px;--bs:solid;--bc:var(--vz-c-border);--bgc:var(--vz-c-light);--c:var(--vz-c-font)',
		caption: '--d:flex;--fld:column;--g:2px',
		title: '--fw:600',
		text: '--fs:14px;--c:var(--vz-c-muted)',
		player: '--d:block;--w:100%',

		/**
		 * @param {Object} o { src, title, caption } - texts escaped by the caller
		 */
		html: function ( o ) {
			return '<figure data-vz-audio style="' + audio.box + '"><figcaption style="' + audio.caption + '">' +
				( o.title ? '<strong style="' + audio.title + '">' + o.title + '</strong>' : '' ) +
				( o.caption ? '<span style="' + audio.text + '">' + o.caption + '</span>' : '' ) + '</figcaption>' +
				'<audio controls preload="none"' + ( o.src ? ' src="' + esc( o.src ) + '"' : '' ) + ( o.title ? ' aria-label="' + o.title + '"' : '' ) + ' style="' + audio.player + '"></audio></figure>';
		},
	};

	// PDF: click to load like the map - before the click only a box with the title and a "Show PDF" button
	// (assets/js/pdf.js puts the viewer iframe in its place); the download link under it always works.
	// data-vz-pdf on the figure: the file address. "Load at once": an <object> (kses allows PDF objects from
	// the Media Library) with the download link inside as its fallback.
	var pdf = {
		box: '--pos:relative;--d:flex;--ai:center;--jc:center;--ar:1/1.414;--mah:85vh;--p:16px;--br:12px;--of:hidden;--bgc:var(--vz-c-light);--c:var(--vz-c-font);--bw:1px;--bs:solid;--bc:var(--vz-c-border)',
		panel: map.panel,
		title: '--m:0;--fw:600;--ovw:anywhere',
		button: map.button,
		frame: map.frame,
		download: '--d:inline-block;--mbs:8px;--fs:14px',
		icon: '<span data-vz-icon="file-text" aria-hidden="true" style="--d:inline-flex;--ai:center;--lh:1;--fs:18px"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg></span>',

		/**
		 * @param {Object} o { src, title, eager, button, texts: { show, download } } - texts escaped by the caller
		 */
		html: function ( o ) {
			var src = esc( o.src || '' );
			var link = '<a href="' + src + '" download style="' + pdf.download + '">' + o.texts.download + '</a>';
			var box = '<div style="' + pdf.box + '">';
			if ( o.eager ) {
				box += '<object data="' + src + '" type="application/pdf"' + ( o.title ? ' title="' + o.title + '"' : '' ) + ' style="' + pdf.frame + '">' + link + '</object></div>';
			} else {
				box += '<div style="' + pdf.panel + '">' + ( o.title ? '<p style="' + pdf.title + '">' + o.title + '</p>' : '' ) +
					'<button type="button" data-varz-pdf style="' + ( o.button || pdf.button ) + '">' + pdf.icon + '<span>' + o.texts.show + '</span></button></div></div>';
			}
			return '<figure data-vz-pdf="' + src + '"' + ( o.title ? ' data-vz-title="' + o.title + '"' : '' ) + ' style="--m:0">' + box +
				'<figcaption>' + link + '</figcaption></figure>';
		},
	};

	return { slider: slider, gallery: gallery, video: video, map: map, audio: audio, pdf: pdf };
}() );

/**
 * Counter, countdown and before / after: builder elements with a small script of their own (assets/js/counter.js,
 * countdown.js, compare.js - only on pages that use them, never in the canvas). Settings are attributes of the box.
 */
( function ( C ) {
	function esc( text ) {
		return String( text ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( /"/g, '&quot;' );
	}

	// the number in the text is the real one (no-JS, reduced motion, screen readers); prefix / suffix: the spans around it
	C.counter = {
		box: '--m:0;--fs:48px;--fw:800;--lh:1.1;--c:var(--vz-c-dark)',
		/** @param {Object} o { number, prefix, suffix, duration (ms), style } */
		html: function ( o ) {
			return '<p data-varz-counter data-vz-duration="' + ( parseInt( o.duration, 10 ) || 2000 ) + '" style="' + ( o.style || C.counter.box ) + '">' +
				( o.prefix ? '<span>' + esc( o.prefix ) + '</span>' : '' ) + '<span data-vz-count>' + esc( o.number ) + '</span>' +
				( o.suffix ? '<span>' + esc( o.suffix ) + '</span>' : '' ) + '</p>';
		},
	};

	// to a moment with its UTC offset; data-vz-zone: "site" (the editor turns the site's time zone into the offset) or the offset
	C.countdown = {
		units: [ 'days', 'hours', 'minutes', 'seconds' ],
		box: '--d:flex;--fld:column;--ai:center;--g:12px',
		row: '--d:flex;--flw:wrap;--jc:center;--g:12px',
		unit: '--d:flex;--fld:column;--ai:center;--miw:88px;--p:14px 10px;--br:12px;--bgc:var(--vz-c-light);--bw:1px;--bs:solid;--bc:var(--vz-c-border)',
		num: '--fs:40px;--fw:800;--lh:1.1;--c:var(--vz-c-dark)',
		label: '--fs:13px;--tt:uppercase;--ls:.06em;--c:var(--vz-c-muted)',
		end: '--d:none;--m:0;--fs:20px;--fw:600;--ta:center;--c:var(--vz-c-dark)',

		/** the offset ("+02:00") of a time zone ("Europe/Kyiv", "+02:00", "UTC") at a local date and time */
		offset: function ( zone, date, time ) {
			if ( /^[+-]\d\d:\d\d$/.test( zone ) ) {
				return zone;
			}
			try {
				// the zone's wall clock for that moment read as UTC, minus the moment: the offset (twice: DST edges)
				var guess = Date.parse( date + 'T' + time + ':00Z' );
				var shift = function ( ms ) {
					var p = {};
					new Intl.DateTimeFormat( 'en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' } )
						.formatToParts( new Date( ms ) ).forEach( function ( x ) {
							p[ x.type ] = x.value;
						} );
					return Date.parse( p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + p.minute + ':00Z' ) - ms;
				};
				var minutes = Math.round( shift( guess - shift( guess ) ) / 60000 );
				var a = Math.abs( minutes );
				return ( minutes < 0 ? '-' : '+' ) + String( Math.floor( a / 60 ) ).padStart( 2, '0' ) + ':' + String( a % 60 ).padStart( 2, '0' );
			} catch ( e ) {
				return '+00:00';
			}
		},

		unitHtml: function ( unit, label ) {
			return '<div style="' + C.countdown.unit + '"><span data-vz-unit="' + unit + '" style="' + C.countdown.num + '">-</span><span style="' + C.countdown.label + '">' + esc( label ) + '</span></div>';
		},

		/**
		 * @param {Object} o { date: "2027-01-01", time: "00:00", zone, siteZone, title, end, units: [], labels: { days ... } }
		 *                   zone: "site" or an offset; siteZone: the site's time zone (for "site"; default: varzBuilderTimezone); title: the accessible name
		 */
		html: function ( o ) {
			var offset = C.countdown.offset( o.zone === 'site' ? o.siteZone || window.varzBuilderTimezone || 'UTC' : o.zone, o.date, o.time );
			return '<div data-varz-countdown="' + esc( o.date + 'T' + o.time + ':00' + offset ) + '" data-vz-zone="' + esc( o.zone ) + '" role="timer" aria-label="' + esc( o.title ) + '" style="' + C.countdown.box + '">' +
				'<div style="' + C.countdown.row + '">' + ( o.units || C.countdown.units ).map( function ( u ) {
					return C.countdown.unitHtml( u, o.labels[ u ] );
				} ).join( '' ) + '</div>' +
				'<p data-vz-countdown-end style="' + C.countdown.end + '">' + esc( o.end || '' ) + '</p></div>';
		},
	};

	// two images split by a divider; compare.js adds the range input that moves --vzb-split (kses-safe markup without it)
	C.compare = {
		box: '--pos:relative;--of:hidden;--br:12px;--us:none;--bgc:var(--vz-c-light)',
		after: '--d:block;--w:100%;--h:auto',
		before: '--pos:absolute;--t:0;--l:0;--w:100%;--h:100%;--obf:cover;--mki:linear-gradient(to right,#000 var(--vzb-split,50%),transparent var(--vzb-split,50%))',
		label: '--pos:absolute;--t:12px;--p:4px 10px;--br:6px;--bgc:rgba(0,0,0,.65);--c:#fff;--fs:13px;--fw:600;--lh:1.4;--pe:none;--z:1',
		line: '--pos:absolute;--t:0;--b:0;--l:var(--vzb-split,50%);--w:3px;--tf:translateX(-50%);--bgc:#fff;--bsh:0 0 6px rgba(0,0,0,.4);--pe:none;--z:1',
		grip: '--pos:absolute;--t:50%;--l:50%;--d:flex;--ai:center;--jc:center;--w:44px;--h:44px;--tf:translate(-50%,-50%);--br:50%;--bgc:#fff;--c:#111;--bsh:0 2px 10px rgba(0,0,0,.35)',
		arrows: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M9 7 4 12l5 5V7zm6 0v10l5-5-5-5z"/></svg>',

		/** @param {Object} o { before, after (image URLs), beforeAlt, afterAlt, label (the divider's accessible name), texts: { before, after } } */
		html: function ( o ) {
			var c = C.compare;
			return '<div data-varz-compare data-vz-label="' + esc( o.label ) + '" style="' + c.box + '">' +
				'<img data-vz-after src="' + esc( o.after ) + '" alt="' + esc( o.afterAlt || '' ) + '" loading="lazy" style="' + c.after + '">' +
				'<img data-vz-before src="' + esc( o.before ) + '" alt="' + esc( o.beforeAlt || '' ) + '" loading="lazy" style="' + c.before + '">' +
				'<span data-vz-label="before" style="' + c.label + ';--l:12px">' + esc( o.texts.before ) + '</span>' +
				'<span data-vz-label="after" style="' + c.label + ';--r:12px">' + esc( o.texts.after ) + '</span>' +
				'<span data-vz-compare-handle aria-hidden="true" style="' + c.line + '"><span style="' + c.grip + '">' + c.arrows + '</span></span></div>';
		},
	};
}( VZB.components ) );
