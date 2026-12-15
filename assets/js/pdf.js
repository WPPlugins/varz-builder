/**
 * VARZ Builder PDF: "Show PDF" loads the file into the browser's PDF viewer. Before the click the page loads
 * nothing of the file - only this listener. Markup: VZB.components.pdf (assets/js/components.js):
 *
 * <figure data-vz-pdf="https://example.com/file.pdf" data-vz-title="...">
 *     <div style="--pos:relative;--ar:1/1.414;..."><div><p>...</p><button type="button" data-varz-pdf>Show PDF</button></div></div>
 *     <figcaption><a href="https://example.com/file.pdf" download>Download PDF</a></figcaption>
 * </figure>
 *
 * The click puts the iframe in place of the box's content (the box keeps its shape) and focuses it; the download
 * link stays (phones often show only the first page in a frame). Only http(s) and same-site addresses load.
 * Texts: varzBuilderPdf (wp_add_inline_script).
 */
( function () {
	var i18n = window.varzBuilderPdf || { title: 'PDF: %s', untitled: 'PDF' };

	document.addEventListener( 'click', function ( e ) {
		var button = e.target.closest && e.target.closest( 'button[data-varz-pdf]' );
		var figure = button && button.closest( '[data-vz-pdf]' );
		var src = figure && figure.getAttribute( 'data-vz-pdf' );
		// the figure's first box (whatever wraps the button: a <p> from wpautop on classic pages)
		var box = button && button.closest( '[data-vz-pdf] > *' );
		if ( ! figure || ! box || ! /^(https?:\/\/|\/(?!\/))/i.test( src || '' ) ) {
			return;
		}
		var name = figure.getAttribute( 'data-vz-title' );
		// prefixed VARZ builds (<html data-vz-prefix>) read --vz-pos instead of --pos
		var p = document.documentElement.hasAttribute( 'data-vz-prefix' ) ? '--vz-' : '--';
		var frame = document.createElement( 'iframe' );
		frame.src = src;
		frame.title = name ? i18n.title.replace( '%s', name ) : i18n.untitled;
		frame.setAttribute( 'style', [ 'pos:absolute', 't:0', 'l:0', 'w:100%', 'h:100%', 'bw:0' ].map( function ( d ) {
			return p + d;
		} ).join( ';' ) );
		box.replaceChildren( frame );
		frame.focus();
	} );
}() );
