/**
 * An icon inside a link or button: one <span data-vz-icon="name" aria-hidden="true"> child with an inline SVG,
 * before or after the text - or alone, the text then moves to aria-label (icon only).
 * Shared by the builder (Element panel) and the VARZ button block, so both write the same markup.
 * Works on plain VARZ names (--d); callers convert to the site's form (VZB.vars) where needed.
 */
window.VZB = window.VZB || {};

VZB.buttonIcon = ( function () {
	var SA = VZB.styleAttr;
	// the theme patterns' arrow: moves a little while the link is hovered
	var NUDGE = { '--tr': 'transform .2s ease', '--p-hov-tf': 'translateX(3px)' };

	function find( a ) {
		return Array.prototype.find.call( a.children, function ( c ) {
			return c.hasAttribute( 'data-vz-icon' );
		} ) || null;
	}

	/** any content besides the icon: text or other elements */
	function hasText( nodes, icon ) {
		return nodes.some( function ( n ) {
			return n !== icon && ( n.nodeType === 1 || ( n.nodeType === 3 && n.textContent.trim() ) );
		} );
	}

	/** @return {{name: string, pos: string, nudge: boolean}} pos: '' | before | after | only */
	function read( a ) {
		var icon = find( a );
		if ( ! icon ) {
			return { name: '', pos: '', nudge: false };
		}
		var nodes = Array.prototype.slice.call( a.childNodes );
		var pos = 'after';
		if ( ! hasText( nodes, icon ) ) {
			pos = 'only';
		} else if ( ! hasText( nodes.slice( 0, nodes.indexOf( icon ) ), icon ) ) {
			pos = 'before';
		}
		return { name: icon.getAttribute( 'data-vz-icon' ) || '', pos: pos, nudge: SA.read( icon )[ '--p-hov-tf' ] === NUDGE[ '--p-hov-tf' ] };
	}

	/** icon only -> text again: the screen reader name becomes the text */
	function restoreText( a ) {
		var text = a.getAttribute( 'aria-label' ) || '';
		a.removeAttribute( 'aria-label' );
		if ( text ) {
			a.append( a.ownerDocument.createTextNode( text ) );
		}
	}

	/**
	 * @param {Element} a    link or button
	 * @param {Object}  opts { name, svg, pos: '' (no icon) | before | after | only, nudge: boolean }
	 */
	function apply( a, opts ) {
		var doc = a.ownerDocument;
		var icon = find( a );
		var was = read( a ).pos;
		if ( ! opts.name || ! opts.pos ) {
			if ( icon ) {
				icon.remove();
			}
			if ( was === 'only' ) {
				restoreText( a );
			}
			return;
		}
		if ( ! icon ) {
			icon = doc.createElement( 'span' );
			icon.setAttribute( 'data-vz-icon', opts.name );
			icon.setAttribute( 'aria-hidden', 'true' );
			icon.setAttribute( 'style', '--d:inline-flex;' );
		}
		if ( icon.getAttribute( 'data-vz-icon' ) !== opts.name || ! icon.querySelector( 'svg' ) ) {
			icon.setAttribute( 'data-vz-icon', opts.name );
			icon.innerHTML = opts.svg || '';
		}
		SA.write( icon, opts.nudge && opts.pos === 'after' ? NUDGE : { '--tr': '', '--p-hov-tf': '' } );

		if ( opts.pos === 'only' && was !== 'only' ) {
			var label = '';
			Array.prototype.slice.call( a.childNodes ).forEach( function ( n ) {
				if ( n !== icon ) {
					label += n.textContent;
					n.remove();
				}
			} );
			label = label.trim().replace( /\s+/g, ' ' );
			if ( label ) {
				a.setAttribute( 'aria-label', label );
			}
		} else if ( opts.pos !== 'only' && was === 'only' ) {
			icon.remove();
			restoreText( a );
		}
		if ( opts.pos === 'before' ) {
			a.prepend( icon );
		} else {
			a.append( icon );
		}

		// the link lines up text and icon - unless its style has a say already (button tokens do)
		var style = SA.read( a );
		var add = {};
		var display = style[ '--d' ] || 'inline';
		if ( /^inline(-block)?$/.test( display ) ) {
			add[ '--d' ] = 'inline-flex';
		} else if ( display === 'block' ) {
			add[ '--d' ] = 'flex';
		}
		if ( ! style[ '--ai' ] ) {
			add[ '--ai' ] = 'center';
		}
		if ( ! style[ '--g' ] ) {
			add[ '--g' ] = '.5em';
		}
		SA.write( a, add );
	}

	return { find: find, read: read, apply: apply };
}() );
