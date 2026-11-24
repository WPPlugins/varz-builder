/**
 * VARZ markup <-> VARZ blocks.
 *
 * The builder and the VARZ blocks write the same markup, so a page can move between the two editors:
 * - htmlToBlocks( html ): builder markup -> VARZ blocks (section, container, grid / column, buttons /
 *   button, heading, text, image (+ lightbox), tabs, accordion, slider / slide, gallery). An element becomes a block only when the block
 *   saves exactly the same markup (checked by serializing it again); everything else is kept as is in a
 *   "VARZ content" block (still edited with the builder) - nothing is lost or changed.
 * - Other blocks (core paragraph, embeds ...) opened in the builder are marked with comments
 *   <!--vzb-block:N--> ... <!--/vzb-block:N--> (includes/content.php); left unchanged, the original
 *   block comes back on save (raw[ N ]), edited in the builder it becomes VARZ markup.
 */
window.VZB = window.VZB || {};

VZB.convert = ( function () {
	var MARK = /^\s*(\/?)vzb-block:(\d+)\s*$/;
	var CONTAINER_TAGS = [ 'section', 'header', 'footer', 'aside', 'main', 'article' ];
	// whitespace between these children is formatting only
	var PHRASING = /^(P|H[1-6]|A|SPAN|BUTTON|STRONG|EM|B|I|SMALL|CODE|PRE|LABEL|LI|DT|DD|FIGCAPTION|TD|TH|SUMMARY|MARK|SUB|SUP|S|U|Q|CITE|ABBR|TIME)$/;

	function create( name, attributes, inner ) {
		return wp.blocks.createBlock( name, attributes || {}, inner || [] );
	}

	/* ---------- comparing markup ---------- */

	function styleKey( value ) {
		return String( value ).split( ';' ).map( function ( d ) {
			return d.trim();
		} ).filter( Boolean ).join( ';' );
	}

	/**
	 * attributes the VARZ scripts set when they start (the canvas runs them) - never part of a block's
	 * markup and reset on the site anyway: tabs' roving tabindex, the slider track's tabindex
	 */
	function dropRuntime( el ) {
		if ( ( el.getAttribute( 'role' ) === 'tab' && el.parentElement && el.parentElement.getAttribute( 'role' ) === 'tablist' ) ||
			( el.hasAttribute( 'data-varz-track' ) && el.getAttribute( 'tabindex' ) === '0' ) ) {
			el.removeAttribute( 'tabindex' );
		}
	}

	/** comments out, formatting whitespace out, runtime attributes out, style attributes in one form ("a;b" = "a;b;") */
	function normalize( node ) {
		Array.prototype.slice.call( node.childNodes ).forEach( function ( child ) {
			if ( child.nodeType === 8 ) {
				child.remove();
			} else if ( child.nodeType === 3 ) {
				if ( ! child.data.trim() && ! ( node.nodeType === 1 && PHRASING.test( node.tagName ) ) ) {
					child.remove();
				}
			} else if ( child.nodeType === 1 ) {
				dropRuntime( child );
				if ( child.hasAttribute( 'style' ) ) {
					child.setAttribute( 'style', styleKey( child.getAttribute( 'style' ) ) );
				}
				normalize( child.tagName === 'TEMPLATE' ? child.content : child );
			}
		} );
		return node;
	}

	function fragment( html ) {
		var t = document.createElement( 'template' );
		t.innerHTML = html;
		return normalize( t.content );
	}

	function sameHtml( a, b ) {
		var x = fragment( a ).childNodes;
		var y = fragment( b ).childNodes;
		if ( x.length !== y.length ) {
			return false;
		}
		for ( var i = 0; i < x.length; i++ ) {
			if ( ! x[ i ].isEqualNode( y[ i ] ) ) {
				return false;
			}
		}
		return true;
	}

	/* ---------- element helpers ---------- */

	function attrsWithin( el, allowed ) {
		return Array.prototype.every.call( el.attributes, function ( a ) {
			return allowed.indexOf( a.name ) > -1;
		} );
	}

	/** element children only (whitespace between them is fine) */
	function onlyElements( el ) {
		return Array.prototype.every.call( el.childNodes, function ( n ) {
			return n.nodeType === 1 || ( n.nodeType === 3 && ! n.data.trim() );
		} );
	}

	function kids( el ) {
		return Array.prototype.slice.call( el.children );
	}

	function common( el ) {
		var a = {};
		if ( el.getAttribute( 'style' ) ) {
			a.style = el.getAttribute( 'style' );
		}
		if ( el.id ) {
			a.anchor = el.id;
		}
		return a;
	}

	function isButton( el ) {
		return el.tagName === 'A' && !! el.getAttribute( 'style' ) && attrsWithin( el, [ 'href', 'target', 'rel', 'style', 'id', 'aria-label' ] );
	}

	/* ---------- converter ---------- */

	/**
	 * @param {Object} ctx { raw: { N: serialized block }, base: { N: markup when loaded }, tokens: {} }
	 */
	function Converter( ctx ) {
		this.raw = ctx.raw || {};
		this.base = ctx.base || {};
		// placeholder text -> [ original block, markup ] for blocks kept as they were
		this.tokens = {};
		this.n = 0;
	}

	/** child nodes -> blocks; unmatched runs become one "VARZ content" block each */
	Converter.prototype.nodes = function ( list ) {
		var out = [];
		var chunk = [];
		var self = this;
		var nodes = Array.prototype.slice.call( list );

		function flush() {
			var html = chunk.map( outer ).join( '' );
			chunk = [];
			if ( html.trim() ) {
				out.push( create( 'varz/content', { content: html.trim() } ) );
			}
		}

		for ( var i = 0; i < nodes.length; i++ ) {
			var node = nodes[ i ];
			var mark = node.nodeType === 8 && MARK.exec( node.data );
			if ( mark && ! mark[ 1 ] ) {
				// a block from the block editor: unchanged -> the original block
				var id = mark[ 2 ];
				var inside = [];
				var j = i + 1;
				while ( j < nodes.length && ! ( nodes[ j ].nodeType === 8 && ( MARK.exec( nodes[ j ].data ) || [] )[ 2 ] === id ) ) {
					inside.push( nodes[ j ] );
					j++;
				}
				var html = inside.map( outer ).join( '' );
				if ( j < nodes.length && this.raw[ id ] && this.base[ id ] !== undefined && sameHtml( html, this.base[ id ] ) ) {
					flush();
					out.push( this.placeholder( this.raw[ id ], html ) );
					i = j;
				} else {
					// changed in the builder: its markup is converted like any other
					nodes.splice.apply( nodes, [ i, ( j < nodes.length ? j : j - 1 ) - i + 1 ].concat( inside ) );
					i--;
				}
				continue;
			}
			if ( node.nodeType === 8 || ( node.nodeType === 3 && ! node.data.trim() ) ) {
				chunk.push( node );
				continue;
			}
			var block = node.nodeType === 1 ? self.element( node ) : null;
			if ( block ) {
				flush();
				out.push( block );
			} else {
				chunk.push( node );
			}
		}
		flush();
		// formatting whitespace / comments only
		return out;
	};

	Converter.prototype.placeholder = function ( original, html ) {
		var token = 'vzb-raw-' + ( ++this.n ) + '-' + Math.random().toString( 36 ).slice( 2, 8 );
		this.tokens[ token ] = [ original, html ];
		return create( 'varz/content', { content: token } );
	};

	function json( value ) {
		try {
			var v = JSON.parse( value || '{}' );
			return v && 'object' === typeof v ? v : {};
		} catch ( e ) {
			return {};
		}
	}

	/** an element -> a block that saves the same markup, or null */
	Converter.prototype.element = function ( el ) {
		// dynamic posts: the block with the placeholder's settings (it renders on the server, no markup to compare)
		if ( el.hasAttribute( 'data-varz-posts' ) ) {
			var attrs = json( el.getAttribute( 'data-varz-posts' ) );
			if ( el.getAttribute( 'style' ) ) {
				attrs.style = el.getAttribute( 'style' );
			}
			var shown = json( el.getAttribute( 'data-varz-show' ) );
			if ( shown.rules && shown.rules.length ) {
				attrs.varzShow = shown;
			}
			return create( 'varz/posts', attrs );
		}
		// display conditions: the block of the element without them, the conditions as its attribute
		if ( el.hasAttribute( 'data-varz-show' ) ) {
			var plain = el.cloneNode( true );
			plain.removeAttribute( 'data-varz-show' );
			var conditioned = this.element( plain );
			var show = json( el.getAttribute( 'data-varz-show' ) );
			if ( conditioned && show.rules && show.rules.length ) {
				conditioned.attributes.varzShow = show;
			}
			return conditioned;
		}
		var block = null;
		try {
			block = this.match( el );
		} catch ( e ) {
			block = null;
		}
		if ( ! block ) {
			return null;
		}
		var html = wp.blocks.getBlockContent( block );
		var self = this;
		// blocks kept as they were count with their markup
		Object.keys( this.tokens ).forEach( function ( token ) {
			html = html.split( token ).join( self.tokens[ token ][ 1 ] );
		} );
		return sameHtml( html, el.outerHTML ) ? block : null;
	};

	Converter.prototype.match = function ( el ) {
		var tag = el.tagName.toLowerCase();
		var self = this;

		if ( /^h[1-6]$/.test( tag ) && attrsWithin( el, [ 'style', 'id' ] ) ) {
			return create( 'varz/heading', Object.assign( { content: el.innerHTML, level: +tag.charAt( 1 ) }, common( el ) ) );
		}
		if ( tag === 'p' && attrsWithin( el, [ 'style', 'id' ] ) ) {
			return create( 'varz/text', Object.assign( { content: el.innerHTML }, common( el ) ) );
		}
		if ( tag === 'img' && attrsWithin( el, [ 'src', 'alt', 'style', 'class', 'loading', 'id' ] ) ) {
			var id = /^wp-image-(\d+)$/.exec( el.getAttribute( 'class' ) || '' );
			return create( 'varz/image', Object.assign( { url: el.getAttribute( 'src' ), alt: el.getAttribute( 'alt' ) || '', id: id ? +id[ 1 ] : undefined }, common( el ) ) );
		}
		// image opened in a lightbox: <a href data-varz-lightbox=""><img></a>
		if ( tag === 'a' && el.getAttribute( 'data-varz-lightbox' ) === '' && attrsWithin( el, [ 'href', 'data-varz-lightbox' ] ) &&
			el.children.length === 1 && el.firstElementChild.tagName === 'IMG' && onlyElements( el ) ) {
			var inner = this.match( el.firstElementChild );
			if ( inner ) {
				inner.attributes.lightbox = el.getAttribute( 'href' );
				return inner;
			}
		}
		// gallery: <ul data-varz-gallery> of <li><a data-varz-lightbox><img></a></li>
		if ( tag === 'ul' && el.hasAttribute( 'data-varz-gallery' ) ) {
			var items = kids( el );
			var links = items.map( function ( li ) {
				return li.firstElementChild;
			} );
			if ( items.length && links.every( function ( a ) {
				return a && a.tagName === 'A' && a.firstElementChild && a.firstElementChild.tagName === 'IMG';
			} ) ) {
				return create( 'varz/gallery', Object.assign( {
					group: links[ 0 ].getAttribute( 'data-varz-lightbox' ) || '',
					linkStyle: links[ 0 ].getAttribute( 'style' ) || '',
					imgStyle: links[ 0 ].firstElementChild.getAttribute( 'style' ) || '',
					images: links.map( function ( a ) {
						var img = a.firstElementChild;
						return {
							full: a.getAttribute( 'href' ),
							url: img.getAttribute( 'src' ),
							alt: img.getAttribute( 'alt' ) || '',
							cls: img.getAttribute( 'class' ) || undefined,
							caption: a.getAttribute( 'data-vz-caption' ) || undefined,
						};
					} ),
				}, common( el ) ) );
			}
		}
		if ( isButton( el ) ) {
			return create( 'varz/button', Object.assign( {
				text: el.innerHTML,
				url: el.getAttribute( 'href' ) || '',
				target: el.getAttribute( 'target' ) || undefined,
				rel: el.getAttribute( 'rel' ) || undefined,
				label: el.getAttribute( 'aria-label' ) || undefined,
			}, common( el ) ) );
		}
		if ( tag !== 'div' && CONTAINER_TAGS.indexOf( tag ) < 0 ) {
			return null;
		}
		var children = kids( el );

		// slider: [ wrapper > track (slides) + arrows, controls row ]
		if ( tag === 'div' && el.hasAttribute( 'data-varz-slider' ) ) {
			var track = el.querySelector( '[data-varz-track]' );
			if ( track && track.parentElement && track.parentElement.parentElement === el ) {
				return create( 'varz/slider', Object.assign( {
					label: el.getAttribute( 'aria-label' ) || undefined,
					autoplay: el.getAttribute( 'data-vz-autoplay' ) || undefined,
					loop: el.hasAttribute( 'data-vz-loop' ) ? '' : undefined,
					arrows: el.querySelector( '[data-varz-prev]' ) ? 'button' : undefined,
					dots: el.querySelector( '[data-varz-dot]' ) ? 'button' : undefined,
					trackStyle: track.getAttribute( 'style' ) || '',
				}, common( el ) ), kids( track ).map( function ( slide ) {
					return create( 'varz/slide', common( slide ), self.nodes( slide.childNodes ) );
				} ) );
			}
		}

		// tabs: [ tablist of tab buttons, panels ]
		if ( tag === 'div' && children.length === 2 && children[ 0 ].getAttribute( 'role' ) === 'tablist' && attrsWithin( el, [ 'style', 'id' ] ) ) {
			var buttons = kids( children[ 0 ] );
			var panels = kids( children[ 1 ] );
			if ( buttons.length && buttons.length === panels.length && panels.every( function ( p ) {
				return p.getAttribute( 'role' ) === 'tabpanel' && p.id;
			} ) ) {
				return create( 'varz/tabs', Object.assign( {
					listStyle: children[ 0 ].getAttribute( 'style' ) || '',
					tabStyle: buttons[ 0 ].getAttribute( 'style' ) || '',
					tabs: buttons.map( function ( b ) {
						return { id: b.getAttribute( 'aria-controls' ), title: b.innerHTML };
					} ),
				}, common( el ) ), panels.map( function ( p ) {
					return create( 'varz/tab', { tabId: p.id, active: p.classList.contains( 'vz' ) ? 'vz' : '', style: p.getAttribute( 'style' ) || '' }, self.nodes( p.childNodes ) );
				} ) );
			}
		}

		// accordion: items of [ button > span title + icon, content ]
		var isItem = function ( item ) {
			var parts = kids( item );
			return item.tagName === 'DIV' && parts.length === 2 && parts[ 0 ].tagName === 'BUTTON' && parts[ 0 ].hasAttribute( 'aria-expanded' ) && parts[ 1 ].tagName === 'DIV';
		};
		if ( tag === 'div' && children.length && children.every( isItem ) && attrsWithin( el, [ 'style', 'id', 'data-varz-accordion' ] ) ) {
			return create( 'varz/accordion', Object.assign( { multiple: el.getAttribute( 'data-varz-accordion' ) || undefined }, common( el ) ), children.map( function ( item ) {
				var parts = kids( item );
				var title = parts[ 0 ].firstElementChild;
				return create( 'varz/accordion-item', {
					title: title ? title.innerHTML : '',
					open: parts[ 0 ].getAttribute( 'aria-expanded' ) === 'true' ? 'true' : 'false',
					toggle: parts[ 0 ].getAttribute( 'data-vz-toggle' ) || undefined,
					style: item.getAttribute( 'style' ) || '',
					headerStyle: parts[ 0 ].getAttribute( 'style' ) || '',
					panelStyle: parts[ 1 ].getAttribute( 'style' ) || '',
				}, self.nodes( parts[ 1 ].childNodes ) );
			} ) );
		}

		if ( ! attrsWithin( el, [ 'style', 'id' ] ) || ! onlyElements( el ) ) {
			return null;
		}
		var style = el.getAttribute( 'style' ) || '';

		// buttons row
		if ( tag === 'div' && children.length && children.every( isButton ) ) {
			return create( 'varz/buttons', common( el ), children.map( function ( b ) {
				return self.match( b );
			} ) );
		}
		// grid of columns
		if ( tag === 'div' && GRID.test( style ) && children.every( function ( c ) {
			return c.tagName === 'DIV' && attrsWithin( c, [ 'style', 'id' ] );
		} ) ) {
			return create( 'varz/grid', common( el ), children.map( function ( c ) {
				return create( 'varz/column', common( c ), self.nodes( c.childNodes ) );
			} ) );
		}
		// section-like tags, any other div
		if ( tag === 'div' ) {
			return create( 'varz/container', Object.assign( { tagName: 'div' }, common( el ) ), this.nodes( el.childNodes ) );
		}
		return create( 'varz/section', Object.assign( { tagName: tag }, common( el ) ), this.nodes( el.childNodes ) );
	};

	/** serialized blocks with the kept blocks put back in */
	Converter.prototype.serialize = function ( blocks ) {
		var out = wp.blocks.serialize( blocks );
		var self = this;
		Object.keys( this.tokens ).forEach( function ( token ) {
			var re = new RegExp( '<!-- wp:varz/content -->\\s*' + token + '\\s*<!-- /wp:varz/content -->' );
			out = out.replace( re, function () {
				return self.tokens[ token ][ 0 ];
			} );
		} );
		return out;
	};

	// display: grid in the site's form (--d / prefixed --vz-d); the markup converted here is the saved form
	var GRID = new RegExp( '(^|;)\\s*--' + ( window.VZB && VZB.vars ? VZB.vars.prefix : '' ) + 'd:\\s*grid\\b' );

	function outer( node ) {
		if ( node.nodeType === 1 ) {
			return node.outerHTML;
		}
		if ( node.nodeType === 8 ) {
			return MARK.test( node.data ) ? '' : '<!--' + node.data + '-->';
		}
		var t = document.createElement( 'div' );
		t.textContent = node.data;
		return t.innerHTML;
	}

	/**
	 * Markers of the original blocks with their markup as loaded (compared on save).
	 *
	 * @param {Element} root
	 * @return {Object} { N: markup }
	 */
	function baseline( root ) {
		var base = {};
		var walker = document.createTreeWalker( root, NodeFilter.SHOW_COMMENT );
		var open = {};
		var node;
		while ( ( node = walker.nextNode() ) ) {
			var m = MARK.exec( node.data );
			if ( ! m ) {
				continue;
			}
			if ( ! m[ 1 ] ) {
				open[ m[ 2 ] ] = node;
				continue;
			}
			var start = open[ m[ 2 ] ];
			if ( start && start.parentNode === node.parentNode ) {
				var html = '';
				for ( var n = start.nextSibling; n && n !== node; n = n.nextSibling ) {
					html += outer( n );
				}
				base[ m[ 2 ] ] = html;
			}
		}
		return base;
	}

	return {
		/**
		 * @param {string} html
		 * @param {Object} ctx  { raw, base } - blocks kept from the block editor (optional).
		 * @return {Object} { blocks, content (serialized), converted (VARZ blocks made), kept (HTML pieces) }
		 */
		htmlToBlocks: function ( html, ctx ) {
			var c = new Converter( ctx || {} );
			var t = document.createElement( 'template' );
			t.innerHTML = html;
			Array.prototype.forEach.call( t.content.querySelectorAll( '[tabindex]' ), dropRuntime );
			var blocks = c.nodes( t.content.childNodes );
			var kept = 0;
			( function count( list ) {
				list.forEach( function ( b ) {
					if ( b.name === 'varz/content' && ! c.tokens[ b.attributes.content ] ) {
						kept++;
					}
					count( b.innerBlocks );
				} );
			}( blocks ) );
			return { blocks: blocks, content: c.serialize( blocks ), kept: kept };
		},
		baseline: baseline,
		/** builder markup without the block markers (saved as one HTML block) */
		stripMarks: function ( html ) {
			return html.replace( /<!--\s*\/?vzb-block:\d+\s*-->/g, '' );
		},
		sameHtml: sameHtml,
	};
}() );
