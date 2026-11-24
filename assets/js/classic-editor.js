/**
 * Classic editor: an "Edit with VARZ" button in the title line, next to "Add New" (the button in the Publish box
 * stays). Data: varzBuilderClassic = { url, label }.
 */
( function () {
	'use strict';
	var data = window.varzBuilderClassic;
	var heading = document.querySelector( '.wrap .wp-heading-inline' );
	if ( ! data || ! heading ) {
		return;
	}
	var link = document.createElement( 'a' );
	link.href = data.url;
	link.className = 'page-title-action varz-builder-title-action';
	link.textContent = data.label;
	var after = heading.parentNode.querySelector( '.page-title-action' ) || heading;
	after.insertAdjacentElement( 'afterend', link );
} )();
