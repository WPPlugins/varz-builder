/**
 * Visual value editors, shared by the builder's Style tab and the VARZ blocks' style panel:
 * - VZB.gradient: background-image, background, mask-image (blocks: background image)
 * - VZB.shadow, VZB.transform, VZB.transition: box-shadow, transform, transition (builder)
 * Each .editor( { value, palette, onChange( v ), doc } ) returns an element; it writes nothing until something
 * is changed in it.
 *
 * VZB.gradient.parse( value )  -> { type, angle, shape, stops: [ { color, alpha, pos } ], image } | null
 * VZB.gradient.stringify( g )  -> "linear-gradient(135deg, var(--vz-c-accent) 0%, #000 100%)" [+ ", url(...)"]
 * VZB.gradient.editor( opts )  -> element; opts: { value, palette: [ { label, value, color } ], onChange( v ), doc }
 *
 * A stop's color: a palette variable or any color; its opacity below 100% is written as
 * color-mix(in srgb, COLOR N%, transparent) - palette colors work as see-through overlays too.
 * "Over the image": the gradient is the first layer above the url() image already in the value.
 */
window.VZB = window.VZB || {};

VZB.gradient = ( function () {
	'use strict';
	var __ = window.wp && wp.i18n ? wp.i18n.__ : function ( text ) {
		return text;
	};

	/** splits at the separator outside parentheses ("," or " ") */
	function split( value, sep ) {
		var out = [];
		var depth = 0;
		var cur = '';
		String( value ).split( '' ).forEach( function ( ch ) {
			if ( ch === '(' ) {
				depth++;
			} else if ( ch === ')' ) {
				depth--;
			}
			if ( ! depth && ( sep === ' ' ? /\s/.test( ch ) : ch === sep ) ) {
				if ( cur.trim() ) {
					out.push( cur.trim() );
				}
				cur = '';
				return;
			}
			cur += ch;
		} );
		if ( cur.trim() ) {
			out.push( cur.trim() );
		}
		return out;
	}

	var MIX = /^color-mix\(\s*in\s+srgb\s*,\s*(.+?)\s+(\d*\.?\d+)%\s*,\s*transparent\s*\)$/i;

	function parseStop( text ) {
		var parts = split( text, ' ' );
		var pos = '';
		if ( parts.length > 1 && /^-?\d*\.?\d+(%|px)$/.test( parts[ parts.length - 1 ] ) ) {
			pos = parts.pop();
		}
		var color = parts.join( ' ' );
		var alpha = 100;
		var m = MIX.exec( color );
		if ( m ) {
			color = m[ 1 ].trim();
			alpha = Math.round( parseFloat( m[ 2 ] ) );
		}
		return { color: color, alpha: alpha, pos: pos ? parseFloat( pos ) : null };
	}

	function parse( value ) {
		var layers = split( value || '', ',' );
		var g = null;
		var image = '';
		layers.forEach( function ( layer ) {
			var m = /^(linear|radial)-gradient\(([\s\S]*)\)$/i.exec( layer );
			if ( m && ! g ) {
				var parts = split( m[ 2 ], ',' );
				g = { type: m[ 1 ].toLowerCase(), angle: 180, shape: 'ellipse', stops: [] };
				var first = parts[ 0 ] || '';
				var deg = /^(-?\d*\.?\d+)deg$/.exec( first );
				var to = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270, 'to top right': 45, 'to right top': 45, 'to bottom right': 135, 'to right bottom': 135, 'to bottom left': 225, 'to left bottom': 225, 'to top left': 315, 'to left top': 315 };
				if ( g.type === 'linear' && ( deg || to[ first ] !== undefined ) ) {
					g.angle = deg ? parseFloat( deg[ 1 ] ) : to[ first ];
					parts.shift();
				} else if ( g.type === 'radial' && /^(circle|ellipse|closest|farthest|at )/.test( first ) ) {
					g.shape = /^circle/.test( first ) ? 'circle' : 'ellipse';
					parts.shift();
				}
				g.stops = parts.map( parseStop );
			} else if ( /^url\(/i.test( layer ) && ! image ) {
				image = layer;
			}
		} );
		if ( g ) {
			g.image = image;
		}
		return g;
	}

	/** var(--a) and var(--a, #fff) are the same palette color */
	function sameColor( a, b ) {
		var x = /^var\(\s*(--[a-z0-9_-]+)/i.exec( a || '' );
		var y = /^var\(\s*(--[a-z0-9_-]+)/i.exec( b || '' );
		return x && y ? x[ 1 ] === y[ 1 ] : a === b;
	}

	function stopColor( s ) {
		return s.alpha < 100 ? 'color-mix(in srgb, ' + s.color + ' ' + s.alpha + '%, transparent)' : s.color;
	}

	function stringify( g, withImage ) {
		var head = g.type === 'radial' ? g.shape : Math.round( g.angle ) + 'deg';
		var stops = g.stops.map( function ( s ) {
			return stopColor( s ) + ( s.pos === null || s.pos === undefined || s.pos === '' ? '' : ' ' + s.pos + '%' );
		} );
		var out = g.type + '-gradient(' + [ head ].concat( stops ).join( ', ' ) + ')';
		return withImage && g.image ? out + ', ' + g.image : out;
	}

	/** the value with palette variables replaced by their colors (the editor's page does not have the site's tokens) */
	function preview( value, palette ) {
		return String( value ).replace( /var\(\s*(--[a-z0-9_-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/gi, function ( all, name, fallback ) {
			var hit = ( palette || [] ).filter( function ( c ) {
				return c.value.indexOf( name + ')' ) > -1 || c.value.indexOf( name + ',' ) > -1;
			} )[ 0 ];
			return hit ? hit.color : ( fallback || 'transparent' );
		} );
	}

	function editor( opts ) {
		var doc = opts.doc || document;
		var palette = opts.palette || [];
		var g = parse( opts.value );
		var image = ( /url\([^)]*\)/i.exec( opts.value || '' ) || [] )[ 0 ] || '';
		if ( ! g ) {
			g = { type: 'linear', angle: 180, shape: 'ellipse', image: image, stops: [
				{ color: palette[ 0 ] ? palette[ 0 ].value : '#000000', alpha: image ? 60 : 100, pos: 0 },
				{ color: palette[ 1 ] ? palette[ 1 ].value : '#ffffff', alpha: image ? 60 : 100, pos: 100 },
			] };
		}
		var overlay = !! g.image;
		var uid = 'vzb-grad-' + Math.random().toString( 36 ).slice( 2, 7 );

		function el( tag, attrs, children ) {
			var node = doc.createElement( tag );
			Object.keys( attrs || {} ).forEach( function ( k ) {
				if ( k === 'text' ) {
					node.textContent = attrs[ k ];
				} else if ( k.slice( 0, 2 ) === 'on' ) {
					node.addEventListener( k.slice( 2 ), attrs[ k ] );
				} else if ( attrs[ k ] !== null && attrs[ k ] !== undefined && attrs[ k ] !== false ) {
					node.setAttribute( k, attrs[ k ] === true ? '' : attrs[ k ] );
				}
			} );
			( children || [] ).forEach( function ( c ) {
				if ( c ) {
					node.appendChild( c );
				}
			} );
			return node;
		}

		var box = el( 'div', { class: 'vzb-gradient', role: 'group', 'aria-label': __( 'Gradient', 'varz-builder' ) } );
		var bar = el( 'div', { class: 'vzb-gradient-preview', 'aria-hidden': 'true' } );

		function emit() {
			var v = stringify( g, overlay );
			bar.style.background = preview( stringify( g, false ), palette ) + ', repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 12px 12px';
			opts.onChange( v );
		}

		function render() {
			box.textContent = '';
			var type = el( 'select', { 'aria-label': __( 'Gradient type', 'varz-builder' ), onchange: function () {
				g.type = type.value;
				render();
				emit();
			} }, [
				el( 'option', { value: 'linear', text: __( 'Linear', 'varz-builder' ) } ),
				el( 'option', { value: 'radial', text: __( 'Radial', 'varz-builder' ) } ),
			] );
			type.value = g.type;
			var head = [ type ];
			if ( g.type === 'linear' ) {
				var angle = el( 'input', { type: 'range', min: 0, max: 360, step: 5, value: g.angle, 'aria-label': __( 'Angle', 'varz-builder' ) } );
				var deg = el( 'input', { type: 'number', min: 0, max: 360, step: 1, value: Math.round( g.angle ), class: 'vzb-gradient-num', 'aria-label': __( 'Angle in degrees', 'varz-builder' ) } );
				angle.addEventListener( 'input', function () {
					g.angle = +angle.value;
					deg.value = g.angle;
					emit();
				} );
				deg.addEventListener( 'input', function () {
					g.angle = +deg.value || 0;
					angle.value = g.angle;
					emit();
				} );
				head.push( angle, deg, el( 'span', { class: 'vzb-gradient-unit', text: '°', 'aria-hidden': 'true' } ) );
			} else {
				var shape = el( 'select', { 'aria-label': __( 'Shape', 'varz-builder' ), onchange: function () {
					g.shape = shape.value;
					emit();
				} }, [
					el( 'option', { value: 'ellipse', text: __( 'Ellipse', 'varz-builder' ) } ),
					el( 'option', { value: 'circle', text: __( 'Circle', 'varz-builder' ) } ),
				] );
				shape.value = g.shape;
				head.push( shape );
			}
			box.appendChild( el( 'div', { class: 'vzb-gradient-head' }, head ) );
			box.appendChild( bar );

			g.stops.forEach( function ( s, i ) {
				var hit = palette.filter( function ( c ) {
					return sameColor( c.value, s.color );
				} )[ 0 ];
				var known = !! hit;
				var color = el( 'select', { 'aria-label': __( 'Color', 'varz-builder' ) + ' ' + ( i + 1 ) } );
				palette.forEach( function ( c ) {
					color.appendChild( el( 'option', { value: c.value, text: c.label } ) );
				} );
				color.appendChild( el( 'option', { value: '', text: __( 'Custom color', 'varz-builder' ) } ) );
				color.value = known ? hit.value : '';
				var hex = /^#[0-9a-f]{6}$/i.test( s.color ) ? s.color : '#000000';
				var custom = el( 'input', { type: 'color', value: hex, 'aria-label': __( 'Custom color', 'varz-builder' ) + ' ' + ( i + 1 ) } );
				custom.hidden = known;
				color.addEventListener( 'change', function () {
					s.color = color.value || custom.value;
					custom.hidden = !! color.value;
					emit();
				} );
				custom.addEventListener( 'input', function () {
					s.color = custom.value;
					emit();
				} );
				var alpha = el( 'input', { type: 'number', min: 0, max: 100, step: 5, value: s.alpha, class: 'vzb-gradient-num', title: __( 'Opacity', 'varz-builder' ), 'aria-label': __( 'Opacity', 'varz-builder' ) + ' ' + ( i + 1 ) } );
				alpha.addEventListener( 'input', function () {
					s.alpha = Math.max( 0, Math.min( 100, +alpha.value || 0 ) );
					emit();
				} );
				var pos = el( 'input', { type: 'number', min: 0, max: 100, step: 1, value: s.pos === null ? '' : s.pos, placeholder: 'auto', class: 'vzb-gradient-num', title: __( 'Position', 'varz-builder' ), 'aria-label': __( 'Position', 'varz-builder' ) + ' ' + ( i + 1 ) } );
				pos.addEventListener( 'input', function () {
					s.pos = pos.value === '' ? null : +pos.value;
					emit();
				} );
				var remove = g.stops.length > 2 ? el( 'button', { type: 'button', class: 'vzb-gradient-remove', 'aria-label': __( 'Remove color', 'varz-builder' ) + ' ' + ( i + 1 ), title: __( 'Remove color', 'varz-builder' ), text: '×', onclick: function () {
					g.stops.splice( i, 1 );
					render();
					emit();
				} } ) : null;
				box.appendChild( el( 'div', { class: 'vzb-gradient-stop' }, [
					color, custom,
					el( 'label', { class: 'vzb-gradient-field', title: __( 'Opacity', 'varz-builder' ) }, [ alpha, el( 'span', { text: '%', 'aria-hidden': 'true' } ) ] ),
					el( 'label', { class: 'vzb-gradient-field', title: __( 'Position', 'varz-builder' ) }, [ el( 'span', { text: '@', 'aria-hidden': 'true' } ), pos, el( 'span', { text: '%', 'aria-hidden': 'true' } ) ] ),
					remove,
				] ) );
			} );

			var foot = [];
			if ( g.stops.length < 5 ) {
				foot.push( el( 'button', { type: 'button', class: 'vzb-gradient-add', text: __( 'Add color', 'varz-builder' ), onclick: function () {
					var last = g.stops[ g.stops.length - 1 ];
					g.stops.push( { color: last.color, alpha: last.alpha, pos: 100 } );
					render();
					emit();
				} } ) );
			}
			if ( g.image || image ) {
				g.image = g.image || image;
				var over = el( 'input', { type: 'checkbox', id: uid + '-over' } );
				over.checked = overlay;
				over.addEventListener( 'change', function () {
					overlay = over.checked;
					emit();
				} );
				foot.push( el( 'label', { class: 'vzb-gradient-over', for: uid + '-over' }, [ over, doc.createTextNode( ' ' + __( 'Over the image', 'varz-builder' ) ) ] ) );
			}
			box.appendChild( el( 'div', { class: 'vzb-gradient-foot' }, foot ) );
			bar.style.background = preview( stringify( g, false ), palette ) + ', repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 12px 12px';
		}

		render();
		return box;
	}

	return { parse: parse, stringify: stringify, editor: editor, split: split };
}() );

/* ---------- shared bits of the editors below ---------- */

VZB.valueEditors = ( function () {
	'use strict';
	var __ = window.wp && wp.i18n ? wp.i18n.__ : function ( text ) {
		return text;
	};

	function maker( doc ) {
		return function el( tag, attrs, children ) {
			var node = doc.createElement( tag );
			Object.keys( attrs || {} ).forEach( function ( k ) {
				var v = attrs[ k ];
				if ( k === 'text' ) {
					node.textContent = v;
				} else if ( k.slice( 0, 2 ) === 'on' ) {
					node.addEventListener( k.slice( 2 ), v );
				} else if ( k === 'value' ) {
					node.value = v;
				} else if ( v !== null && v !== undefined && v !== false ) {
					node.setAttribute( k, v === true ? '' : v );
				}
			} );
			( children || [] ).forEach( function ( c ) {
				if ( c ) {
					node.appendChild( typeof c === 'string' ? doc.createTextNode( c ) : c );
				}
			} );
			return node;
		};
	}

	/** a labelled number: [ label text, input, unit text ] */
	function number( el, label, val, attrs, onInput ) {
		var input = el( 'input', Object.assign( { type: 'number', class: 'vzb-gradient-num', value: val, 'aria-label': label }, attrs || {} ) );
		input.addEventListener( 'input', function () {
			onInput( input.value === '' ? null : +input.value, input );
		} );
		return el( 'label', { class: 'vzb-ve-field', title: label }, [ el( 'span', { class: 'vzb-ve-name', text: label, 'aria-hidden': 'true' } ), input, attrs && attrs[ 'data-unit' ] ? el( 'span', { text: attrs[ 'data-unit' ], 'aria-hidden': 'true' } ) : null ] );
	}

	var MIX = /^color-mix\(\s*in\s+srgb\s*,\s*(.+?)\s+(\d*\.?\d+)%\s*,\s*transparent\s*\)$/i;
	var RGBA = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+(\d*\.?\d+)(%?))?\s*\)$/i;

	/** "rgba(0,0,0,.2)" / "color-mix(...)" / "#000" -> { color, alpha 0-100 } */
	function readColor( text ) {
		var m = MIX.exec( text || '' );
		if ( m ) {
			return { color: m[ 1 ].trim(), alpha: Math.round( parseFloat( m[ 2 ] ) ) };
		}
		m = RGBA.exec( text || '' );
		if ( m ) {
			var hex = '#' + [ m[ 1 ], m[ 2 ], m[ 3 ] ].map( function ( n ) {
				return ( '0' + ( +n ).toString( 16 ) ).slice( -2 );
			} ).join( '' );
			var a = m[ 4 ] === undefined ? 100 : ( m[ 5 ] ? parseFloat( m[ 4 ] ) : parseFloat( m[ 4 ] ) * 100 );
			return { color: hex, alpha: Math.round( a ) };
		}
		return { color: text || '#000000', alpha: 100 };
	}

	/** { color, alpha } -> CSS: rgba() for a hex color, color-mix() for a variable */
	function writeColor( c ) {
		if ( c.alpha >= 100 ) {
			return c.color;
		}
		var hex = /^#([0-9a-f]{6})$/i.exec( c.color );
		if ( hex ) {
			var n = parseInt( hex[ 1 ], 16 );
			return 'rgba(' + ( n >> 16 ) + ',' + ( ( n >> 8 ) & 255 ) + ',' + ( n & 255 ) + ',' + ( Math.round( c.alpha ) / 100 ) + ')';
		}
		return 'color-mix(in srgb, ' + c.color + ' ' + c.alpha + '%, transparent)';
	}

	function sameColor( a, b ) {
		var x = /^var\(\s*(--[a-z0-9_-]+)/i.exec( a || '' );
		var y = /^var\(\s*(--[a-z0-9_-]+)/i.exec( b || '' );
		return x && y ? x[ 1 ] === y[ 1 ] : a === b;
	}

	/** palette dropdown + custom color + opacity; c = { color, alpha } is changed in place */
	function colorControl( el, palette, c, label, onChange ) {
		var hit = palette.filter( function ( p ) {
			return sameColor( p.value, c.color );
		} )[ 0 ];
		var select = el( 'select', { 'aria-label': label } );
		palette.forEach( function ( p ) {
			select.appendChild( el( 'option', { value: p.value, text: p.label } ) );
		} );
		select.appendChild( el( 'option', { value: '', text: __( 'Custom color', 'varz-builder' ) } ) );
		select.value = hit ? hit.value : '';
		var custom = el( 'input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test( c.color ) ? c.color : '#000000', 'aria-label': label + ' - ' + __( 'Custom color', 'varz-builder' ) } );
		custom.hidden = !! hit;
		select.addEventListener( 'change', function () {
			c.color = select.value || custom.value;
			custom.hidden = !! select.value;
			onChange();
		} );
		custom.addEventListener( 'input', function () {
			c.color = custom.value;
			onChange();
		} );
		var alpha = number( el, __( 'Opacity', 'varz-builder' ), c.alpha, { min: 0, max: 100, step: 5, 'data-unit': '%' }, function ( v ) {
			c.alpha = Math.max( 0, Math.min( 100, v === null ? 100 : v ) );
			onChange();
		} );
		return [ select, custom, alpha ];
	}

	/** an editor box with rows (layers / transitions) and an "Add" button */
	function rowsEditor( opts, title, items, make, renderRow, write ) {
		var el = maker( opts.doc || document );
		var box = el( 'div', { class: 'vzb-gradient vzb-ve', role: 'group', 'aria-label': title } );
		function emit() {
			opts.onChange( write( items ) );
		}
		function render() {
			box.textContent = '';
			items.forEach( function ( item, i ) {
				var row = el( 'div', { class: 'vzb-ve-row' }, renderRow( el, item, i, emit ) );
				if ( items.length > 1 ) {
					row.appendChild( el( 'button', { type: 'button', class: 'vzb-gradient-remove', title: __( 'Remove', 'varz-builder' ), 'aria-label': __( 'Remove', 'varz-builder' ) + ' ' + ( i + 1 ), text: '×', onclick: function () {
						items.splice( i, 1 );
						render();
						emit();
					} } ) );
				}
				box.appendChild( row );
			} );
			box.appendChild( el( 'div', { class: 'vzb-gradient-foot' }, [ el( 'button', { type: 'button', class: 'vzb-gradient-add', text: __( 'Add', 'varz-builder' ), onclick: function () {
				items.push( make( items[ items.length - 1 ] ) );
				render();
				emit();
			} } ) ] ) );
		}
		render();
		return box;
	}

	return { maker: maker, number: number, readColor: readColor, writeColor: writeColor, colorControl: colorControl, rowsEditor: rowsEditor, split: VZB.gradient.split };
}() );

/* ---------- box-shadow: layers of x, y, blur, spread, color, inset ---------- */

VZB.shadow = ( function () {
	'use strict';
	var __ = window.wp && wp.i18n ? wp.i18n.__ : function ( text ) {
		return text;
	};
	var E = VZB.valueEditors;
	var LEN = /^-?\d*\.?\d+(px)?$/i;

	/** layers; null when a length is not in px (em, rem ...: the editor works in px and leaves those alone) */
	function parse( value ) {
		if ( ! value || value === 'none' ) {
			return [];
		}
		var other = E.split( value, ',' ).some( function ( layer ) {
			return E.split( layer, ' ' ).some( function ( p ) {
				return /^-?\d*\.?\d+[a-z%]+$/i.test( p ) && ! /px$/i.test( p );
			} );
		} );
		if ( other ) {
			return null;
		}
		return E.split( value, ',' ).map( function ( layer ) {
			var parts = E.split( layer, ' ' );
			var out = { inset: false, x: 0, y: 0, blur: 0, spread: 0, color: '#000000', alpha: 20 };
			var nums = [];
			var color = [];
			parts.forEach( function ( p ) {
				if ( p === 'inset' ) {
					out.inset = true;
				} else if ( LEN.test( p ) ) {
					nums.push( parseFloat( p ) );
				} else {
					color.push( p );
				}
			} );
			[ 'x', 'y', 'blur', 'spread' ].forEach( function ( k, i ) {
				if ( nums[ i ] !== undefined ) {
					out[ k ] = nums[ i ];
				}
			} );
			if ( color.length ) {
				var c = E.readColor( color.join( ' ' ) );
				out.color = c.color;
				out.alpha = c.alpha;
			}
			return out;
		} );
	}

	function px( n ) {
		return n ? n + 'px' : '0';
	}

	function stringify( layers ) {
		return layers.map( function ( l ) {
			return ( l.inset ? 'inset ' : '' ) + px( l.x ) + ' ' + px( l.y ) + ' ' + px( l.blur ) + ( l.spread ? ' ' + px( l.spread ) : '' ) + ' ' + E.writeColor( l );
		} ).join( ', ' );
	}

	function editor( opts ) {
		var layers = parse( opts.value );
		if ( ! layers ) {
			var el = E.maker( opts.doc || document );
			return el( 'div', { class: 'vzb-gradient vzb-ve', role: 'group', 'aria-label': __( 'Shadow', 'varz-builder' ) }, [
				el( 'p', { class: 'vzb-ve-note', text: __( 'This shadow uses units other than px (em, rem ...). The shadow editor works in px - change it in the field, or clear the field to start a new shadow here.', 'varz-builder' ) } ),
			] );
		}
		if ( ! layers.length ) {
			layers = [ { inset: false, x: 0, y: 8, blur: 24, spread: 0, color: '#000000', alpha: 15 } ];
		}
		var palette = opts.palette || [];
		return E.rowsEditor( opts, __( 'Shadow', 'varz-builder' ), layers, function ( last ) {
			return Object.assign( {}, last );
		}, function ( el, l, i, emit ) {
			var n = function ( key, label, attrs ) {
				return E.number( el, label, l[ key ], Object.assign( { step: 1, 'data-unit': 'px' }, attrs || {} ), function ( v ) {
					l[ key ] = v || 0;
					emit();
				} );
			};
			var inset = el( 'input', { type: 'checkbox' } );
			inset.checked = l.inset;
			inset.addEventListener( 'change', function () {
				l.inset = inset.checked;
				emit();
			} );
			return [
				n( 'x', 'X' ), n( 'y', 'Y' ), n( 'blur', __( 'Blur', 'varz-builder' ), { min: 0 } ), n( 'spread', __( 'Spread', 'varz-builder' ) ),
			].concat( E.colorControl( el, palette, l, __( 'Shadow color', 'varz-builder' ) + ' ' + ( i + 1 ), emit ), [
				el( 'label', { class: 'vzb-ve-field' }, [ inset, ' ' + __( 'Inside', 'varz-builder' ) ] ),
			] );
		}, stringify );
	}

	return { parse: parse, stringify: stringify, editor: editor };
}() );

/* ---------- transform: move, scale, rotate (other functions are kept) ---------- */

VZB.transform = ( function () {
	'use strict';
	var __ = window.wp && wp.i18n ? wp.i18n.__ : function ( text ) {
		return text;
	};
	var E = VZB.valueEditors;

	function parse( value ) {
		var t = { x: 0, y: 0, scale: 1, rotate: 0, other: [] };
		if ( ! value || value === 'none' ) {
			return t;
		}
		( String( value ).match( /[a-z0-9]+\([^)]*\)/gi ) || [] ).forEach( function ( fn ) {
			var m = /^([a-z0-9]+)\(([^)]*)\)$/i.exec( fn );
			var name = m[ 1 ];
			var args = m[ 2 ].split( ',' ).map( function ( a ) {
				return a.trim();
			} );
			var plain = function ( a ) {
				return /^-?\d*\.?\d+(px|deg)?$/.test( a || '0' );
			};
			if ( name === 'translateX' && plain( args[ 0 ] ) ) {
				t.x = parseFloat( args[ 0 ] );
			} else if ( name === 'translateY' && plain( args[ 0 ] ) ) {
				t.y = parseFloat( args[ 0 ] );
			} else if ( name === 'translate' && plain( args[ 0 ] ) && plain( args[ 1 ] ) ) {
				t.x = parseFloat( args[ 0 ] );
				t.y = parseFloat( args[ 1 ] || 0 );
			} else if ( name === 'scale' && args.length === 1 && /^\d*\.?\d+$/.test( args[ 0 ] ) ) {
				t.scale = parseFloat( args[ 0 ] );
			} else if ( name === 'rotate' && /^-?\d*\.?\d+deg$/.test( args[ 0 ] ) ) {
				t.rotate = parseFloat( args[ 0 ] );
			} else {
				t.other.push( fn );
			}
		} );
		return t;
	}

	function stringify( t ) {
		var out = [];
		if ( t.x || t.y ) {
			out.push( t.x && t.y ? 'translate(' + t.x + 'px, ' + t.y + 'px)' : ( t.x ? 'translateX(' + t.x + 'px)' : 'translateY(' + t.y + 'px)' ) );
		}
		if ( t.scale !== 1 ) {
			out.push( 'scale(' + t.scale + ')' );
		}
		if ( t.rotate ) {
			out.push( 'rotate(' + t.rotate + 'deg)' );
		}
		return out.concat( t.other ).join( ' ' );
	}

	function editor( opts ) {
		var el = E.maker( opts.doc || document );
		var t = parse( opts.value );
		var box = el( 'div', { class: 'vzb-gradient vzb-ve', role: 'group', 'aria-label': __( 'Transform', 'varz-builder' ) } );
		var emit = function () {
			opts.onChange( stringify( t ) );
		};
		[
			[ 'x', __( 'Move X', 'varz-builder' ), -200, 200, 1, 'px' ],
			[ 'y', __( 'Move Y', 'varz-builder' ), -200, 200, 1, 'px' ],
			[ 'scale', __( 'Scale', 'varz-builder' ), 0, 2, 0.01, '×' ],
			[ 'rotate', __( 'Rotate', 'varz-builder' ), -180, 180, 1, '°' ],
		].forEach( function ( f ) {
			var range = el( 'input', { type: 'range', min: f[ 2 ], max: f[ 3 ], step: f[ 4 ], value: t[ f[ 0 ] ], 'aria-label': f[ 1 ] } );
			var num = E.number( el, f[ 1 ], t[ f[ 0 ] ], { step: f[ 4 ], 'data-unit': f[ 5 ] }, function ( v ) {
				t[ f[ 0 ] ] = v === null ? ( f[ 0 ] === 'scale' ? 1 : 0 ) : v;
				range.value = t[ f[ 0 ] ];
				emit();
			} );
			range.addEventListener( 'input', function () {
				t[ f[ 0 ] ] = +range.value;
				num.querySelector( 'input' ).value = range.value;
				emit();
			} );
			box.appendChild( el( 'div', { class: 'vzb-ve-row vzb-ve-slider' }, [ num, range ] ) );
		} );
		if ( t.other.length ) {
			box.appendChild( el( 'p', { class: 'vzb-ve-note', text: __( 'Kept as written:', 'varz-builder' ) + ' ' + t.other.join( ' ' ) } ) );
		}
		return box;
	}

	return { parse: parse, stringify: stringify, editor: editor };
}() );

/* ---------- transition: property, duration, easing, delay per row ---------- */

VZB.transition = ( function () {
	'use strict';
	var __ = window.wp && wp.i18n ? wp.i18n.__ : function ( text ) {
		return text;
	};
	var E = VZB.valueEditors;
	var PROPS = [ 'all', 'opacity', 'transform', 'color', 'background-color', 'border-color', 'box-shadow', 'width', 'height', 'max-height', 'visibility', 'filter' ];
	var EASE = [ 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear', 'cubic-bezier(.2,.8,.2,1)', 'cubic-bezier(.34,1.56,.64,1)' ];
	var EASE_NAMES = { 'cubic-bezier(.2,.8,.2,1)': __( 'Smooth', 'varz-builder' ), 'cubic-bezier(.34,1.56,.64,1)': __( 'Bounce', 'varz-builder' ) };

	function ms( text ) {
		var m = /^(\d*\.?\d+)(m?s)$/.exec( text );
		return m ? Math.round( parseFloat( m[ 1 ] ) * ( m[ 2 ] === 's' ? 1000 : 1 ) ) : null;
	}

	function sec( n ) {
		return ( n / 1000 ).toString().replace( /^0\./, '.' ) + 's';
	}

	function parse( value ) {
		if ( ! value || value === 'none' ) {
			return [];
		}
		return E.split( value, ',' ).map( function ( part ) {
			var t = { prop: 'all', dur: 200, ease: 'ease', delay: 0 };
			var times = 0;
			E.split( part, ' ' ).forEach( function ( p ) {
				var n = ms( p );
				if ( n !== null ) {
					t[ times++ ? 'delay' : 'dur' ] = n;
				} else if ( /^(ease|linear|step|cubic-bezier)/.test( p ) ) {
					t.ease = p.replace( /\s+/g, '' ).replace( /0\./g, '.' );
				} else {
					t.prop = p;
				}
			} );
			return t;
		} );
	}

	function stringify( list ) {
		return list.map( function ( t ) {
			return t.prop + ' ' + sec( t.dur ) + ( t.ease !== 'ease' || t.delay ? ' ' + t.ease : '' ) + ( t.delay ? ' ' + sec( t.delay ) : '' );
		} ).join( ', ' );
	}

	function editor( opts ) {
		var list = parse( opts.value );
		if ( ! list.length ) {
			list = [ { prop: 'all', dur: 200, ease: 'ease', delay: 0 } ];
		}
		return E.rowsEditor( opts, __( 'Transition', 'varz-builder' ), list, function () {
			return { prop: 'opacity', dur: 200, ease: 'ease', delay: 0 };
		}, function ( el, t, i, emit ) {
			var prop = el( 'select', { 'aria-label': __( 'Property', 'varz-builder' ) + ' ' + ( i + 1 ) } );
			PROPS.concat( PROPS.indexOf( t.prop ) < 0 ? [ t.prop ] : [] ).forEach( function ( p ) {
				prop.appendChild( el( 'option', { value: p, text: p === 'all' ? __( 'Everything', 'varz-builder' ) : p.replace( /-/g, ' ' ) } ) );
			} );
			prop.value = t.prop;
			prop.addEventListener( 'change', function () {
				t.prop = prop.value;
				emit();
			} );
			var ease = el( 'select', { 'aria-label': __( 'Easing', 'varz-builder' ) + ' ' + ( i + 1 ) } );
			EASE.concat( EASE.indexOf( t.ease ) < 0 ? [ t.ease ] : [] ).forEach( function ( e ) {
				ease.appendChild( el( 'option', { value: e, text: EASE_NAMES[ e ] || e } ) );
			} );
			ease.value = t.ease;
			ease.addEventListener( 'change', function () {
				t.ease = ease.value;
				emit();
			} );
			return [
				prop,
				E.number( el, __( 'Duration', 'varz-builder' ), t.dur, { min: 0, step: 50, 'data-unit': 'ms' }, function ( v ) {
					t.dur = v || 0;
					emit();
				} ),
				ease,
				E.number( el, __( 'Delay', 'varz-builder' ), t.delay, { min: 0, step: 50, 'data-unit': 'ms' }, function ( v ) {
					t.delay = v || 0;
					emit();
				} ),
			];
		}, stringify );
	}

	return { parse: parse, stringify: stringify, editor: editor };
}() );
