/**
 * Display conditions (includes/conditions.php): the rule types as data - VZB.conditions, for VARZ Builder's
 * element panel and the block editors' panel (assets/js/conditions-editor.js).
 */
( function ( wp, data ) {
	'use strict';

	window.VZB = window.VZB || {};
	data = data || { roles: [], types: [], taxonomies: [], woocommerce: false };
	var __ = wp.i18n.__;

	var opts = function ( list ) {
		return list.map( function ( o ) {
			return { value: o.value, label: o.label };
		} );
	};
	var WEEKDAYS = [ __( 'Mon', 'varz-builder' ), __( 'Tue', 'varz-builder' ), __( 'Wed', 'varz-builder' ), __( 'Thu', 'varz-builder' ), __( 'Fri', 'varz-builder' ), __( 'Sat', 'varz-builder' ), __( 'Sun', 'varz-builder' ) ];

	/**
	 * Rule types: label, group and fields - { key, kind: select | checks | text | datetime | time | terms,
	 * options, label, help }. "value" is the main field.
	 */
	var TYPES = {
		login: { group: __( 'Visitor', 'varz-builder' ), label: __( 'Logged in / out', 'varz-builder' ), fields: [
			{ key: 'value', kind: 'select', options: [ { value: 'in', label: __( 'Logged in', 'varz-builder' ) }, { value: 'out', label: __( 'Logged out', 'varz-builder' ) } ] },
		] },
		role: { group: __( 'Visitor', 'varz-builder' ), label: __( 'User role', 'varz-builder' ), fields: [
			{ key: 'value', kind: 'checks', options: opts( data.roles ), help: __( 'Any of these roles.', 'varz-builder' ) },
		] },
		page: { group: __( 'Page', 'varz-builder' ), label: __( 'Kind of page', 'varz-builder' ), fields: [
			{ key: 'value', kind: 'checks', options: [
				{ value: 'front', label: __( 'Front page', 'varz-builder' ) }, { value: 'blog', label: __( 'Posts page', 'varz-builder' ) },
				{ value: 'singular', label: __( 'Any single page or post', 'varz-builder' ) }, { value: 'archive', label: __( 'Any archive', 'varz-builder' ) },
				{ value: 'search', label: __( 'Search results', 'varz-builder' ) }, { value: '404', label: __( 'Not found (404)', 'varz-builder' ) },
			] },
		] },
		singular: { group: __( 'Page', 'varz-builder' ), label: __( 'Single item of a type', 'varz-builder' ), fields: [
			{ key: 'value', kind: 'checks', options: opts( data.types ) },
		] },
		archive: { group: __( 'Page', 'varz-builder' ), label: __( 'Archive of a type', 'varz-builder' ), fields: [
			{ key: 'value', kind: 'checks', options: opts( data.types ) },
		] },
		posts: { group: __( 'Page', 'varz-builder' ), label: __( 'Specific pages or posts', 'varz-builder' ), fields: [
			{ key: 'value', kind: 'text', label: __( 'IDs, comma separated', 'varz-builder' ), help: __( 'The ID is in the address of the item\'s edit screen (post=123).', 'varz-builder' ) },
		] },
		term_archive: { group: __( 'Page', 'varz-builder' ), label: __( 'Category / tag archive', 'varz-builder' ), fields: [
			{ key: 'taxonomy', kind: 'select', options: opts( data.taxonomies ), label: __( 'Taxonomy', 'varz-builder' ) },
			{ key: 'value', kind: 'terms', label: __( 'Terms', 'varz-builder' ) },
		] },
		has_term: { group: __( 'Page', 'varz-builder' ), label: __( 'Single item in a category / tag', 'varz-builder' ), fields: [
			{ key: 'taxonomy', kind: 'select', options: opts( data.taxonomies ), label: __( 'Taxonomy', 'varz-builder' ) },
			{ key: 'value', kind: 'terms', label: __( 'Terms', 'varz-builder' ) },
		] },
		date_from: { group: __( 'Time', 'varz-builder' ), label: __( 'From date', 'varz-builder' ), cache: true, fields: [
			{ key: 'value', kind: 'datetime', help: __( 'Site time zone.', 'varz-builder' ) },
		] },
		date_until: { group: __( 'Time', 'varz-builder' ), label: __( 'Until date', 'varz-builder' ), cache: true, fields: [
			{ key: 'value', kind: 'datetime', help: __( 'Site time zone.', 'varz-builder' ) },
		] },
		weekdays: { group: __( 'Time', 'varz-builder' ), label: __( 'Days of the week', 'varz-builder' ), cache: true, fields: [
			{ key: 'value', kind: 'checks', options: WEEKDAYS.map( function ( day, i ) {
				return { value: String( i + 1 ), label: day };
			} ), inline: true },
		] },
		hours: { group: __( 'Time', 'varz-builder' ), label: __( 'Hours of the day', 'varz-builder' ), cache: true, fields: [
			{ key: 'from', kind: 'time', label: __( 'From', 'varz-builder' ) },
			{ key: 'to', kind: 'time', label: __( 'To', 'varz-builder' ) },
		] },
		query: { group: __( 'Address', 'varz-builder' ), label: __( 'URL parameter', 'varz-builder' ), cache: true, fields: [
			{ key: 'key', kind: 'text', label: __( 'Parameter', 'varz-builder' ), help: __( 'E.g. utm_source', 'varz-builder' ) },
			{ key: 'value', kind: 'text', label: __( 'Value (empty: any)', 'varz-builder' ) },
		] },
		referrer: { group: __( 'Address', 'varz-builder' ), label: __( 'Came from', 'varz-builder' ), cache: true, fields: [
			{ key: 'value', kind: 'text', label: __( 'Referrer contains', 'varz-builder' ), help: __( 'E.g. google. or facebook.com', 'varz-builder' ) },
		] },
		cookie: { group: __( 'Visitor', 'varz-builder' ), label: __( 'Cookie', 'varz-builder' ), cache: true, fields: [
			{ key: 'name', kind: 'text', label: __( 'Cookie name', 'varz-builder' ) },
			{ key: 'value', kind: 'text', label: __( 'Value (empty: any)', 'varz-builder' ) },
		] },
		language: { group: __( 'Visitor', 'varz-builder' ), label: __( 'Browser language', 'varz-builder' ), cache: true, fields: [
			{ key: 'value', kind: 'text', label: __( 'Language codes', 'varz-builder' ), help: __( 'E.g. de, fr - the browser\'s first language.', 'varz-builder' ) },
		] },
	};
	if ( data.woocommerce ) {
		TYPES.wc_page = { group: 'WooCommerce', label: __( 'Shop pages', 'varz-builder' ), fields: [
			{ key: 'value', kind: 'checks', options: [
				{ value: 'shop', label: __( 'Shop and product categories', 'varz-builder' ) }, { value: 'product', label: __( 'Single product', 'varz-builder' ) },
				{ value: 'cart', label: __( 'Cart', 'varz-builder' ) }, { value: 'checkout', label: __( 'Checkout', 'varz-builder' ) }, { value: 'account', label: __( 'My account', 'varz-builder' ) },
			] },
		] };
		TYPES.wc_cart = { group: 'WooCommerce', label: __( 'Cart contents', 'varz-builder' ), fields: [
			{ key: 'value', kind: 'select', options: [ { value: 'not_empty', label: __( 'Cart has products', 'varz-builder' ) }, { value: 'empty', label: __( 'Cart is empty', 'varz-builder' ) } ] },
		] };
		TYPES.wc_bought = { group: 'WooCommerce', label: __( 'Customer', 'varz-builder' ), fields: [
			{ key: 'value', kind: 'select', options: [ { value: 'yes', label: __( 'Has ordered before', 'varz-builder' ) }, { value: 'no', label: __( 'Has not ordered yet', 'varz-builder' ) } ] },
		] };
	}

	/** A new rule with its defaults. */
	function newRule( type ) {
		var rule = { type: type };
		TYPES[ type ].fields.forEach( function ( f ) {
			if ( 'checks' === f.kind || 'terms' === f.kind ) {
				rule[ f.key ] = [];
			} else if ( 'select' === f.kind ) {
				rule[ f.key ] = f.options.length ? f.options[ 0 ].value : '';
			} else {
				rule[ f.key ] = '';
			}
		} );
		if ( 'hours' === type ) {
			rule.from = '09:00';
			rule.to = '17:00';
		}
		return rule;
	}

	/** A rule in a few words: its chosen values, or its type. */
	function describe( r ) {
		var type = TYPES[ r.type ];
		if ( ! type ) {
			return r.type;
		}
		if ( 'hours' === r.type ) {
			return ( r.from || '' ) + '-' + ( r.to || '' );
		}
		var main = type.fields.filter( function ( f ) {
			return 'value' === f.key;
		} )[ 0 ];
		var value = r.value;
		var words = [];
		if ( main && main.options ) {
			( Array.isArray( value ) ? value : [ value ] ).forEach( function ( v ) {
				var o = main.options.filter( function ( x ) {
					return x.value === v;
				} )[ 0 ];
				if ( o ) {
					words.push( o.label );
				}
			} );
		} else if ( Array.isArray( value ) ? value.length : value ) {
			words.push( ( Array.isArray( value ) ? value.join( ', ' ) : String( value ) ).replace( 'T', ' ' ) );
		}
		if ( 'query' === r.type || 'cookie' === r.type ) {
			words.unshift( r.key || r.name || '' );
		}
		if ( ! words.length ) {
			return type.label;
		}
		return ( main && main.options && 'select' === main.kind ? '' : type.label + ': ' ) + ( words.length > 3 ? words.slice( 0, 3 ).join( ', ' ) + '...' : words.join( ', ' ) );
	}

	/** One line about the conditions (badges, builder). */
	function summary( c ) {
		if ( ! c || ! c.rules || ! c.rules.length ) {
			return '';
		}
		var names = c.rules.map( function ( r ) {
			return ( r.not ? __( 'not', 'varz-builder' ) + ' ' : '' ) + describe( r );
		} );
		return ( 'hide' === c.action ? __( 'Hidden when', 'varz-builder' ) : __( 'Shown when', 'varz-builder' ) ) + ': ' + names.join( 'any' === c.mode ? ' / ' : ' + ' );
	}

	VZB.conditions = { types: TYPES, newRule: newRule, summary: summary, data: data };
}( window.wp, window.varzBuilderConditions ) );
