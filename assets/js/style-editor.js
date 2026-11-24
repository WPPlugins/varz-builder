/**
 * VARZ style editor - the same editor as the VARZ theme's Customizer (themes/varz/assets/js/customize-controls.js),
 * shipped with the plugin too: a theme cannot depend on a plugin. Keep both copies in step - the plugin's copy
 * also has the "sides" field type (padding / margin per side) and the gradient button of image fields
 * (assets/js/value-editors.js); the theme's copy does not use them yet.
 *
 * Fields per breakpoint: Desktop edits the base keys ("p"), G X L M S their breakpoint keys ("p-m"). Empty
 * fields inherit from wider screens. Hover (state) keys have no breakpoints.
 *
 * VZB.createStyleEditor( cfg, deviceBus ) -> init( root, onChange ): root has data-fields (field list) and
 * data-value (style map); root.varzValue is the current map. deviceBus = { get(), set( device ), bind( fn ) }
 * shares the chosen breakpoint between all editors on the page.
 */
window.VZB = window.VZB || {};

VZB.createStyleEditor = function ( cfg, api ) {
	'use strict';
	if ( ! cfg ) {
		return function () {};
	}
	var bps = cfg.breakpoints || [];
	var t = cfg.i18n || {};

	function el( tag, attrs, children ) {
		var node = document.createElement( tag );
		Object.keys( attrs || {} ).forEach( function ( k ) {
			if ( k === 'text' ) {
				node.textContent = attrs[ k ];
			} else if ( k === 'className' ) {
				node.className = attrs[ k ];
			} else {
				node.setAttribute( k, attrs[ k ] );
			}
		} );
		( children || [] ).forEach( function ( c ) {
			if ( c ) {
				node.appendChild( c );
			}
		} );
		return node;
	}

	function deviceLabel( device ) {
		if ( device === 'desktop' ) {
			return t.desktop + ' (' + t.all + ')';
		}
		return device.toUpperCase() + ' (' + String( t.upTo ).replace( '%s', cfg.widths[ device ] ) + ')';
	}

	var uid = 0;

	// "dashicons-…" icon font, "line:dashed" border preview, "shadow:2" shadow preview, "pos:left top" position, "text:Ab" sample
	function icon( spec ) {
		if ( ! spec ) {
			return null;
		}
		if ( spec.indexOf( 'line:' ) === 0 ) {
			var line = el( 'span', { className: 'varz-choice-icon varz-choice-line', 'aria-hidden': 'true' } );
			line.style.borderTopStyle = spec.slice( 5 );
			return line;
		}
		if ( spec.indexOf( 'text:' ) === 0 ) {
			// a short text sample as the icon ("text:Ab"), the name stays in the tooltip
			return el( 'span', { className: 'varz-choice-icon varz-choice-sample', 'aria-hidden': 'true', text: spec.slice( 5 ) } );
		}
		if ( spec.indexOf( 'pos:' ) === 0 ) {
			// a frame with a dot at the position: "pos:left top", "pos:center"
			var words = spec.slice( 4 ).split( ' ' );
			var frame = el( 'span', { className: 'varz-choice-icon varz-choice-pos', 'aria-hidden': 'true' }, [ el( 'span', {} ) ] );
			frame.style.justifyContent = words.indexOf( 'left' ) > -1 ? 'flex-start' : ( words.indexOf( 'right' ) > -1 ? 'flex-end' : 'center' );
			frame.style.alignItems = words.indexOf( 'top' ) > -1 ? 'flex-start' : ( words.indexOf( 'bottom' ) > -1 ? 'flex-end' : 'center' );
			return frame;
		}
		if ( spec.indexOf( 'shadow:' ) === 0 ) {
			// a small card with the shadow size: 0 none, 1 S, 2 M, 3 L
			return el( 'span', { className: 'varz-choice-icon varz-choice-shadow is-shadow-' + spec.slice( 7 ), 'aria-hidden': 'true' } );
		}
		return el( 'span', { className: 'varz-choice-icon dashicons ' + spec, 'aria-hidden': 'true' } );
	}

	/** "a b c d" shorthand -> [ top, right, bottom, left ]; null when it is not 1-4 values */
	function sideParts( value ) {
		var parts = String( value || '' ).trim().split( /\s+(?![^(]*\))/ ).filter( Boolean );
		if ( ! parts.length ) {
			return [ '', '', '', '' ];
		}
		if ( parts.length > 4 ) {
			return null;
		}
		return [ parts[ 0 ], parts[ 1 ] || parts[ 0 ], parts[ 2 ] || parts[ 0 ], parts[ 3 ] || parts[ 1 ] || parts[ 0 ] ];
	}

	/** [ top, right, bottom, left ] -> the shortest shorthand */
	function sidesValue( v ) {
		if ( v[ 0 ] === v[ 1 ] && v[ 1 ] === v[ 2 ] && v[ 2 ] === v[ 3 ] ) {
			return v[ 0 ];
		}
		if ( v[ 0 ] === v[ 2 ] && v[ 1 ] === v[ 3 ] ) {
			return v[ 0 ] + ' ' + v[ 1 ];
		}
		if ( v[ 1 ] === v[ 3 ] ) {
			return v[ 0 ] + ' ' + v[ 1 ] + ' ' + v[ 2 ];
		}
		return v.join( ' ' );
	}

	var LINK_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';

	function parseDim( value, units ) {
		var m = /^(-?\d*\.?\d+)(px|em|rem|%|vw|vh)?$/.exec( String( value || '' ).trim() );
		return m ? { n: m[ 1 ], u: m[ 2 ] || units[ 0 ] } : { n: '', u: units[ 0 ] };
	}

	return function ( root, onChange ) {
		if ( ! root || root.varzEditor ) {
			return;
		}
		root.varzEditor = true;
		var fields = JSON.parse( root.getAttribute( 'data-fields' ) || '[]' );
		var value = JSON.parse( root.getAttribute( 'data-value' ) || '{}' );
		value = value && ! Array.isArray( value ) ? value : {};
		root.varzValue = value;
		var device = 'desktop';

		function keyFor( field ) {
			return field.state || device === 'desktop' ? field.key : field.key + '-' + device;
		}

		// value the current device inherits: desktop, then wider breakpoints
		function inherited( field ) {
			if ( field.state || device === 'desktop' ) {
				return '';
			}
			var out = value[ field.key ] || '';
			for ( var i = 0; i < bps.length && bps[ i ] !== device; i++ ) {
				if ( value[ field.key + '-' + bps[ i ] ] ) {
					out = value[ field.key + '-' + bps[ i ] ];
				}
			}
			return out;
		}

		function set( field, val ) {
			var key = keyFor( field );
			if ( val === '' || val === null || val === undefined ) {
				delete value[ key ];
			} else {
				value[ key ] = val;
			}
			root.varzValue = value;
			marks();
			onChange( value );
		}

		// dot on labels of fields with breakpoint values
		function marks() {
			root.querySelectorAll( '.varz-style-row' ).forEach( function ( row ) {
				var key = row.getAttribute( 'data-key' );
				var used = bps.filter( function ( bp ) {
					return value[ key + '-' + bp ];
				} );
				var dot = row.querySelector( '.varz-style-dot' );
				dot.hidden = ! used.length;
				dot.title = t.hasBp + ' ' + used.join( ', ' ).toUpperCase();
			} );
		}

		function input( field ) {
			var current = value[ keyFor( field ) ] || '';
			var inh = inherited( field );
			var wrap = el( 'div', { className: 'varz-style-input' } );
			// more than 4 values: a plain text field
			if ( field.type === 'sides' && ! sideParts( current ) ) {
				field = Object.assign( {}, field, { type: 'text' } );
			}

			if ( field.type === 'select' && field.buttons ) {
				// radio button group; clicking the checked button again clears it (back to default / inherit)
				var keys = Object.keys( field.choices ).filter( function ( k ) {
					return k !== '';
				} );
				var iconOnly = keys.every( function ( k ) {
					return field.icons[ k ];
				} );
				var group = el( 'div', { className: 'varz-choice' + ( iconOnly ? ' has-icons is-icon-only' : '' ), role: 'radiogroup', 'aria-label': field.label } );
				group.style.setProperty( '--varz-choice-cols', field.buttons );
				var name = 'varz-style-' + ( ++uid ) + '-' + field.key;
				Object.keys( field.choices ).forEach( function ( k ) {
					if ( k === '' ) {
						return;
					}
					var radio = el( 'input', { type: 'radio', name: name, value: k } );
					radio.checked = current === k;
					var button = el( 'span', { className: 'varz-choice-button' }, [ icon( field.icons[ k ] ), el( 'span', { className: 'varz-choice-text', text: field.choices[ k ] } ) ] );
					var item = el( 'label', { className: 'varz-choice-item' + ( ! current && inh === k ? ' is-inherited' : '' ), title: field.choices[ k ] }, [ radio, button ] );
					radio.addEventListener( 'click', function () {
						if ( value[ keyFor( field ) ] === k ) {
							radio.checked = false;
							set( field, '' );
						} else {
							set( field, k );
						}
					} );
					group.appendChild( item );
				} );
				wrap.appendChild( group );
			} else if ( field.type === 'select' ) {
				var select = el( 'select', { 'aria-label': field.label } );
				Object.keys( field.choices ).forEach( function ( k ) {
					var label = field.choices[ k ];
					if ( k === '' && inh ) {
						label = t.inherit + ': ' + ( field.choices[ inh ] || inh );
					}
					select.appendChild( el( 'option', { value: k, text: label } ) );
				} );
				select.value = current;
				select.addEventListener( 'change', function () {
					set( field, select.value );
				} );
				wrap.appendChild( select );
			} else if ( field.type === 'sides' ) {
				// top, right, bottom, left - the "linked" button writes one value to all four
				wrap.className += ' is-sides';
				var names = [ t.top || 'Top', t.right || 'Right', t.bottom || 'Bottom', t.left || 'Left' ];
				var glyphs = [ '↑', '→', '↓', '←' ];
				var parts = sideParts( current );
				var inhParts = sideParts( inh ) || [ '', '', '', '' ];
				var linked = !! parts[ 0 ] && parts.every( function ( x ) {
					return x === parts[ 0 ];
				} );
				var boxes = names.map( function ( n, i ) {
					var b = el( 'input', { type: 'text', 'aria-label': field.label + ' - ' + n, title: n, placeholder: inhParts[ i ] || field.placeholderSide || '' } );
					b.value = parts[ i ];
					return b;
				} );
				var write = function () {
					var v = boxes.map( function ( b ) {
						return b.value.trim();
					} );
					if ( v.every( function ( x ) {
						return ! x;
					} ) ) {
						set( field, '' );
						return;
					}
					set( field, sidesValue( v.map( function ( x ) {
						return x || '0';
					} ) ) );
				};
				boxes.forEach( function ( b ) {
					b.addEventListener( 'input', function () {
						if ( linked ) {
							boxes.forEach( function ( o ) {
								if ( o !== b ) {
									o.value = b.value;
								}
							} );
						}
						write();
					} );
					// a bare number is pixels
					b.addEventListener( 'change', function () {
						boxes.forEach( function ( o ) {
							if ( /^-?\d*\.?\d+$/.test( o.value.trim() ) && +o.value !== 0 ) {
								o.value = o.value.trim() + 'px';
							}
						} );
						write();
					} );
				} );
				var link = el( 'button', { type: 'button', className: 'varz-style-link', title: t.link || 'Same on all sides', 'aria-label': field.label + ' - ' + ( t.link || 'Same on all sides' ), 'aria-pressed': linked ? 'true' : 'false' } );
				link.innerHTML = LINK_ICON;
				link.addEventListener( 'click', function () {
					linked = ! linked;
					link.setAttribute( 'aria-pressed', linked ? 'true' : 'false' );
					if ( linked ) {
						boxes.forEach( function ( o ) {
							o.value = boxes[ 0 ].value;
						} );
						write();
					}
				} );
				boxes.forEach( function ( b, i ) {
					wrap.appendChild( el( 'span', { className: 'varz-sides-box' }, [ el( 'span', { className: 'varz-sides-glyph', 'aria-hidden': 'true', text: glyphs[ i ] } ), b ] ) );
				} );
				wrap.appendChild( link );
			} else if ( field.type === 'dimension' ) {
				var d = parseDim( current, field.units );
				var number = el( 'input', { type: 'number', step: 'any', placeholder: inh || '', 'aria-label': field.label } );
				number.value = d.n;
				var unit = el( 'select', { className: 'varz-style-unit', 'aria-label': field.label + ' - ' + ( t.unit || 'unit' ) } );
				field.units.forEach( function ( u ) {
					unit.appendChild( el( 'option', { value: u, text: u } ) );
				} );
				unit.value = d.u;
				var commit = function () {
					set( field, number.value === '' ? '' : number.value + unit.value );
				};
				number.addEventListener( 'input', commit );
				unit.addEventListener( 'change', function () {
					if ( number.value !== '' ) {
						commit();
					}
				} );
				wrap.appendChild( number );
				wrap.appendChild( unit );
			} else if ( field.type === 'color' ) {
				wrap.className += ' is-color';
				var swatches = el( 'span', { className: 'varz-style-swatches' } );
				var picker = el( 'input', { type: 'color', title: t.custom, 'aria-label': field.label + ' - ' + t.custom } );
				var clear = el( 'button', { type: 'button', className: 'varz-style-clear', title: t.clear, 'aria-label': field.label + ' - ' + t.clear, text: '×' } );
				var paint = function () {
					var v = value[ keyFor( field ) ] || '';
					swatches.querySelectorAll( 'button' ).forEach( function ( b ) {
						b.classList.toggle( 'is-active', b.getAttribute( 'data-value' ) === v );
						b.classList.toggle( 'is-inherited', ! v && b.getAttribute( 'data-value' ) === inh );
						b.setAttribute( 'aria-pressed', b.getAttribute( 'data-value' ) === v ? 'true' : 'false' );
					} );
					picker.classList.toggle( 'is-active', /^#/.test( v ) );
					if ( /^#[0-9a-f]{6}$/i.test( v ) ) {
						picker.value = v;
					}
					clear.hidden = ! v;
				};
				( cfg.palette || [] ).forEach( function ( c ) {
					var b = el( 'button', { type: 'button', 'data-value': c.value, title: c.label, 'aria-label': field.label + ' - ' + c.label } );
					b.style.background = c.color;
					b.addEventListener( 'click', function () {
						set( field, value[ keyFor( field ) ] === c.value ? '' : c.value );
						paint();
					} );
					swatches.appendChild( b );
				} );
				picker.addEventListener( 'input', function () {
					set( field, picker.value );
					paint();
				} );
				clear.addEventListener( 'click', function () {
					set( field, '' );
					paint();
				} );
				wrap.appendChild( swatches );
				wrap.appendChild( picker );
				wrap.appendChild( clear );
				paint();
			} else if ( field.type === 'image' ) {
				// background image: "url(…)" from the Media Library (or typed)
				wrap.className += ' is-image';
				var image = el( 'input', { type: 'text', placeholder: inh || 'url(…)', 'aria-label': field.label } );
				image.value = current;
				image.addEventListener( 'input', function () {
					set( field, image.value.trim() );
				} );
				wrap.appendChild( image );
				if ( window.wp && window.wp.media ) {
					var choose = el( 'button', { type: 'button', className: 'button varz-style-choose', text: t.choose || 'Choose' } );
					choose.addEventListener( 'click', function () {
						var frame = window.wp.media( { library: { type: 'image' }, multiple: false } );
						frame.on( 'select', function () {
							var url = frame.state().get( 'selection' ).first().get( 'url' );
							image.value = 'url(' + String( url ).replace( /[()\s'"]/g, function ( c ) {
								return '%' + c.charCodeAt( 0 ).toString( 16 ).toUpperCase();
							} ) + ')';
							set( field, image.value );
						} );
						frame.open();
					} );
					wrap.appendChild( choose );
				}
				// a gradient (over the image, or instead of it): the shared gradient editor under the field
				if ( window.VZB && VZB.gradient ) {
					var gradientBox = null;
					var gradient = el( 'button', { type: 'button', className: 'button varz-style-gradient', 'aria-expanded': 'false', text: t.gradient || 'Gradient' } );
					gradient.addEventListener( 'click', function () {
						if ( gradientBox ) {
							gradientBox.remove();
							gradientBox = null;
							gradient.setAttribute( 'aria-expanded', 'false' );
							return;
						}
						gradientBox = VZB.gradient.editor( { value: image.value, palette: cfg.palette || [], onChange: function ( v ) {
							image.value = v;
							set( field, v );
						} } );
						wrap.appendChild( gradientBox );
						gradient.setAttribute( 'aria-expanded', 'true' );
					} );
					wrap.appendChild( gradient );
				}
			} else {
				var text = el( 'input', { type: 'text', placeholder: inh || field.placeholder || '', 'aria-label': field.label } );
				text.value = current;
				text.addEventListener( 'input', function () {
					set( field, text.value.trim() );
				} );
				wrap.appendChild( text );
			}
			return wrap;
		}

		function render() {
			root.textContent = '';
			var devices = el( 'span', { className: 'varz-responsive-devices' } );
			[ 'desktop' ].concat( bps ).forEach( function ( dev ) {
				var tip = ( cfg.deviceTips || {} )[ dev ] || deviceLabel( dev );
				var b = el( 'button', {
					type: 'button',
					'data-device': dev,
					'data-tip': tip,
					'aria-label': tip,
					'aria-pressed': dev === device ? 'true' : 'false',
					className: dev === device ? 'is-active' : '',
				} );
				// static SVG markup from the theme (varz_device_icon())
				b.innerHTML = ( cfg.deviceIcons || {} )[ dev ] || dev.toUpperCase();
				b.addEventListener( 'click', function () {
					if ( api.previewedDevice ) {
						api.previewedDevice.set( dev );
					} else {
						device = dev;
						render();
					}
				} );
				devices.appendChild( b );
			} );
			var reset = el( 'button', { type: 'button', className: 'button-link varz-style-reset', text: t.reset } );
			reset.addEventListener( 'click', function () {
				Object.keys( value ).forEach( function ( k ) {
					delete value[ k ];
				} );
				root.varzValue = value;
				onChange( value );
				render();
			} );
			root.appendChild( el( 'div', { className: 'varz-style-head' }, [
				el( 'span', { className: 'varz-style-device', text: t.editing + ': ' + deviceLabel( device ) } ),
				devices,
			] ) );

			var groups = {};
			fields.forEach( function ( field ) {
				if ( ! groups[ field.group ] ) {
					groups[ field.group ] = el( 'div', { className: 'varz-style-group' }, [
						el( 'div', { className: 'varz-style-group-title', text: ( cfg.groups || {} )[ field.group ] || field.group } ),
					] );
					root.appendChild( groups[ field.group ] );
				}
				var label = el( 'span', { className: 'varz-style-label' }, [
					document.createTextNode( field.label ),
					el( 'span', { className: 'varz-style-dot', 'aria-hidden': 'true' } ),
				] );
				if ( field.state ) {
					label.title = t.hoverAll;
				}
				groups[ field.group ].appendChild( el( 'div', { className: 'varz-style-row' + ( field.state ? ' is-state' : '' ) + ( field.type === 'color' ? ' is-color-row' : '' ) + ( field.type === 'sides' || field.type === 'image' ? ' is-color-row is-wide-row' : '' ), 'data-key': field.key }, [ label, input( field ) ] ) );
			} );
			root.appendChild( reset );
			marks();
		}

		function follow( dev ) {
			dev = dev === 'desktop' || bps.indexOf( dev ) > -1 ? dev : 'desktop';
			if ( dev !== device ) {
				device = dev;
				render();
			}
		}

		render();
		var bind = function () {
			api.previewedDevice.bind( follow );
			follow( api.previewedDevice.get() );
			// panels come and go (block sidebar): stop following the shared device when removed
			root.varzUnbind = function () {
				if ( api.previewedDevice.unbind ) {
					api.previewedDevice.unbind( follow );
				}
			};
		};
		if ( api.previewedDevice ) {
			bind();
		} else {
			api.bind( 'ready', bind );
		}
	};
};

/** One breakpoint choice shared by all style editors on the page */
VZB.styleDevice = ( function () {
	var current = 'desktop';
	var listeners = [];
	return {
		get: function () {
			return current;
		},
		set: function ( device ) {
			if ( device === current ) {
				return;
			}
			current = device;
			listeners.slice().forEach( function ( fn ) {
				fn( device );
			} );
		},
		bind: function ( fn ) {
			listeners.push( fn );
		},
		unbind: function ( fn ) {
			listeners = listeners.filter( function ( l ) {
				return l !== fn;
			} );
		},
	};
}() );
