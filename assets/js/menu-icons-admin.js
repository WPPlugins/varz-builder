/**
 * Appearance > Menus: the preview next to a menu item's icon select follows the choice.
 * varzBuilderMenuIcons.icons: icon name => SVG markup (the plugin's sanitized icon set).
 */
( function () {
	'use strict';
	var icons = ( window.varzBuilderMenuIcons && window.varzBuilderMenuIcons.icons ) || {};
	document.addEventListener( 'change', function ( e ) {
		if ( ! e.target.classList || ! e.target.classList.contains( 'varz-menu-icon-select' ) ) {
			return;
		}
		var preview = e.target.parentNode.querySelector( '.varz-menu-icon-preview' );
		if ( preview ) {
			preview.innerHTML = icons[ e.target.value ] || '';
		}
	} );
}() );
