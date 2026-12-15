/**
 * VARZ Builder before / after image comparison. Markup: VZB.components.compare (assets/js/components.js):
 *
 * <div data-varz-compare data-vz-label="Before and after" style="--pos:relative;...;--vzb-split:50%;">
 *     <img data-vz-after ...>  <img data-vz-before ... style="...;--mki:linear-gradient(to right,#000 var(--vzb-split,50%),transparent ...)">
 *     <span data-vz-label="before">Before</span> <span data-vz-label="after">After</span>
 *     <span data-vz-compare-handle aria-hidden="true">...</span>
 * </div>
 *
 * The divider is a real range input (added here, so the saved markup stays kses-safe): it covers the box,
 * invisible - drag anywhere, or Tab to it and use the arrow keys / Home / End. It only moves --vzb-split,
 * the CSS does the rest. Without JavaScript the images stay split at the start position.
 * Texts: varzBuilderCompare (wp_add_inline_script).
 */
( function () {
	var i18n = window.varzBuilderCompare || { label: 'Before and after: divider position' };

	document.querySelectorAll( '[data-varz-compare]' ).forEach( function ( box ) {
		if ( box.querySelector( 'input[data-vz-compare-range]' ) ) {
			return;
		}
		var handle = box.querySelector( '[data-vz-compare-handle]' );
		var start = parseFloat( window.getComputedStyle( box ).getPropertyValue( '--vzb-split' ) );
		var input = document.createElement( 'input' );
		input.type = 'range';
		input.min = '0';
		input.max = '100';
		input.step = '1';
		input.value = String( isFinite( start ) ? Math.round( start ) : 50 );
		input.setAttribute( 'data-vz-compare-range', '' );
		input.setAttribute( 'aria-label', box.getAttribute( 'data-vz-label' ) || i18n.label );
		input.setAttribute( 'style', 'position:absolute;top:0;left:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:ew-resize;z-index:2;touch-action:pan-y' );
		var set = function () {
			box.style.setProperty( '--vzb-split', input.value + '%' );
			input.setAttribute( 'aria-valuetext', input.value + '%' );
		};
		input.addEventListener( 'input', set );
		// the focus ring on the visible handle (the input itself is transparent)
		var grip = handle && ( handle.firstElementChild || handle );
		input.addEventListener( 'focus', function () {
			if ( grip && ( ! input.matches || input.matches( ':focus-visible' ) ) ) {
				grip.style.outline = '3px solid #fff';
				grip.style.boxShadow = '0 0 0 6px rgba(0,0,0,.6)';
			}
		} );
		input.addEventListener( 'blur', function () {
			if ( grip ) {
				grip.style.outline = '';
				grip.style.boxShadow = '';
			}
		} );
		set();
		box.appendChild( input );
	} );
}() );
