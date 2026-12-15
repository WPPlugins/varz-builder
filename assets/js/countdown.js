/**
 * VARZ Builder countdown to a date and time. Markup: VZB.components.countdown (assets/js/components.js):
 *
 * <div data-varz-countdown="2027-01-01T00:00:00+02:00" data-vz-zone="site" role="timer" aria-label="...">
 *     <div><div><span data-vz-unit="days">-</span><span>Days</span></div> ... hours, minutes, seconds</div>
 *     <p data-vz-countdown-end style="--d:none;">The text shown when it ends</p>
 * </div>
 *
 * The date carries its UTC offset (the editor writes it from the site's time zone or a fixed offset), so every
 * visitor counts to the same moment. role="timer" is not a live region: screen readers do not announce each
 * second, they read the current numbers when they reach them. A unit left out of the markup rolls into the
 * next larger one that is there (no days: the hours go past 24). At the end: the end text instead of the
 * numbers (no end text: the zeros stay).
 */
( function () {
	var SIZES = { days: 86400, hours: 3600, minutes: 60, seconds: 1 };
	var boxes = [];

	document.querySelectorAll( '[data-varz-countdown]' ).forEach( function ( box ) {
		var end = Date.parse( box.getAttribute( 'data-varz-countdown' ) );
		if ( isFinite( end ) ) {
			boxes.push( { box: box, end: end, done: false } );
		}
	} );

	function tick() {
		var now = Date.now();
		boxes.forEach( function ( b ) {
			if ( b.done ) {
				return;
			}
			var rest = Math.max( 0, Math.floor( ( b.end - now ) / 1000 ) );
			var first = true;
			Object.keys( SIZES ).forEach( function ( unit ) {
				var el = b.box.querySelector( '[data-vz-unit="' + unit + '"]' );
				if ( ! el ) {
					return;
				}
				var n = Math.floor( rest / SIZES[ unit ] );
				rest -= n * SIZES[ unit ];
				var text = first ? String( n ) : ( n < 10 ? '0' : '' ) + n;
				first = false;
				if ( el.textContent !== text ) {
					el.textContent = text;
				}
			} );
			if ( b.end <= now ) {
				b.done = true;
				var message = b.box.querySelector( '[data-vz-countdown-end]' );
				var units = b.box.querySelector( '[data-vz-unit]' );
				if ( message && message.textContent.trim() ) {
					message.style.display = 'block';
					if ( units && units.parentNode.parentNode !== b.box ) {
						units.parentNode.parentNode.style.display = 'none';
					}
				}
			}
		} );
		if ( boxes.some( function ( b ) {
			return ! b.done;
		} ) ) {
			// the next full second
			window.setTimeout( tick, 1000 - ( Date.now() % 1000 ) + 10 );
		}
	}
	if ( boxes.length ) {
		tick();
	}
}() );
