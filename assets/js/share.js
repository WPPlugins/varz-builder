/**
 * Share links: "Copy link" (a[data-varz-copy], a link to the page) copies its address instead of opening it,
 * and says so for a moment (its title and a polite live region). Without the clipboard the link just opens.
 */
( function () {
	'use strict';
	var copied = ( window.varzBuilderShare && window.varzBuilderShare.copied ) || 'Link copied';
	var status;

	document.addEventListener( 'click', function ( e ) {
		var link = e.target.closest && e.target.closest( 'a[data-varz-copy]' );
		if ( ! link || ! navigator.clipboard || ! window.isSecureContext ) {
			return;
		}
		e.preventDefault();
		navigator.clipboard.writeText( link.href ).then( function () {
			if ( ! status ) {
				status = document.createElement( 'span' );
				status.setAttribute( 'role', 'status' );
				status.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;';
				document.body.appendChild( status );
			}
			status.textContent = '';
			status.textContent = copied;
			var title = link.getAttribute( 'title' );
			link.setAttribute( 'title', copied );
			link.classList.add( 'vz' );
			setTimeout( function () {
				link.classList.remove( 'vz' );
				if ( null === title ) {
					link.removeAttribute( 'title' );
				} else {
					link.setAttribute( 'title', title );
				}
			}, 2000 );
		} );
	} );
} )();
