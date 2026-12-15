/**
 * VARZ Builder map: "Show map" loads the map. Before the click the page has no request, script or cookie
 * from the map site - only this listener. Markup: VZB.components.map (assets/js/components.js):
 *
 * <div data-vz-map="osm" data-vz-address="..." style="--pos:relative;--ar:16/9;...">
 *     <button type="button" data-varz-map="https://www.openstreetmap.org/export/embed.html?...">Show map</button>
 *     <a href="https://www.openstreetmap.org/?mlat=...">Open in OpenStreetMap</a>
 * </div>
 *
 * The click puts the iframe in place of the box's content (the box keeps its shape) and focuses it.
 * Only OpenStreetMap and Google Maps embed addresses load. Texts: varzBuilderMap (wp_add_inline_script).
 */
( function () {
	var i18n = window.varzBuilderMap || { title: 'Map: %s', untitled: 'Map' };
	var allowed = /^https:\/\/(www\.openstreetmap\.org\/export\/embed\.html|maps\.google\.com\/maps)\?/;

	document.addEventListener( 'click', function ( e ) {
		var button = e.target.closest && e.target.closest( 'button[data-varz-map]' );
		var box = button && button.closest( '[data-vz-map]' );
		var src = button && button.getAttribute( 'data-varz-map' );
		if ( ! box || ! allowed.test( src ) ) {
			return;
		}
		var address = box.getAttribute( 'data-vz-address' );
		// prefixed VARZ builds (<html data-vz-prefix>) read --vz-pos instead of --pos
		var p = document.documentElement.hasAttribute( 'data-vz-prefix' ) ? '--vz-' : '--';
		var frame = document.createElement( 'iframe' );
		frame.src = src;
		frame.title = address ? i18n.title.replace( '%s', address ) : i18n.untitled;
		frame.setAttribute( 'style', [ 'pos:absolute', 't:0', 'l:0', 'w:100%', 'h:100%', 'bw:0' ].map( function ( d ) {
			return p + d;
		} ).join( ';' ) );
		frame.setAttribute( 'allowfullscreen', '' );
		frame.setAttribute( 'referrerpolicy', 'no-referrer-when-downgrade' );
		box.replaceChildren( frame );
		frame.focus();
	} );
}() );
