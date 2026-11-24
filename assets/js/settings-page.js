/**
 * VARZ > Settings: "Add recipient" (Forms) and "Add icon" (Custom icons) copy the last row, emptied, with the
 * next field index. The containers carry data-varz-rows (the row selector) and data-varz-next (the next index).
 */
( function () {
	'use strict';
	document.querySelectorAll( '[data-varz-rows]' ).forEach( function ( box ) {
		var rowSelector = box.getAttribute( 'data-varz-rows' );
		var next = parseInt( box.getAttribute( 'data-varz-next' ), 10 ) || 0;
		var add = box.querySelector( '[data-varz-add-row]' );
		if ( ! add ) {
			return;
		}
		add.addEventListener( 'click', function () {
			var rows = box.querySelectorAll( rowSelector );
			var row = rows[ rows.length - 1 ].cloneNode( true );
			var preview = row.querySelector( '[data-varz-preview]' );
			if ( preview ) {
				preview.textContent = '';
			}
			row.querySelectorAll( 'input, textarea' ).forEach( function ( field ) {
				field.value = '';
				field.name = field.name.replace( /\[\d+\]/, '[' + next + ']' );
			} );
			next++;
			rows[ rows.length - 1 ].after( row );
			row.querySelector( 'input' ).focus();
		} );
	} );
}() );
