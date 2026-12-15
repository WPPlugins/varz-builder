/**
 * VARZ Builder counter: the number counts up from 0 when it comes into view. Markup: VZB.components.counter
 * (assets/js/components.js):
 *
 * <p data-varz-counter data-vz-duration="2000"><span>$</span><span data-vz-count>1,200</span><span>+</span></p>
 *
 * The text is the real number - without JavaScript, with reduced motion or for search engines it is shown
 * as it is. While it counts, screen readers get the real number from a hidden copy (the counting digits are
 * aria-hidden), so they never read a number in between. Grouping and decimal marks follow the text.
 */
( function () {
	if ( ! window.IntersectionObserver || window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches ) {
		return;
	}
	var HIDDEN = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';

	/** "1,200.5" / "1.200,5" / "12 000" -> { pre, value, decimals, group, mark, post } (null: no number) */
	function parse( text ) {
		var m = /^([^\d]*)(\d[\d.,'\s]*\d|\d)([^\d]*)$/.exec( text.trim() );
		if ( ! m ) {
			return null;
		}
		var num = m[ 2 ];
		var dots = num.replace( /[^.,]/g, '' );
		var mark = '';
		if ( dots.indexOf( '.' ) > -1 && dots.indexOf( ',' ) > -1 ) {
			// both: the last one is the decimal mark (1,200.50 / 1.200,50)
			mark = dots.slice( -1 );
		} else if ( dots.length === 1 && ( ! /[.,]\d{3}$/.test( num ) || /[\s']/.test( num ) ) ) {
			// one mark: decimal unless 3 digits follow it (1,5 / 2.75 - but 1,200 / 1.200 are thousands)
			mark = dots;
		}
		var last = mark ? num.lastIndexOf( mark ) : -1;
		var whole = mark ? num.slice( 0, last ) : num;
		var frac = mark ? num.slice( last + 1 ) : '';
		var group = ( whole.replace( /\d/g, '' ) || '' ).charAt( 0 );
		return {
			pre: m[ 1 ],
			value: parseFloat( whole.replace( /\D/g, '' ) + '.' + ( frac || '0' ) ),
			decimals: frac.length,
			group: group,
			mark: mark,
			post: m[ 3 ],
		};
	}

	function format( n, p ) {
		var parts = n.toFixed( p.decimals ).split( '.' );
		var whole = p.group ? parts[ 0 ].replace( /\B(?=(\d{3})+(?!\d))/g, p.group ) : parts[ 0 ];
		return p.pre + whole + ( parts[ 1 ] ? p.mark + parts[ 1 ] : '' ) + p.post;
	}

	function run( count, p, done ) {
		var box = count.closest( '[data-varz-counter]' );
		var duration = Math.min( 10000, Math.max( 100, parseInt( box.getAttribute( 'data-vz-duration' ), 10 ) || 2000 ) );
		var start = null;
		var step = function ( now ) {
			start = start === null ? now : start;
			var t = Math.min( 1, ( now - start ) / duration );
			count.textContent = format( p.value * ( 1 - Math.pow( 1 - t, 3 ) ), p );
			if ( t < 1 ) {
				window.requestAnimationFrame( step );
			} else {
				done();
			}
		};
		window.requestAnimationFrame( step );
	}

	var observer = new IntersectionObserver( function ( entries ) {
		entries.forEach( function ( entry ) {
			if ( ! entry.isIntersecting ) {
				return;
			}
			var count = entry.target;
			observer.unobserve( count );
			run( count, count.varzCounter.p, function () {
				// the real text back (exactly as written), the copy away
				count.textContent = count.varzCounter.text;
				count.removeAttribute( 'aria-hidden' );
				count.varzCounter.copy.remove();
			} );
		} );
	}, { threshold: 0.5 } );

	document.querySelectorAll( '[data-varz-counter] [data-vz-count]' ).forEach( function ( count ) {
		var text = count.textContent;
		var p = parse( text );
		if ( ! p || count.varzCounter ) {
			return;
		}
		var copy = document.createElement( 'span' );
		copy.setAttribute( 'style', HIDDEN );
		copy.textContent = text;
		count.parentNode.insertBefore( copy, count );
		count.setAttribute( 'aria-hidden', 'true' );
		count.varzCounter = { text: text, p: p, copy: copy };
		count.textContent = format( 0, p );
		observer.observe( count );
	} );
}() );
