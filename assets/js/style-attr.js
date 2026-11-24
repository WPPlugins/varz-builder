/**
 * Inline style attribute <-> ordered declarations list.
 *
 * The style attribute is the source of truth, so it is parsed and written back by hand
 * (not via element.style) to keep the compact VARZ notation "--d:flex;--g:20px;",
 * keep declaration order and keep any non-VARZ declarations untouched.
 */
window.VZB = window.VZB || {};

VZB.styleAttr = ( function () {
	/**
	 * Splits by ";" outside of quotes and parentheses: url("a;b"), linear-gradient(...) are safe.
	 * @param {string} str
	 * @return {{name: string, value: string}[]}
	 */
	function parse( str ) {
		var list = [];
		var buf = '';
		var depth = 0;
		var quote = '';
		str = str || '';

		for ( var i = 0; i < str.length; i++ ) {
			var ch = str[ i ];
			if ( quote ) {
				if ( ch === '\\' ) {
					buf += ch + ( str[ ++i ] || '' );
					continue;
				}
				if ( ch === quote ) {
					quote = '';
				}
			} else if ( ch === '"' || ch === "'" ) {
				quote = ch;
			} else if ( ch === '(' ) {
				depth++;
			} else if ( ch === ')' ) {
				depth = Math.max( 0, depth - 1 );
			} else if ( ch === ';' && ! depth ) {
				push( buf );
				buf = '';
				continue;
			}
			buf += ch;
		}
		push( buf );
		return list;

		function push( decl ) {
			var idx = decl.indexOf( ':' );
			if ( idx < 1 ) {
				return;
			}
			var name = decl.slice( 0, idx ).trim();
			var value = decl.slice( idx + 1 ).trim();
			if ( name && value !== '' ) {
				list.push( { name: name, value: value } );
			}
		}
	}

	function serialize( list ) {
		return list.map( function ( d ) {
			return d.name + ':' + d.value + ';';
		} ).join( '' );
	}

	function toMap( list ) {
		var map = {};
		list.forEach( function ( d ) {
			map[ d.name ] = d.value;
		} );
		return map;
	}

	/** Set (or remove when value is empty) one declaration, in place. */
	function set( list, name, value ) {
		value = ( value === undefined || value === null ) ? '' : String( value ).trim().replace( /;+$/, '' );
		var idx = list.findIndex( function ( d ) {
			return d.name === name;
		} );
		if ( value === '' ) {
			if ( idx > -1 ) {
				list.splice( idx, 1 );
			}
		} else if ( idx > -1 ) {
			list[ idx ].value = value;
		} else {
			list.push( { name: name, value: value } );
		}
		return list;
	}

	/** Read element style attribute as a map. */
	function read( el ) {
		return toMap( parse( el.getAttribute( 'style' ) ) );
	}

	/**
	 * Apply changes {name: value|''} to the element style attribute.
	 * @return {boolean} whether the attribute actually changed
	 */
	function write( el, changes ) {
		var before = el.getAttribute( 'style' ) || '';
		var list = parse( before );
		Object.keys( changes ).forEach( function ( name ) {
			set( list, name, changes[ name ] );
		} );
		var after = serialize( list );
		if ( after === serialize( parse( before ) ) ) {
			return false;
		}
		if ( after ) {
			el.setAttribute( 'style', after );
		} else {
			el.removeAttribute( 'style' );
		}
		return true;
	}

	/** "#fff" / "#ffffff" -> "#ffffff" for <input type=color>, null for anything else (var(), rgb()...) */
	function hex6( value ) {
		var v = String( value || '' ).trim();
		if ( /^#[0-9a-f]{3}$/i.test( v ) ) {
			return '#' + v[ 1 ] + v[ 1 ] + v[ 2 ] + v[ 2 ] + v[ 3 ] + v[ 3 ];
		}
		return /^#[0-9a-f]{6}$/i.test( v ) ? v : null;
	}

	return { parse: parse, serialize: serialize, toMap: toMap, set: set, read: read, write: write, hex6: hex6 };
}() );

/**
 * Plain (--p) <-> prefixed (--vz-p) VARZ names - the same rules as includes/prefix.php.
 * window.varzBuilderVars = { prefix: 'vz-' | '', names: [ plain names from varz.css ] } (PHP).
 * The builder and the block sidebars work with plain names; the site's form is used for saved markup.
 */
VZB.vars = ( function () {
	var data = window.varzBuilderVars || { prefix: '', names: [] };
	var prefix = data.prefix || '';
	var names = {};
	( data.names || [] ).forEach( function ( n ) {
		names[ n ] = true;
	} );
	var DECL = /(^|;)(\s*)--([a-z0-9-]+)(\s*):/g;

	/** a VARZ name without "vz-" (--d, --p ...): only plain style values have those */
	function isPlain( style ) {
		var m;
		var re = new RegExp( DECL.source, 'g' );
		while ( ( m = re.exec( style ) ) ) {
			if ( names[ m[ 3 ] ] && m[ 3 ].indexOf( 'vz-' ) !== 0 ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * style value: plain -> prefixed (to = true) or prefixed -> plain. To plain, values that are plain already
	 * stay as they are (markup saved before a switch: their "vz-" state names are no prefixes).
	 */
	function convert( style, to ) {
		style = String( style || '' );
		if ( ! to && isPlain( style ) ) {
			return style;
		}
		return style.replace( DECL, function ( all, start, space, name, after ) {
			if ( to && names[ name ] ) {
				name = 'vz-' + name;
			} else if ( ! to && name.indexOf( 'vz-' ) === 0 && names[ name.slice( 3 ) ] ) {
				name = name.slice( 3 );
			} else {
				return all;
			}
			return start + space + '--' + name + after + ':';
		} );
	}

	/** every style attribute of an element tree / of markup */
	function convertTree( root, to ) {
		var list = root.querySelectorAll ? Array.prototype.slice.call( root.querySelectorAll( '[style]' ) ) : [];
		if ( root.hasAttribute && root.hasAttribute( 'style' ) ) {
			list.unshift( root );
		}
		list.forEach( function ( el ) {
			var before = el.getAttribute( 'style' );
			var after = convert( before, to );
			if ( after !== before ) {
				el.setAttribute( 'style', after );
			}
		} );
		return root;
	}
	// markup as text (no re-serializing: block markup must stay exactly as it is apart from the names)
	function convertHtml( html, to ) {
		if ( ! prefix || String( html ).indexOf( '--' ) === -1 ) {
			return html;
		}
		return String( html ).replace( /(\sstyle=")([^"]*)"/g, function ( all, start, style ) {
			return start + convert( style, to ) + '"';
		} );
	}

	return {
		prefix: prefix,
		/** the site's form -> plain (for editing) */
		plain: function ( style ) {
			return prefix ? convert( style, false ) : style;
		},
		/** plain -> the site's form (for saving) */
		site: function ( style ) {
			return prefix ? convert( style, true ) : style;
		},
		plainHtml: function ( html ) {
			return convertHtml( html, false );
		},
		siteHtml: function ( html ) {
			return convertHtml( html, true );
		},
		/** an element tree in place */
		plainTree: function ( root ) {
			return prefix ? convertTree( root, false ) : root;
		},
		siteTree: function ( root ) {
			return prefix ? convertTree( root, true ) : root;
		},
	};
}() );
