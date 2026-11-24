/**
 * VARZ components markup (slider, gallery, video) - one source for the builder library, the VARZ blocks and
 * the markup <-> blocks converter, so the same markup comes out of every editor.
 * Behaviour: varz-slider.js / varz-lightbox.js / varz-video.js (assets/vendor, loaded only on pages that use them).
 */
window.VZB = window.VZB || {};

VZB.components = ( function () {
	function icon( path, style ) {
		return '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" style="' + style + '"><path d="' + path + '"/></svg>';
	}

	var PREV = 'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z';
	var NEXT = 'M8.6 7.4 10 6l6 6-6 6-1.4-1.4 4.6-4.6z';
	var PLAY = 'M8 5v14l11-7z';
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

	return { slider: slider, gallery: gallery, video: video };
}() );
