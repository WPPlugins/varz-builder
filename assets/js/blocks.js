/**
 * VARZ blocks: section, container, grid, column, heading, text, buttons, button, image, tabs, accordion.
 *
 * The markup is the source of truth: a block's styles are its element's style attribute (VARZ inline
 * variables, read back with the "attribute" source) - edited in the sidebar with the VARZ style editor,
 * one value per breakpoint. No block supports, no generated classes or CSS.
 */
( function ( wp, cfg ) {
	if ( ! wp || ! wp.blocks || ! cfg || ! window.VZB || ! VZB.createStyleEditor ) {
		return;
	}
	var el = wp.element.createElement;
	var useRef = wp.element.useRef;
	var useEffect = wp.element.useEffect;
	var be = wp.blockEditor;
	var components = wp.components;
	var __ = wp.i18n.__;
	var SA = VZB.styleAttr;
	// prefixed sites (--vz-p): the sidebars work with plain names, attributes and saved markup use the site's form
	var same = function ( x ) {
		return x;
	};
	var V = VZB.vars || { plain: same, site: same, plainHtml: same, siteHtml: same };
	var vzSite = V.site;

	var initEditor = VZB.createStyleEditor( cfg, { previewedDevice: VZB.styleDevice, bind: function () {} } );

	/* ---------- style attribute <-> VARZ map ---------- */

	/** "--p:20px;--p-m:10px" -> { p: '20px', 'p-m': '10px' } (VARZ variables only) */
	function toMap( style ) {
		var map = {};
		SA.parse( V.plain( style ) ).forEach( function ( d ) {
			if ( d.name.indexOf( '--' ) === 0 ) {
				map[ d.name.slice( 2 ) ] = d.value;
			}
		} );
		return map;
	}

	/**
	 * Writes a VARZ map into the style string, keeping declaration order and any non-VARZ declarations.
	 * No trailing ";" - the same form WordPress's style filter saves, so the block stays valid for everyone.
	 */
	function withMap( style, map ) {
		var list = SA.parse( V.plain( style ) );
		list.slice().forEach( function ( d ) {
			if ( d.name.indexOf( '--' ) === 0 && ! Object.prototype.hasOwnProperty.call( map, d.name.slice( 2 ) ) ) {
				SA.set( list, d.name, '' );
			}
		} );
		Object.keys( map ).forEach( function ( key ) {
			SA.set( list, '--' + key, map[ key ] );
		} );
		return V.site( SA.serialize( list ).replace( /;$/, '' ) );
	}

	/* ---------- sidebar: the VARZ style editor ---------- */

	function StylePanel( props ) {
		var ref = useRef( null );
		var latest = useRef( props );
		var emitted = useRef( null );
		latest.current = props;
		// re-render the fields when the style changed elsewhere (width choice, undo) - not after our own edits
		var outside = emitted.current !== null && emitted.current !== props.style ? props.style : '';
		useEffect( function () {
			var root = ref.current;
			root.textContent = '';
			root.varzEditor = false;
			root.setAttribute( 'data-fields', JSON.stringify( ( cfg.sets[ props.set ] || [] ).map( function ( key ) {
				return cfg.fields[ key ];
			} ).filter( Boolean ) ) );
			root.setAttribute( 'data-value', JSON.stringify( toMap( props.style ) ) );
			emitted.current = props.style;
			initEditor( root, function ( map ) {
				var next = withMap( latest.current.style, map );
				emitted.current = next;
				latest.current.onChange( next );
			} );
			return function () {
				if ( root.varzUnbind ) {
					root.varzUnbind();
				}
			};
		}, [ props.clientId, outside ] );
		return el( 'div', { ref: ref, className: 'varz-style varz-block-style' } );
	}

	function stylePanel( props, set ) {
		return styleSection( {
			id: props.clientId,
			set: set,
			style: props.attributes.style || '',
			onChange: function ( style ) {
				props.setAttributes( { style: style } );
			},
		} );
	}

	/**
	 * A titled style editor for any style string - blocks with several elements (tabs: list, buttons, panels)
	 * have one per element.
	 *
	 * @param {Object} o id (unique per element), title, set, style, onChange, initialOpen.
	 */
	function styleSection( o ) {
		return el(
			components.PanelBody,
			{ title: o.title || __( 'VARZ style', 'varz-builder' ), initialOpen: o.initialOpen !== false, key: o.id },
			el( StylePanel, { clientId: o.id, set: o.set, style: o.style || '', onChange: o.onChange } )
		);
	}

	/* ---------- section width: content / wide / full - VARZ variables in the style ---------- */

	var WIDE = 'min(var(--vz-site-maw, 1200px), calc(100vw - 2 * var(--vz-edge, 20px)))';
	var WIDTHS = {
		content: { w: null, maw: null, mis: null },
		wide: { w: WIDE, maw: 'none', mis: 'calc(50% - ' + WIDE + ' / 2)' },
		full: { w: '100vw', maw: 'none', mis: 'calc(50% - 50vw)' },
	};

	function widthOf( style ) {
		var map = toMap( style );
		if ( map.w === '100vw' ) {
			return 'full';
		}
		return map.w === WIDE ? 'wide' : 'content';
	}

	function withWidth( style, width ) {
		var map = toMap( style );
		Object.keys( WIDTHS[ width ] ).forEach( function ( key ) {
			if ( WIDTHS[ width ][ key ] ) {
				map[ key ] = WIDTHS[ width ][ key ];
			} else if ( key !== 'maw' || map.maw === 'none' ) {
				delete map[ key ];
			}
		} );
		return withMap( style, map );
	}

	/* ---------- blocks ---------- */

	var SUPPORTS = { html: false, className: false, customClassName: false, anchor: true, customCSS: false };

	/** The style attribute verbatim: VARZ selectors match "--d:" exactly, React would write "--d: grid". */
	function useVerbatimStyle( style ) {
		var ref = useRef( null );
		wp.element.useLayoutEffect( function () {
			if ( ! ref.current ) {
				return;
			}
			if ( style ) {
				ref.current.setAttribute( 'style', style );
			} else {
				ref.current.removeAttribute( 'style' );
			}
		} );
		return ref;
	}

	/** Starting styles of a newly inserted block; more variations (button kinds) can be listed. */
	function variations( title, style, more ) {
		return [ {
			name: 'default',
			title: title,
			isDefault: true,
			scope: [ 'inserter' ],
			attributes: { style: style || '' },
		} ].concat( more || [] );
	}

	function styleAttribute( selector ) {
		// read from the block's own element: the root comes first in the markup, so the first match is it
		return { type: 'string', source: 'attribute', selector: selector, attribute: 'style', default: '' };
	}

	/** One VARZ variable of the style ("ta"), for toolbar controls. */
	function styleValue( style, key ) {
		return toMap( style )[ key ] || '';
	}

	function withValue( style, key, value ) {
		var map = toMap( style );
		if ( value ) {
			map[ key ] = value;
		} else {
			delete map[ key ];
		}
		return withMap( style, map );
	}

	var TAGS = [ 'section', 'div', 'header', 'footer', 'aside', 'main', 'article' ];

	/* ---------- background overlay (section): a layer between the background and the content - the same markup
	   as the builder's "Overlay" action: <span data-vz-overlay aria-hidden="true" style="..."> as the first child ---------- */
	var OVERLAY_BASE = vzSite( '--pos:absolute;--t:0;--r:0;--b:0;--l:0;--z:-1;--pe:none;--br:inherit;' );
	// the color part of an overlay ("Blur" and "Black & white" were looks of their own before the separate filter)
	var OVERLAYS = {
		dark: { label: __( 'Dark', 'varz-builder' ), style: vzSite( '--bgc:#000;--o:.5;' ) },
		shade: { label: __( 'Soft shade', 'varz-builder' ), style: vzSite( '--bgc:rgba(0,0,0,.25);' ) },
		light: { label: __( 'Light', 'varz-builder' ), style: vzSite( '--bgc:#fff;--o:.6;' ) },
		gradient: { label: __( 'Gradient from the bottom', 'varz-builder' ), style: vzSite( '--bg:linear-gradient(to top,rgba(0,0,0,.75),rgba(0,0,0,0) 60%);' ) },
		accent: { label: __( 'Accent color', 'varz-builder' ), style: vzSite( '--bgc:var(--vz-c-accent);--o:.85;--mbm:multiply;' ) },
		clear: { label: __( 'No color - filter only', 'varz-builder' ), style: '' },
	};

	/**
	 * Overlay filters (backdrop-filter: they change the background behind the layer): strength 0-100 <-> the CSS value.
	 * def = the strength a new filter starts with.
	 */
	var OVERLAY_FILTERS = {
		blur: { label: __( 'Blur', 'varz-builder' ), def: 30, css: function ( s ) {
			return 'blur(' + Math.round( s / 5 ) + 'px)';
		}, read: function ( v ) {
			return parseFloat( v ) * 5;
		} },
		grayscale: { label: __( 'Black & white', 'varz-builder' ), def: 100, css: function ( s ) {
			return 'grayscale(' + s / 100 + ')';
		}, read: function ( v ) {
			return parseFloat( v ) * 100;
		} },
		sepia: { label: __( 'Sepia', 'varz-builder' ), def: 80, css: function ( s ) {
			return 'sepia(' + s / 100 + ')';
		}, read: function ( v ) {
			return parseFloat( v ) * 100;
		} },
		saturate: { label: __( 'Vivid colors', 'varz-builder' ), def: 30, css: function ( s ) {
			return 'saturate(' + ( 1 + s / 50 ) + ')';
		}, read: function ( v ) {
			return ( parseFloat( v ) - 1 ) * 50;
		} },
		contrast: { label: __( 'More contrast', 'varz-builder' ), def: 20, css: function ( s ) {
			return 'contrast(' + ( 1 + s / 100 ) + ')';
		}, read: function ( v ) {
			return ( parseFloat( v ) - 1 ) * 100;
		} },
		brightness: { label: __( 'Brighter / darker', 'varz-builder' ), def: 60, css: function ( s ) {
			// 50 = unchanged: 0 = black, 100 = twice as bright
			return 'brightness(' + s / 50 + ')';
		}, read: function ( v ) {
			return parseFloat( v ) * 50;
		} },
		'hue-rotate': { label: __( 'Shift colors', 'varz-builder' ), def: 50, css: function ( s ) {
			return 'hue-rotate(' + Math.round( s * 3.6 ) + 'deg)';
		}, read: function ( v ) {
			return parseFloat( v ) / 3.6;
		} },
	};
	var OVERLAY_BLENDS = [ 'multiply', 'screen', 'overlay', 'soft-light', 'color', 'luminosity' ];

	/** Which preset an overlay is (its color part only), '' for none, 'custom' when edited elsewhere. */
	function overlayKind( overlay ) {
		if ( ! overlay ) {
			return '';
		}
		var map = toMap( overlay );
		var found = 'custom';
		Object.keys( OVERLAYS ).forEach( function ( key ) {
			var preset = toMap( OVERLAYS[ key ].style );
			var same = [ 'bgc', 'bg' ].every( function ( k ) {
				return map[ k ] === preset[ k ];
			} );
			if ( same && found === 'custom' ) {
				found = key;
			}
		} );
		return found;
	}

	/** The overlay filter: { kind, strength } - kind '' for none, 'custom' for anything else (several filters ...). */
	function overlayFilter( overlay ) {
		var value = toMap( overlay ).bfil || '';
		var m = value.match( /^([a-z-]+)\(\s*([-\d.]+)[a-z%]*\s*\)$/ );
		if ( ! value || value === 'none' ) {
			return { kind: '', strength: 0 };
		}
		if ( ! m || ! OVERLAY_FILTERS[ m[ 1 ] ] ) {
			return { kind: 'custom', strength: 0 };
		}
		return { kind: m[ 1 ], strength: Math.max( 0, Math.min( 100, Math.round( OVERLAY_FILTERS[ m[ 1 ] ].read( m[ 2 ] ) ) ) ) };
	}
	var COLUMN_STYLE = vzSite( '--d:flex;--fld:column;--g:12px' );
	var CONTAINER_STYLE = vzSite( '--maw:var(--vz-container-maw, 1200px);--m:0 auto;--p:0 var(--vz-container-p, 20px)' );

	/**
	 * Container block definition.
	 *
	 * @param {Object} o name, title, description, icon, set, tag, tags, style (default), inner (InnerBlocks props), parent.
	 */
	function containerBlock( o ) {
		var attributes = {
			style: styleAttribute( o.tags ? TAGS.join( ',' ) : o.tag ),
		};
		if ( o.overlay ) {
			attributes.overlay = { type: 'string', source: 'attribute', selector: '[data-vz-overlay]', attribute: 'style', default: '' };
		}
		if ( o.tags ) {
			attributes.tagName = { type: 'string', default: o.tag };
		}
		wp.blocks.registerBlockType( 'varz/' + o.name, {
			apiVersion: 3,
			title: o.title,
			description: o.description,
			category: 'design',
			icon: o.icon,
			keywords: [ 'varz' ].concat( o.keywords || [] ),
			parent: o.parent,
			attributes: attributes,
			variations: variations( o.title, o.style ),
			// anchor: "HTML anchor" (id) in Advanced; no generated classes, no per-block custom CSS
			supports: SUPPORTS,
			edit: function ( props ) {
				var tag = o.tags ? props.attributes.tagName || o.tag : o.tag;
				var style = props.attributes.style || '';
				var ref = useVerbatimStyle( style );
				var blockProps = be.useBlockProps( { ref: ref } );
				var innerProps = be.useInnerBlocksProps( blockProps, o.inner || {} );
				var controls = [ stylePanel( props, o.set ) ];
				var overlay = props.attributes.overlay || '';
				var overlayRef = useVerbatimStyle( overlay );
				if ( o.tags ) {
					controls.unshift( el( components.PanelBody, { title: __( 'Element', 'varz-builder' ), initialOpen: true, key: 'element' },
						o.width ? el( components.SelectControl, {
							label: __( 'Width', 'varz-builder' ),
							help: __( 'Wide: the site width. Full: the whole window - also inside the narrower content column.', 'varz-builder' ),
							value: widthOf( style ),
							options: [
								{ label: __( 'Content', 'varz-builder' ), value: 'content' },
								{ label: __( 'Wide', 'varz-builder' ), value: 'wide' },
								{ label: __( 'Full', 'varz-builder' ), value: 'full' },
							],
							onChange: function ( value ) {
								props.setAttributes( { style: withWidth( style, value ) } );
							},
							__nextHasNoMarginBottom: true,
						} ) : null,
						o.overlay ? overlayControls( props, style, overlay ) : null,
						el( components.SelectControl, {
							label: __( 'HTML tag', 'varz-builder' ),
							value: tag,
							options: TAGS.map( function ( t ) {
								return { label: '<' + t + '>', value: t };
							} ),
							onChange: function ( value ) {
								props.setAttributes( { tagName: value } );
							},
							__nextHasNoMarginBottom: true,
						} )
					) );
				}
				var children = innerProps.children;
				if ( o.overlay && overlay ) {
					children = [ el( 'span', { key: 'overlay', ref: overlayRef, 'data-vz-overlay': '', 'aria-hidden': 'true' } ), innerProps.children ];
				}
				return [
					el( be.InspectorControls, { key: 'inspector' }, controls ),
					el( tag, Object.assign( { key: 'block' }, innerProps, { children: children } ) ),
				];
			},
			save: function ( props ) {
				var tag = o.tags ? props.attributes.tagName || o.tag : o.tag;
				// useBlockProps.save adds the "HTML anchor" id (classes are off in supports)
				var attrs = be.useBlockProps.save( props.attributes.style ? { style: props.attributes.style } : {} );
				if ( o.overlay && props.attributes.overlay ) {
					return el( tag, attrs, el( 'span', { 'data-vz-overlay': '', 'aria-hidden': 'true', style: props.attributes.overlay } ), el( be.InnerBlocks.Content ) );
				}
				return el( tag, attrs, el( be.InnerBlocks.Content ) );
			},
		} );
	}

	/** Overlay controls of the section: color preset, opacity, filter + strength, blend mode; the section gets a stacking context for the layer. */
	function overlayControls( props, style, overlay ) {
		var kind = overlayKind( overlay );
		var map = toMap( overlay );
		var filter = overlayFilter( overlay );
		var options = [ { label: __( 'None', 'varz-builder' ), value: '' } ];
		Object.keys( OVERLAYS ).forEach( function ( key ) {
			options.push( { label: OVERLAYS[ key ].label, value: key } );
		} );
		if ( kind === 'custom' ) {
			options.push( { label: __( 'Custom (edited in the builder)', 'varz-builder' ), value: 'custom' } );
		}
		var filters = [ { label: __( 'None', 'varz-builder' ), value: '' } ];
		Object.keys( OVERLAY_FILTERS ).forEach( function ( key ) {
			filters.push( { label: OVERLAY_FILTERS[ key ].label, value: key } );
		} );
		if ( filter.kind === 'custom' ) {
			filters.push( { label: __( 'Custom (edited in the builder)', 'varz-builder' ), value: 'custom' } );
		}
		var blends = [ { label: __( 'Normal', 'varz-builder' ), value: '' } ].concat( OVERLAY_BLENDS.map( function ( b ) {
			return { label: b, value: b };
		} ) );
		function set( key, value ) {
			props.setAttributes( { overlay: withValue( overlay, key, value ) } );
		}
		var gap = function ( key ) {
			return el( 'div', { key: key, style: { height: '16px' } } );
		};
		return el(
			wp.element.Fragment,
			{ key: 'overlay' },
			el( components.SelectControl, {
				label: __( 'Background overlay', 'varz-builder' ),
				help: __( 'A layer over the background image or color, under the content - for readable text on photos.', 'varz-builder' ),
				value: kind,
				options: options,
				onChange: function ( value ) {
					if ( value === 'custom' ) {
						return;
					}
					if ( ! value ) {
						props.setAttributes( { overlay: '' } );
						return;
					}
					// the section: its own stacking context, so the layer stays inside it and under the content
					var sectionMap = toMap( style );
					var next = style;
					if ( ! sectionMap.pos ) {
						next = withValue( next, 'pos', 'relative' );
					}
					if ( ! sectionMap.z ) {
						next = withValue( next, 'z', '0' );
					}
					// a new color keeps the chosen filter
					var layer = toMap( OVERLAY_BASE + OVERLAYS[ value ].style );
					if ( map.bfil ) {
						layer.bfil = map.bfil;
					}
					props.setAttributes( { style: next, overlay: withMap( '', layer ) } );
				},
				__nextHasNoMarginBottom: true,
			} ),
			overlay && kind !== 'clear' ? [
				gap( 'g1' ),
				el( components.RangeControl, {
					key: 'opacity',
					label: __( 'Overlay opacity', 'varz-builder' ),
					value: map.o === undefined ? 100 : Math.round( parseFloat( map.o ) * 100 ),
					min: 0,
					max: 100,
					step: 5,
					onChange: function ( value ) {
						value = value === undefined ? 100 : value;
						set( 'o', value >= 100 ? '' : String( value / 100 ) );
					},
					__nextHasNoMarginBottom: true,
				} ),
			] : null,
			overlay ? [
				gap( 'g2' ),
				el( components.SelectControl, {
					key: 'filter',
					label: __( 'Overlay filter', 'varz-builder' ),
					help: __( 'Changes the background behind the overlay: blur, black & white, sepia ...', 'varz-builder' ),
					value: filter.kind,
					options: filters,
					onChange: function ( value ) {
						if ( value !== 'custom' ) {
							set( 'bfil', value ? OVERLAY_FILTERS[ value ].css( OVERLAY_FILTERS[ value ].def ) : '' );
						}
					},
					__nextHasNoMarginBottom: true,
				} ),
			] : null,
			overlay && OVERLAY_FILTERS[ filter.kind ] ? [
				gap( 'g3' ),
				el( components.RangeControl, {
					key: 'strength',
					label: __( 'Filter strength', 'varz-builder' ),
					value: filter.strength,
					min: 0,
					max: 100,
					step: 5,
					onChange: function ( value ) {
						set( 'bfil', OVERLAY_FILTERS[ filter.kind ].css( value === undefined ? OVERLAY_FILTERS[ filter.kind ].def : value ) );
					},
					__nextHasNoMarginBottom: true,
				} ),
			] : null,
			overlay && kind !== 'clear' ? [
				gap( 'g4' ),
				el( components.SelectControl, {
					key: 'blend',
					label: __( 'Blend mode', 'varz-builder' ),
					help: __( 'How the overlay color mixes with the background - multiply or color for a duotone look.', 'varz-builder' ),
					value: map.mbm || '',
					options: OVERLAY_BLENDS.indexOf( map.mbm ) > -1 || ! map.mbm ? blends : blends.concat( [ { label: map.mbm, value: map.mbm } ] ),
					onChange: function ( value ) {
						set( 'mbm', value );
					},
					__nextHasNoMarginBottom: true,
				} ),
			] : null
		);
	}

	containerBlock( {
		name: 'section',
		title: __( 'VARZ section', 'varz-builder' ),
		description: __( 'A band of the page: background (color, image), vertical spacing, width (content / wide / full). Starts with a container inside that keeps the content at the site width.', 'varz-builder' ),
		icon: 'align-wide',
		set: 'section',
		tag: 'section',
		tags: true,
		keywords: [ 'section', 'wrapper', 'background' ],
		style: vzSite( '--p:64px 20px;--p-m:40px 16px' ),
		width: true,
		overlay: true,
		inner: {
			template: [ [ 'varz/container', { style: CONTAINER_STYLE } ] ],
		},
	} );

	containerBlock( {
		name: 'container',
		title: __( 'VARZ container', 'varz-builder' ),
		description: __( 'Keeps its content centered at a maximum width (the site width by default) - put it inside a section, so the section background can be wider than the text.', 'varz-builder' ),
		icon: 'align-center',
		set: 'container',
		tag: 'div',
		tags: true,
		keywords: [ 'container', 'wrapper', 'width' ],
		style: CONTAINER_STYLE,
	} );

	containerBlock( {
		name: 'grid',
		title: __( 'VARZ grid', 'varz-builder' ),
		description: __( 'Columns - how many per breakpoint is set in the VARZ style (Columns).', 'varz-builder' ),
		icon: 'grid-view',
		set: 'grid',
		tag: 'div',
		keywords: [ 'grid', 'columns', 'layout' ],
		style: vzSite( '--d:grid;--gtc:repeat(3,minmax(0,1fr));--g:24px;--gtc-m:1fr' ),
		inner: {
			allowedBlocks: [ 'varz/column' ],
			template: [ [ 'varz/column', { style: COLUMN_STYLE } ], [ 'varz/column', { style: COLUMN_STYLE } ], [ 'varz/column', { style: COLUMN_STYLE } ] ],
			orientation: 'horizontal',
		},
	} );

	containerBlock( {
		name: 'column',
		title: __( 'VARZ column', 'varz-builder' ),
		description: __( 'One cell of a VARZ grid.', 'varz-builder' ),
		icon: 'columns',
		set: 'column',
		tag: 'div',
		parent: [ 'varz/grid' ],
		keywords: [ 'column', 'cell' ],
		style: COLUMN_STYLE,
	} );

	/* ---------- text blocks: heading, text ---------- */

	var ALIGN_TO_TA = { left: 'start', center: 'center', right: 'end' };
	var TA_TO_ALIGN = { start: 'left', left: 'left', center: 'center', end: 'right', right: 'right' };

	/** Toolbar alignment: writes --ta (all screens), the style editor keeps the per-breakpoint values. */
	function alignControl( props ) {
		var style = props.attributes.style || '';
		return el( be.AlignmentControl, {
			value: TA_TO_ALIGN[ styleValue( style, 'ta' ) ],
			onChange: function ( value ) {
				props.setAttributes( { style: withValue( style, 'ta', ALIGN_TO_TA[ value ] || '' ) } );
			},
		} );
	}

	/**
	 * Rich text block: one element, its content edited in place.
	 *
	 * @param {Object} o name, title, description, icon, keywords, tags (selectors), tagOf(attributes), extra attributes,
	 *                   style, placeholder, toolbar(props), transforms.
	 */
	function textBlock( o ) {
		wp.blocks.registerBlockType( 'varz/' + o.name, {
			apiVersion: 3,
			title: o.title,
			description: o.description,
			category: 'design',
			icon: o.icon,
			keywords: [ 'varz' ].concat( o.keywords || [] ),
			attributes: Object.assign( {
				content: { type: 'rich-text', source: 'rich-text', selector: o.tags.join( ',' ), role: 'content' },
				style: styleAttribute( o.tags.join( ',' ) ),
			}, o.attributes || {} ),
			variations: variations( o.title, o.style ),
			supports: Object.assign( { splitting: true }, SUPPORTS ),
			transforms: o.transforms,
			merge: function ( a, b ) {
				return { content: ( a.content || '' ) + ( b.content || '' ) };
			},
			edit: function ( props ) {
				var style = props.attributes.style || '';
				var ref = useVerbatimStyle( style );
				var blockProps = be.useBlockProps( { ref: ref } );
				return [
					el( be.BlockControls, { group: 'block', key: 'toolbar' }, o.toolbar ? o.toolbar( props ) : null, alignControl( props ) ),
					el( be.InspectorControls, { key: 'inspector' }, stylePanel( props, 'text' ) ),
					el( be.RichText, Object.assign( { key: 'block' }, blockProps, {
						tagName: o.tagOf( props.attributes ),
						identifier: 'content',
						value: props.attributes.content,
						onChange: function ( content ) {
							props.setAttributes( { content: content } );
						},
						onMerge: props.mergeBlocks,
						onReplace: props.onReplace,
						onRemove: props.onRemove,
						placeholder: o.placeholder,
					} ) ),
				];
			},
			save: function ( props ) {
				var attrs = be.useBlockProps.save( props.attributes.style ? { style: props.attributes.style } : {} );
				return el( be.RichText.Content, Object.assign( { tagName: o.tagOf( props.attributes ), value: props.attributes.content }, attrs ) );
			},
		} );
	}

	var LEVELS = [ 1, 2, 3, 4, 5, 6 ];

	textBlock( {
		name: 'heading',
		title: __( 'VARZ heading', 'varz-builder' ),
		description: __( 'A heading (h1 - h6) styled with VARZ variables only.', 'varz-builder' ),
		icon: 'heading',
		keywords: [ 'heading', 'title', 'h1', 'h2' ],
		tags: LEVELS.map( function ( n ) {
			return 'h' + n;
		} ),
		attributes: { level: { type: 'number', default: 2 } },
		tagOf: function ( a ) {
			return 'h' + ( a.level || 2 );
		},
		placeholder: __( 'Heading', 'varz-builder' ),
		toolbar: function ( props ) {
			var level = props.attributes.level || 2;
			return el( components.ToolbarDropdownMenu, {
				icon: el( 'span', { style: { fontWeight: 600, fontSize: '13px' } }, 'H' + level ),
				label: __( 'Heading level', 'varz-builder' ),
				controls: LEVELS.map( function ( n ) {
					return {
						title: 'H' + n,
						isActive: n === level,
						onClick: function () {
							props.setAttributes( { level: n } );
						},
					};
				} ),
			} );
		},
		transforms: {
			from: [ {
				type: 'block',
				blocks: [ 'core/heading' ],
				transform: function ( a ) {
					return wp.blocks.createBlock( 'varz/heading', { content: a.content, level: a.level, anchor: a.anchor } );
				},
			} ],
			to: [ {
				type: 'block',
				blocks: [ 'core/heading' ],
				transform: function ( a ) {
					return wp.blocks.createBlock( 'core/heading', { content: a.content, level: a.level, anchor: a.anchor } );
				},
			} ],
		},
	} );

	textBlock( {
		name: 'text',
		title: __( 'VARZ text', 'varz-builder' ),
		description: __( 'A paragraph styled with VARZ variables only.', 'varz-builder' ),
		icon: 'editor-paragraph',
		keywords: [ 'text', 'paragraph' ],
		tags: [ 'p' ],
		tagOf: function () {
			return 'p';
		},
		placeholder: __( 'Type text…', 'varz-builder' ),
		transforms: {
			from: [ {
				type: 'block',
				blocks: [ 'core/paragraph' ],
				transform: function ( a ) {
					return wp.blocks.createBlock( 'varz/text', { content: a.content, anchor: a.anchor } );
				},
			} ],
			to: [ {
				type: 'block',
				blocks: [ 'core/paragraph' ],
				transform: function ( a ) {
					return wp.blocks.createBlock( 'core/paragraph', { content: a.content, anchor: a.anchor } );
				},
			} ],
		},
	} );

	/* ---------- buttons + button ---------- */

	var PRESETS = cfg.presets || {};

	containerBlock( {
		name: 'buttons',
		title: __( 'VARZ buttons', 'varz-builder' ),
		description: __( 'A row of buttons - wraps on small screens.', 'varz-builder' ),
		icon: 'button',
		set: 'buttons',
		tag: 'div',
		keywords: [ 'buttons', 'row' ],
		style: vzSite( '--d:flex;--flw:wrap;--ai:center;--g:12px' ),
		inner: {
			allowedBlocks: [ 'varz/button' ],
			template: [ [ 'varz/button', { style: PRESETS.button || '' } ] ],
			orientation: 'horizontal',
		},
	} );

	// LinkControl is stable since WP 6.x, older versions have the experimental name
	var LinkControl = be.LinkControl || be.__experimentalLinkControl;

	function ButtonLink( props ) {
		var state = wp.element.useState( false );
		var open = state[ 0 ];
		var a = props.attributes;
		var toggle = el( components.ToolbarButton, {
			icon: 'admin-links',
			label: __( 'Link', 'varz-builder' ),
			isPressed: !! a.url,
			onClick: function () {
				state[ 1 ]( ! open );
			},
		} );
		if ( ! open || ! LinkControl ) {
			return toggle;
		}
		return [
			toggle,
			el( components.Popover, { key: 'popover', placement: 'bottom', onClose: function () {
				state[ 1 ]( false );
			} }, el( LinkControl, {
				value: { url: a.url, opensInNewTab: a.target === '_blank' },
				onChange: function ( v ) {
					props.setAttributes( {
						url: v.url || '',
						target: v.opensInNewTab ? '_blank' : undefined,
						rel: v.opensInNewTab ? 'noopener' : undefined,
					} );
				},
				onRemove: function () {
					props.setAttributes( { url: '', target: undefined, rel: undefined } );
					state[ 1 ]( false );
				},
			} ) ),
		];
	}

	/* An icon in the button: the markup of the builder (VZB.buttonIcon) - one <span data-vz-icon> in the text */
	var BUTTON_ICONS = window.varzBuilderIcons || {};

	/** the button as a detached <a> with plain VARZ names */
	function buttonElement( a ) {
		var link = document.createElement( 'a' );
		link.innerHTML = String( a.text || '' );
		if ( a.style ) {
			link.setAttribute( 'style', a.style );
		}
		if ( a.label ) {
			link.setAttribute( 'aria-label', a.label );
		}
		return V.plainTree ? V.plainTree( link ) : link;
	}

	/** attributes from a changed <a> (back to the site's form) */
	function buttonAttributes( link ) {
		link = V.siteTree ? V.siteTree( link ) : link;
		return { text: link.innerHTML, style: link.getAttribute( 'style' ) || '', label: link.getAttribute( 'aria-label' ) || undefined };
	}

	function ButtonIconPanel( props ) {
		var a = props.attributes;
		var BI = VZB.buttonIcon;
		var now = BI.read( buttonElement( a ) );
		var query = wp.element.useState( '' );
		function update( changes ) {
			var next = Object.assign( {}, now, changes );
			if ( next.pos && ! next.name ) {
				next.name = BUTTON_ICONS[ 'arrow-right' ] ? 'arrow-right' : Object.keys( BUTTON_ICONS )[ 0 ];
			}
			var link = buttonElement( a );
			BI.apply( link, { name: next.name, svg: BUTTON_ICONS[ next.name ] ? BUTTON_ICONS[ next.name ][ 1 ] : '', pos: next.pos, nudge: next.nudge } );
			props.setAttributes( buttonAttributes( link ) );
		}
		var q = query[ 0 ].toLowerCase().trim();
		return el( components.PanelBody, { title: __( 'Icon', 'varz-builder' ), initialOpen: !! now.pos, key: 'icon' },
			el( components.SelectControl, {
				label: __( 'Position', 'varz-builder' ),
				value: now.pos,
				options: [
					{ value: '', label: __( 'None', 'varz-builder' ) },
					{ value: 'before', label: __( 'Before text', 'varz-builder' ) },
					{ value: 'after', label: __( 'After text', 'varz-builder' ) },
					{ value: 'only', label: __( 'Icon only', 'varz-builder' ) },
				],
				onChange: function ( pos ) {
					update( { pos: pos } );
				},
				__nextHasNoMarginBottom: true,
			} ),
			now.pos === 'after' ? el( components.ToggleControl, {
				label: __( 'Nudge on hover', 'varz-builder' ),
				checked: now.nudge,
				onChange: function ( on ) {
					update( { nudge: on } );
				},
				__nextHasNoMarginBottom: true,
			} ) : null,
			now.pos === 'only' ? el( components.TextControl, {
				label: __( 'Name for screen readers', 'varz-builder' ),
				value: a.label || '',
				onChange: function ( v ) {
					props.setAttributes( { label: v || undefined } );
				},
				__nextHasNoMarginBottom: true,
			} ) : null,
			now.pos ? el( components.SearchControl, {
				value: query[ 0 ],
				onChange: query[ 1 ],
				placeholder: __( 'Search icons', 'varz-builder' ),
				__nextHasNoMarginBottom: true,
			} ) : null,
			now.pos ? el( 'div', { className: 'varz-icon-grid', role: 'group', 'aria-label': __( 'Icons', 'varz-builder' ) }, Object.keys( BUTTON_ICONS ).filter( function ( name ) {
				return ! q || ( name + ' ' + BUTTON_ICONS[ name ][ 0 ] ).toLowerCase().indexOf( q ) > -1;
			} ).map( function ( name ) {
				return el( components.Button, {
					key: name,
					className: 'varz-icon-pick',
					label: BUTTON_ICONS[ name ][ 0 ],
					isPressed: name === now.name,
					onClick: function () {
						update( { name: name } );
					},
				}, el( 'span', { dangerouslySetInnerHTML: { __html: BUTTON_ICONS[ name ][ 1 ] } } ) );
			} ) ) : null
		);
	}

	/** In the editor: the icon as saved, the text around it editable */
	function buttonWithIcon( props, blockProps ) {
		var a = props.attributes;
		var link = buttonElement( a );
		var icon = VZB.buttonIcon.find( link );
		var pos = VZB.buttonIcon.read( link ).pos;
		icon.remove();
		var iconEl = el( 'span', { key: 'icon', style: { display: 'contents' }, dangerouslySetInnerHTML: { __html: V.siteHtml ? V.siteHtml( icon.outerHTML ) : icon.outerHTML } } );
		var text = pos === 'only' ? null : el( be.RichText, {
			key: 'text',
			tagName: 'span',
			identifier: 'text',
			value: V.siteHtml ? V.siteHtml( link.innerHTML ) : link.innerHTML,
			allowedFormats: [ 'core/bold', 'core/italic' ],
			withoutInteractiveFormatting: true,
			placeholder: __( 'Button text', 'varz-builder' ),
			onChange: function ( html ) {
				var next = buttonElement( a );
				var keep = VZB.buttonIcon.find( next );
				Array.prototype.slice.call( next.childNodes ).forEach( function ( n ) {
					if ( n !== keep ) {
						n.remove();
					}
				} );
				var t = document.createElement( 'template' );
				t.innerHTML = String( html );
				var nodes = Array.prototype.slice.call( V.plainTree ? V.plainTree( t.content ).childNodes : t.content.childNodes );
				if ( pos === 'before' ) {
					keep.after.apply( keep, nodes );
				} else {
					keep.before.apply( keep, nodes );
				}
				props.setAttributes( { text: buttonAttributes( next ).text } );
			},
		} );
		return el( 'a', Object.assign( { key: 'block' }, blockProps, { 'aria-label': a.label || undefined } ), pos === 'before' ? [ iconEl, text ] : [ text, iconEl ] );
	}

	wp.blocks.registerBlockType( 'varz/button', {
		apiVersion: 3,
		title: __( 'VARZ button', 'varz-builder' ),
		description: __( 'A link styled as a button - its colors follow the theme button tokens.', 'varz-builder' ),
		category: 'design',
		icon: 'button',
		keywords: [ 'varz', 'button', 'link', 'cta' ],
		attributes: {
			// the HTML as it is (not rich-text: its model breaks the inline SVG of an icon - <path> loses its end tag)
			text: { type: 'string', source: 'html', selector: 'a', role: 'content' },
			url: { type: 'string', source: 'attribute', selector: 'a', attribute: 'href', role: 'content' },
			target: { type: 'string', source: 'attribute', selector: 'a', attribute: 'target' },
			rel: { type: 'string', source: 'attribute', selector: 'a', attribute: 'rel' },
			style: styleAttribute( 'a' ),
			// icon only: the button text for screen readers
			label: { type: 'string', source: 'attribute', selector: 'a', attribute: 'aria-label' },
		},
		variations: variations( __( 'VARZ button', 'varz-builder' ), PRESETS.button, [
			// switching kinds: the block card / transform menu (the default variation is the inserter item)
			{ name: 'primary', title: __( 'VARZ primary button', 'varz-builder' ), scope: [ 'transform' ], attributes: { style: PRESETS.button || '' }, isActive: function ( a ) {
				return a.style === PRESETS.button;
			} },
			{ name: 'outline', title: __( 'VARZ outline button', 'varz-builder' ), scope: [ 'inserter', 'transform' ], attributes: { style: PRESETS.outline || '' }, isActive: function ( a ) {
				return a.style === PRESETS.outline;
			} },
			{ name: 'secondary', title: __( 'VARZ secondary button', 'varz-builder' ), scope: [ 'inserter', 'transform' ], attributes: { style: PRESETS.secondary || '' }, isActive: function ( a ) {
				return a.style === PRESETS.secondary;
			} },
		] ),
		supports: SUPPORTS,
		edit: function ( props ) {
			var a = props.attributes;
			var ref = useVerbatimStyle( a.style || '' );
			var blockProps = be.useBlockProps( { ref: ref } );
			return [
				el( be.BlockControls, { group: 'block', key: 'toolbar' }, el( ButtonLink, props ) ),
				el( be.InspectorControls, { key: 'inspector' },
					el( components.PanelBody, { title: __( 'Link', 'varz-builder' ), initialOpen: true, key: 'link' },
						el( components.TextControl, {
							label: __( 'URL', 'varz-builder' ),
							type: 'url',
							value: a.url || '',
							onChange: function ( url ) {
								props.setAttributes( { url: url } );
							},
							__nextHasNoMarginBottom: true,
						} ),
						el( components.ToggleControl, {
							label: __( 'Open in a new tab', 'varz-builder' ),
							checked: a.target === '_blank',
							onChange: function ( on ) {
								props.setAttributes( { target: on ? '_blank' : undefined, rel: on ? 'noopener' : undefined } );
							},
							__nextHasNoMarginBottom: true,
						} )
					),
					el( ButtonIconPanel, Object.assign( { key: 'icon' }, props ) ),
					stylePanel( props, 'button' )
				),
				VZB.buttonIcon.find( buttonElement( a ) ) ? buttonWithIcon( props, blockProps ) : el( be.RichText, Object.assign( { key: 'block' }, blockProps, {
					tagName: 'a',
					identifier: 'text',
					value: a.text,
					allowedFormats: [ 'core/bold', 'core/italic' ],
					withoutInteractiveFormatting: true,
					placeholder: __( 'Button text', 'varz-builder' ),
					onChange: function ( text ) {
						props.setAttributes( { text: text } );
					},
				} ) ),
			];
		},
		save: function ( props ) {
			var a = props.attributes;
			var attrs = be.useBlockProps.save( {
				href: a.url || undefined,
				target: a.target || undefined,
				rel: a.rel || undefined,
				style: a.style || undefined,
				'aria-label': a.label || undefined,
			} );
			return el( be.RichText.Content, Object.assign( { tagName: 'a', value: a.text }, attrs ) );
		},
	} );

	/* ---------- image ---------- */

	var IMAGE_STYLE = vzSite( '--d:block;--maw:100%;--h:auto' );

	wp.blocks.registerBlockType( 'varz/image', {
		apiVersion: 3,
		title: __( 'VARZ image', 'varz-builder' ),
		description: __( 'An image from the Media Library - WordPress adds the responsive sizes (srcset) on the page.', 'varz-builder' ),
		category: 'design',
		icon: 'format-image',
		keywords: [ 'varz', 'image', 'photo', 'picture' ],
		attributes: {
			url: { type: 'string', source: 'attribute', selector: 'img', attribute: 'src', role: 'content' },
			alt: { type: 'string', source: 'attribute', selector: 'img', attribute: 'alt', default: '' },
			// attachment id: "wp-image-{id}" lets WordPress add srcset, sizes, width and height on the page
			id: { type: 'number' },
			style: styleAttribute( 'img' ),
			// image viewer (varz-lightbox.js): the image wrapped in a link to itself
			lightbox: { type: 'string', source: 'attribute', selector: 'a', attribute: 'href' },
		},
		variations: variations( __( 'VARZ image', 'varz-builder' ), IMAGE_STYLE ),
		supports: SUPPORTS,
		edit: function ( props ) {
			var a = props.attributes;
			var ref = useVerbatimStyle( a.style || '' );
			var blockProps = be.useBlockProps( { ref: ref } );
			function onSelect( media ) {
				props.setAttributes( {
					url: media.url,
					id: media.id || undefined,
					alt: media.alt || a.alt || '',
					lightbox: a.lightbox ? media.url : undefined,
				} );
			}
			if ( ! a.url ) {
				return el( 'div', be.useBlockProps(), el( be.MediaPlaceholder, {
					icon: 'format-image',
					labels: { title: __( 'VARZ image', 'varz-builder' ) },
					accept: 'image/*',
					allowedTypes: [ 'image' ],
					onSelect: onSelect,
					onSelectURL: function ( url ) {
						props.setAttributes( { url: url, id: undefined } );
					},
				} ) );
			}
			return [
				el( be.BlockControls, { group: 'other', key: 'toolbar' }, el( be.MediaReplaceFlow, {
					mediaId: a.id,
					mediaURL: a.url,
					allowedTypes: [ 'image' ],
					accept: 'image/*',
					onSelect: onSelect,
					onSelectURL: function ( url ) {
						props.setAttributes( { url: url, id: undefined } );
					},
				} ) ),
				el( be.InspectorControls, { key: 'inspector' },
					el( components.PanelBody, { title: __( 'Image', 'varz-builder' ), initialOpen: true, key: 'image' },
						el( components.TextareaControl, {
							label: __( 'Alternative text', 'varz-builder' ),
							help: __( 'Describe the image for screen readers; leave empty for decorative images.', 'varz-builder' ),
							value: a.alt || '',
							onChange: function ( alt ) {
								props.setAttributes( { alt: alt } );
							},
							__nextHasNoMarginBottom: true,
						} ),
						el( components.ToggleControl, {
							label: __( 'Open in a lightbox', 'varz-builder' ),
							help: __( 'A click shows the image full size in an image viewer.', 'varz-builder' ),
							checked: !! a.lightbox,
							onChange: function ( on ) {
								props.setAttributes( { lightbox: on ? a.url : undefined } );
							},
							__nextHasNoMarginBottom: true,
						} )
					),
					stylePanel( props, 'image' )
				),
				el( 'img', Object.assign( { key: 'block' }, blockProps, { src: a.url, alt: a.alt || '' } ) ),
			];
		},
		save: function ( props ) {
			var a = props.attributes;
			if ( ! a.url ) {
				return null;
			}
			var attrs = be.useBlockProps.save( {
				src: a.url,
				alt: a.alt || '',
				className: a.id ? 'wp-image-' + a.id : undefined,
				loading: 'lazy',
				style: a.style || undefined,
			} );
			var img = el( 'img', attrs );
			return a.lightbox ? el( 'a', { href: a.lightbox, 'data-varz-lightbox': '' }, img ) : img;
		},
	} );

	/* ---------- interactive blocks: shared ---------- */

	var data = wp.data;
	var BE = 'core/block-editor';

	/** An element with a verbatim style attribute (see useVerbatimStyle) - for the inner parts of a block. */
	function Styled( p ) {
		var ref = useVerbatimStyle( p.style || '' );
		return el( p.tag || 'div', Object.assign( { ref: ref }, p.attrs || {} ), p.children );
	}

	function styled( tag, style, attrs, children ) {
		return el( Styled, { tag: tag, style: style, attrs: attrs, children: children } );
	}

	/** The child blocks of a block, re-rendered when they change. */
	function useChildren( clientId ) {
		return data.useSelect( function ( select ) {
			return select( BE ).getBlocks( clientId );
		}, [ clientId ] );
	}

	/**
	 * Writes attributes into child blocks where they differ - shared styles / settings live in every child's
	 * markup, the parent edits them all at once. Not an undo step of its own.
	 *
	 * @param {Array}    children blocks
	 * @param {Function} want     ( child, index ) => attributes the child must have
	 */
	function syncChildren( children, want ) {
		var dispatch = data.dispatch( BE );
		children.forEach( function ( child, i ) {
			var attrs = want( child, i );
			var diff = {};
			Object.keys( attrs ).forEach( function ( key ) {
				if ( ( child.attributes[ key ] || '' ) !== ( attrs[ key ] || '' ) ) {
					diff[ key ] = attrs[ key ];
				}
			} );
			if ( Object.keys( diff ).length ) {
				if ( dispatch.__unstableMarkNextChangeAsNotPersistent ) {
					dispatch.__unstableMarkNextChangeAsNotPersistent();
				}
				dispatch.updateBlockAttributes( child.clientId, diff );
			}
		} );
	}

	/** A style section editing one attribute of every child (the first child's value is shown). */
	function childStyleSection( id, title, set, children, key ) {
		return styleSection( {
			id: id,
			title: title,
			set: set,
			initialOpen: false,
			style: children.length ? children[ 0 ].attributes[ key ] || '' : '',
			onChange: function ( style ) {
				var attrs = {};
				attrs[ key ] = style;
				data.dispatch( BE ).updateBlockAttributes( children.map( function ( c ) {
					return c.clientId;
				} ), attrs );
			},
		} );
	}

	/* ---------- tabs + tab ---------- */

	// the tab shown in the editor (a tab panel's clientId), from the tabs block to its panels
	var ActiveTab = wp.element.createContext( null );

	var TAB_STYLES = {
		underline: {
			list: vzSite( '--d:flex;--flw:wrap;--g:4px;--mbe:16px;--bw:0 0 1px;--bs:solid;--bc:var(--vz-c-border)' ),
			tab: vzSite( '--p:10px 16px;--mbe:-1px;--bgc:transparent;--bw:0 0 2px;--bs:solid;--bc:transparent;--c:var(--vz-c-muted);--fw:600;--cur:pointer;--tr:color .2s,border-color .2s;--hov-c:var(--vz-c-dark);--vz-c:var(--vz-c-dark);--vz-bc:var(--vz-c-accent)' ),
		},
		pills: {
			list: vzSite( '--d:flex;--flw:wrap;--g:8px;--mbe:16px' ),
			tab: vzSite( '--p:8px 18px;--br:999px;--bw:0;--bgc:var(--vz-c-bg);--c:var(--vz-c-font);--fw:600;--cur:pointer;--tr:background-color .2s,color .2s;--hov-c:var(--vz-c-dark);--vz-bgc:var(--vz-c-accent);--vz-c:var(--vz-c-white)' ),
		},
	};
	// hidden until its tab activates it (.vz)
	var TAB_PANEL_STYLE = vzSite( '--d:none;--vz-d:block' );

	function tabTemplate() {
		return [ 1, 2, 3 ].map( function () {
			return [ 'varz/tab', { style: TAB_PANEL_STYLE } ];
		} );
	}

	function newTabId( used ) {
		var id;
		do {
			id = 'tab-' + Math.random().toString( 36 ).slice( 2, 7 );
		} while ( used[ id ] );
		return id;
	}

	function TabsEdit( props ) {
		var a = props.attributes;
		var clientId = props.clientId;
		var tabs = a.tabs || [];
		var children = useChildren( clientId );
		var state = wp.element.useState( 0 );
		var active = Math.min( state[ 0 ], Math.max( children.length - 1, 0 ) );
		var setActive = state[ 1 ];
		// the panel holding the selection becomes the shown tab
		var selectedChild = data.useSelect( function ( select ) {
			var sel = select( BE ).getSelectedBlockClientId();
			if ( ! sel ) {
				return null;
			}
			var order = select( BE ).getBlockOrder( clientId );
			var chain = [ sel ].concat( select( BE ).getBlockParents( sel ) );
			for ( var i = 0; i < chain.length; i++ ) {
				if ( order.indexOf( chain[ i ] ) > -1 ) {
					return chain[ i ];
				}
			}
			return null;
		}, [ clientId ] );
		useEffect( function () {
			var i = children.findIndex( function ( c ) {
				return c.clientId === selectedChild;
			} );
			if ( i > -1 ) {
				setActive( i );
			}
		}, [ selectedChild ] );

		// panels: unique ids (also after duplicating), first one open on the page, same panel styles;
		// buttons: one per panel, titles follow the panels when they are moved
		useEffect( function () {
			var select = data.select( BE );
			var used = {};
			var own = children.map( function ( c ) {
				return c.clientId;
			} );
			( select.getBlocksByName ? select.getBlocksByName( 'varz/tab' ) : [] ).forEach( function ( id ) {
				var other = own.indexOf( id ) < 0 && select.getBlockAttributes( id );
				if ( other && other.tabId ) {
					used[ other.tabId ] = true;
				}
			} );
			var titles = {};
			tabs.forEach( function ( t ) {
				titles[ t.id ] = t.title;
			} );
			var ids = [];
			var next = children.map( function ( c, i ) {
				var id = c.attributes.tabId;
				var title = id && titles[ id ] !== undefined ? titles[ id ] : __( 'Tab', 'varz-builder' ) + ' ' + ( i + 1 );
				if ( ! id || used[ id ] ) {
					id = newTabId( used );
				}
				used[ id ] = true;
				ids.push( id );
				return { id: id, title: title };
			} );
			var panelStyle = children.length ? children[ 0 ].attributes.style || '' : '';
			syncChildren( children, function ( c, i ) {
				return { tabId: ids[ i ], active: i === 0 ? 'vz' : '', style: panelStyle };
			} );
			if ( JSON.stringify( next ) !== JSON.stringify( tabs ) ) {
				props.setAttributes( { tabs: next } );
			}
		}, [ children, tabs ] );

		var ref = useVerbatimStyle( a.style || '' );
		var blockProps = be.useBlockProps( { ref: ref } );
		var innerProps = be.useInnerBlocksProps( {}, {
			allowedBlocks: [ 'varz/tab' ],
			template: tabTemplate(),
			renderAppender: false,
		} );

		var buttons = tabs.map( function ( t, i ) {
			return styled( 'div', a.tabStyle, {
				key: t.id,
				className: i === active ? 'vz' : undefined,
				onClick: function () {
					setActive( i );
				},
			}, [ el( be.RichText, {
				key: 'title',
				tagName: 'span',
				value: t.title,
				allowedFormats: [],
				placeholder: __( 'Tab title', 'varz-builder' ),
				onChange: function ( title ) {
					props.setAttributes( { tabs: tabs.map( function ( x, j ) {
						return j === i ? { id: x.id, title: title } : x;
					} ) } );
				},
			} ) ] );
		} );
		buttons.push( el( components.Button, {
			key: 'add',
			className: 'varz-tabs-add',
			icon: 'plus',
			label: __( 'Add tab', 'varz-builder' ),
			onClick: function () {
				var block = wp.blocks.createBlock( 'varz/tab', { style: children.length ? children[ 0 ].attributes.style : TAB_PANEL_STYLE } );
				data.dispatch( BE ).insertBlock( block, children.length, clientId, false );
				setActive( children.length );
			},
		} ) );

		return [
			el( be.InspectorControls, { key: 'inspector' },
				styleSection( { id: clientId + '-root', title: __( 'Tabs', 'varz-builder' ), set: 'stack', style: a.style, onChange: function ( v ) {
					props.setAttributes( { style: v } );
				} } ),
				styleSection( { id: clientId + '-list', title: __( 'Tab list', 'varz-builder' ), set: 'tablist', initialOpen: false, style: a.listStyle, onChange: function ( v ) {
					props.setAttributes( { listStyle: v } );
				} } ),
				styleSection( { id: clientId + '-tab', title: __( 'Tab buttons', 'varz-builder' ), set: 'tab', initialOpen: false, style: a.tabStyle, onChange: function ( v ) {
					props.setAttributes( { tabStyle: v } );
				} } ),
				childStyleSection( clientId + '-panel', __( 'Panels', 'varz-builder' ), 'panel', children, 'style' )
			),
			el( 'div', Object.assign( { key: 'block' }, blockProps ),
				styled( 'div', a.listStyle, { key: 'list', role: 'tablist' }, buttons ),
				el( ActiveTab.Provider, { key: 'panels', value: children[ active ] ? children[ active ].clientId : null }, el( 'div', innerProps ) )
			),
		];
	}

	wp.blocks.registerBlockType( 'varz/tabs', {
		apiVersion: 3,
		title: __( 'VARZ tabs', 'varz-builder' ),
		description: __( 'Tabs on the VARZ activator (varz.js): one panel visible at a time.', 'varz-builder' ),
		category: 'design',
		icon: 'index-card',
		keywords: [ 'varz', 'tabs', 'interactive' ],
		attributes: {
			style: styleAttribute( 'div' ),
			listStyle: styleAttribute( '[role="tablist"]' ),
			tabStyle: styleAttribute( '[role="tab"]' ),
			// the buttons: title + the panel they open, read from the markup
			tabs: {
				type: 'array',
				source: 'query',
				selector: '[role="tab"]',
				query: {
					id: { type: 'string', source: 'attribute', attribute: 'aria-controls' },
					title: { type: 'string', source: 'html' },
				},
				default: [],
			},
		},
		variations: [
			{ name: 'underline', title: __( 'VARZ tabs', 'varz-builder' ), isDefault: true, scope: [ 'inserter' ],
				attributes: { style: '', listStyle: TAB_STYLES.underline.list, tabStyle: TAB_STYLES.underline.tab } },
			{ name: 'pills', title: __( 'VARZ tabs - pills', 'varz-builder' ), scope: [ 'inserter' ],
				attributes: { style: '', listStyle: TAB_STYLES.pills.list, tabStyle: TAB_STYLES.pills.tab } },
		],
		supports: SUPPORTS,
		edit: TabsEdit,
		save: function ( props ) {
			var a = props.attributes;
			var buttons = ( a.tabs || [] ).map( function ( t, i ) {
				return el( 'button', {
					key: t.id,
					type: 'button',
					role: 'tab',
					id: t.id + '-label',
					className: i === 0 ? 'vz' : undefined,
					'aria-selected': i === 0 ? 'true' : 'false',
					'aria-controls': t.id,
					'data-varz': '',
					'data-vz-activate': 'self,selector',
					'data-vz-deactivate': 'siblings,selectorSiblings',
					'data-vz-selector': '#' + t.id,
					style: a.tabStyle || undefined,
				}, el( wp.element.RawHTML, null, t.title ) );
			} );
			return el( 'div', be.useBlockProps.save( a.style ? { style: a.style } : {} ),
				el( 'div', { role: 'tablist', style: a.listStyle || undefined }, buttons ),
				el( 'div', null, el( be.InnerBlocks.Content ) )
			);
		},
	} );

	wp.blocks.registerBlockType( 'varz/tab', {
		apiVersion: 3,
		title: __( 'VARZ tab', 'varz-builder' ),
		description: __( 'The content of one tab - its title is edited in the tab list.', 'varz-builder' ),
		category: 'design',
		icon: 'index-card',
		parent: [ 'varz/tabs' ],
		attributes: {
			tabId: { type: 'string', source: 'attribute', selector: '[role="tabpanel"]', attribute: 'id' },
			// "vz" on the first panel: open on page load
			active: { type: 'string', source: 'attribute', selector: '[role="tabpanel"]', attribute: 'class' },
			style: styleAttribute( '[role="tabpanel"]' ),
		},
		// ids are managed by the tabs block
		supports: Object.assign( {}, SUPPORTS, { anchor: false, reusable: false } ),
		edit: function ( props ) {
			var shown = wp.element.useContext( ActiveTab ) === props.clientId;
			var ref = useVerbatimStyle( props.attributes.style || '' );
			var blockProps = be.useBlockProps( { ref: ref, className: shown ? 'is-varz-shown' : undefined } );
			var innerProps = be.useInnerBlocksProps( blockProps, { template: [ [ 'varz/text', {} ] ] } );
			return el( 'div', innerProps );
		},
		save: function ( props ) {
			var a = props.attributes;
			return el( 'div', be.useBlockProps.save( {
				id: a.tabId || undefined,
				role: 'tabpanel',
				'aria-labelledby': a.tabId ? a.tabId + '-label' : undefined,
				className: a.active === 'vz' ? 'vz' : undefined,
				style: a.style || undefined,
			} ), el( be.InnerBlocks.Content ) );
		},
	} );

	/* ---------- accordion + item ---------- */

	var ACC = {
		wrap: vzSite( '--d:flex;--fld:column;--g:8px' ),
		item: vzSite( '--bw:1px;--bs:solid;--bc:var(--vz-c-border);--br:8px;--of:hidden' ),
		header: vzSite( '--d:flex;--jc:space-between;--ai:center;--g:16px;--w:100%;--p:14px 16px;--bgc:transparent;--bw:0;--c:inherit;--fw:600;--ta:left;--cur:pointer' ),
		// shown while the item is open (.vz on the item)
		panel: vzSite( '--d:none;--p-vz-d:block;--p:0 16px 16px' ),
		icon: vzSite( '--fs:20px;--lh:1;--tr:transform .2s;--a-vz-tf:rotate(45deg)' ),
	};

	function accordionTemplate() {
		return [ 1, 2, 3 ].map( function ( n ) {
			return [ 'varz/accordion-item', {
				title: __( 'Question', 'varz-builder' ) + ' ' + n,
				open: n === 1 ? 'true' : 'false',
				style: ACC.item,
				headerStyle: ACC.header,
				panelStyle: ACC.panel,
			} ];
		} );
	}

	wp.blocks.registerBlockType( 'varz/accordion', {
		apiVersion: 3,
		title: __( 'VARZ accordion', 'varz-builder' ),
		description: __( 'Collapsible items on the VARZ activator (varz.js): one or several open at a time.', 'varz-builder' ),
		category: 'design',
		icon: 'list-view',
		keywords: [ 'varz', 'accordion', 'faq', 'toggle', 'interactive' ],
		attributes: {
			style: styleAttribute( 'div' ),
			// "multiple": several items open at once
			multiple: { type: 'string', source: 'attribute', selector: 'div', attribute: 'data-varz-accordion' },
		},
		variations: variations( __( 'VARZ accordion', 'varz-builder' ), ACC.wrap ),
		supports: SUPPORTS,
		edit: function ( props ) {
			var a = props.attributes;
			var children = useChildren( props.clientId );
			// item styles and the open mode live in every item's markup
			useEffect( function () {
				var first = children[ 0 ];
				syncChildren( children, function ( c, i ) {
					var want = { toggle: a.multiple ? 'parent' : '' };
					if ( i > 0 ) {
						want.style = first.attributes.style;
						want.headerStyle = first.attributes.headerStyle;
						want.panelStyle = first.attributes.panelStyle;
					}
					return want;
				} );
			}, [ children, a.multiple ] );
			var ref = useVerbatimStyle( a.style || '' );
			var blockProps = be.useBlockProps( { ref: ref } );
			var innerProps = be.useInnerBlocksProps( blockProps, {
				allowedBlocks: [ 'varz/accordion-item' ],
				template: accordionTemplate(),
			} );
			var id = props.clientId;
			return [
				el( be.InspectorControls, { key: 'inspector' },
					el( components.PanelBody, { title: __( 'Accordion', 'varz-builder' ), initialOpen: true, key: 'settings' },
						el( components.ToggleControl, {
							label: __( 'Several items open at once', 'varz-builder' ),
							checked: !! a.multiple,
							onChange: function ( on ) {
								props.setAttributes( { multiple: on ? 'multiple' : undefined } );
							},
							__nextHasNoMarginBottom: true,
						} )
					),
					styleSection( { id: id + '-root', title: __( 'Layout', 'varz-builder' ), set: 'stack', initialOpen: false, style: a.style, onChange: function ( v ) {
						props.setAttributes( { style: v } );
					} } ),
					childStyleSection( id + '-item', __( 'Items', 'varz-builder' ), 'panel', children, 'style' ),
					childStyleSection( id + '-header', __( 'Headers', 'varz-builder' ), 'header', children, 'headerStyle' ),
					childStyleSection( id + '-panel', __( 'Content', 'varz-builder' ), 'panel', children, 'panelStyle' )
				),
				el( 'div', Object.assign( { key: 'block' }, innerProps ) ),
			];
		},
		save: function ( props ) {
			var a = props.attributes;
			return el( 'div', be.useBlockProps.save( {
				'data-varz-accordion': a.multiple || undefined,
				style: a.style || undefined,
			} ), el( be.InnerBlocks.Content ) );
		},
	} );

	wp.blocks.registerBlockType( 'varz/accordion-item', {
		apiVersion: 3,
		title: __( 'VARZ accordion item', 'varz-builder' ),
		description: __( 'A title that opens its content. Styles are shared by all items - set them on the accordion.', 'varz-builder' ),
		category: 'design',
		icon: 'arrow-down-alt2',
		parent: [ 'varz/accordion' ],
		attributes: {
			title: { type: 'rich-text', source: 'rich-text', selector: 'button > span:first-child', role: 'content' },
			open: { type: 'string', source: 'attribute', selector: 'button', attribute: 'aria-expanded', default: 'false' },
			// "parent": several open (toggle); empty: one at a time
			toggle: { type: 'string', source: 'attribute', selector: 'button', attribute: 'data-vz-toggle' },
			style: styleAttribute( 'div' ),
			headerStyle: styleAttribute( 'button' ),
			panelStyle: styleAttribute( 'button + div' ),
		},
		supports: Object.assign( {}, SUPPORTS, { reusable: false } ),
		edit: function ( props ) {
			var a = props.attributes;
			var ref = useVerbatimStyle( a.style || '' );
			var blockProps = be.useBlockProps( { ref: ref, className: a.open === 'true' ? 'vz' : undefined } );
			var panelRef = useVerbatimStyle( a.panelStyle || '' );
			var innerProps = be.useInnerBlocksProps( { ref: panelRef, 'data-varz-panel': '' }, { template: [ [ 'varz/text', {} ] ] } );
			return [
				el( be.InspectorControls, { key: 'inspector' },
					el( components.PanelBody, { title: __( 'Item', 'varz-builder' ), initialOpen: true },
						el( components.ToggleControl, {
							label: __( 'Open on page load', 'varz-builder' ),
							checked: a.open === 'true',
							onChange: function ( on ) {
								props.setAttributes( { open: on ? 'true' : 'false' } );
							},
							__nextHasNoMarginBottom: true,
						} )
					)
				),
				el( 'div', Object.assign( { key: 'block' }, blockProps ),
					styled( 'div', a.headerStyle, { key: 'header' }, [
						el( be.RichText, {
							key: 'title',
							tagName: 'span',
							value: a.title,
							allowedFormats: [ 'core/bold', 'core/italic' ],
							placeholder: __( 'Item title', 'varz-builder' ),
							onChange: function ( title ) {
								props.setAttributes( { title: title } );
							},
						} ),
						styled( 'span', ACC.icon, { key: 'icon', 'aria-hidden': 'true' }, [ '+' ] ),
					] ),
					el( 'div', Object.assign( { key: 'panel' }, innerProps ) )
				),
			];
		},
		save: function ( props ) {
			var a = props.attributes;
			var trigger = a.toggle === 'parent'
				? { 'data-varz': '', 'data-vz-toggle': 'parent' }
				: { 'data-varz': '', 'data-vz-activate': 'parent', 'data-vz-deactivate': 'parentSiblings', 'data-vz-self-deactivation': 'true' };
			return el( 'div', be.useBlockProps.save( {
				className: a.open === 'true' ? 'vz' : undefined,
				style: a.style || undefined,
			} ),
				el( 'button', Object.assign( { type: 'button', 'aria-expanded': a.open === 'true' ? 'true' : 'false', style: a.headerStyle || undefined }, trigger ),
					el( be.RichText.Content, { tagName: 'span', value: a.title } ),
					el( 'span', { 'aria-hidden': 'true', style: ACC.icon }, '+' )
				),
				el( 'div', { style: a.panelStyle || undefined }, el( be.InnerBlocks.Content ) )
			);
		},
	} );

	/* ---------- slider + slide (varz-slider.js) ---------- */

	var SL = VZB.components.slider;
	var RawHTML = wp.element.RawHTML;

	containerBlock( {
		name: 'slide',
		title: __( 'VARZ slide', 'varz-builder' ),
		description: __( 'One slide of a VARZ slider - any blocks, its own background.', 'varz-builder' ),
		icon: 'slides',
		set: 'section',
		tag: 'div',
		parent: [ 'varz/slider' ],
		keywords: [ 'slide' ],
		style: vzSite( SL.slide ),
		inner: { template: [ [ 'varz/heading', { level: 3 } ], [ 'varz/text', {} ] ] },
	} );

	// slides in view per screen: --flb (desktop), --flb-l (tablet), --flb-m (mobile) of every slide
	var VIEW = [ [ '', __( 'Slides in view', 'varz-builder' ) ], [ 'l', __( 'Slides in view - tablet', 'varz-builder' ) ], [ 'm', __( 'Slides in view - mobile', 'varz-builder' ) ] ];

	function gapOf( trackStyle ) {
		return toMap( trackStyle ).g || '0px';
	}

	function basisFor( n, gap ) {
		n = parseInt( n, 10 );
		return n === 1 ? '100%' : 'calc((100% - ' + ( n - 1 ) + ' * ' + gap + ') / ' + n + ')';
	}

	function countOf( basis ) {
		if ( ! basis ) {
			return '';
		}
		if ( basis === '100%' ) {
			return '1';
		}
		var m = /\/\s*(\d+)\)$/.exec( basis );
		return m ? m[ 1 ] : '';
	}

	function sliderTemplate() {
		return [ 1, 2, 3 ].map( function ( n ) {
			return [ 'varz/slide', { style: vzSite( SL.slide ) }, [ [ 'varz/heading', { content: __( 'Slide', 'varz-builder' ) + ' ' + n, level: 3 } ], [ 'varz/text', {} ] ] ];
		} );
	}

	function SliderEdit( props ) {
		var a = props.attributes;
		var clientId = props.clientId;
		var children = useChildren( clientId );
		var ref = useVerbatimStyle( a.style || '' );
		var trackRef = useVerbatimStyle( a.trackStyle || '' );
		var blockProps = be.useBlockProps( { ref: ref } );
		var trackProps = be.useInnerBlocksProps( { ref: trackRef, 'data-varz-track': '' }, {
			allowedBlocks: [ 'varz/slide' ],
			template: sliderTemplate(),
			orientation: 'horizontal',
			renderAppender: false,
		} );
		var first = children[ 0 ] ? toMap( children[ 0 ].attributes.style ) : {};

		function scroll( dir ) {
			var track = trackRef.current;
			if ( track ) {
				track.scrollBy( { left: dir * track.clientWidth, behavior: 'smooth' } );
			}
		}
		function addSlide() {
			var block = wp.blocks.createBlock( 'varz/slide', { style: children.length ? children[ children.length - 1 ].attributes.style : vzSite( SL.slide ) }, [ wp.blocks.createBlock( 'varz/heading', { level: 3 } ) ] );
			data.dispatch( BE ).insertBlock( block, children.length, clientId );
		}
		function setView( bp, n ) {
			var key = 'flb' + ( bp ? '-' + bp : '' );
			var gap = gapOf( a.trackStyle );
			children.forEach( function ( c ) {
				data.dispatch( BE ).updateBlockAttributes( c.clientId, { style: withValue( c.attributes.style || '', key, n ? basisFor( n, gap ) : '' ) } );
			} );
		}
		function toggle( key, on ) {
			var attrs = {};
			attrs[ key ] = on ? ( key === 'loop' ? '' : 'button' ) : undefined;
			props.setAttributes( attrs );
		}

		var counts = [ '', '1', '2', '3', '4', '5', '6' ];
		var arrows = a.arrows ? [
			el( 'button', { key: 'prev', type: 'button', 'aria-label': __( 'Previous slide', 'varz-builder' ), className: 'varz-slider-arrow', onClick: function () {
				scroll( -1 );
			} }, '‹' ),
			el( 'button', { key: 'next', type: 'button', 'aria-label': __( 'Next slide', 'varz-builder' ), className: 'varz-slider-arrow is-next', onClick: function () {
				scroll( 1 );
			} }, '›' ),
		] : null;

		return [
			el( be.BlockControls, { group: 'block', key: 'toolbar' }, el( components.ToolbarButton, { icon: 'plus', label: __( 'Add slide', 'varz-builder' ), onClick: addSlide } ) ),
			el( be.InspectorControls, { key: 'inspector' },
				el( components.PanelBody, { title: __( 'Slider', 'varz-builder' ), initialOpen: true, key: 'settings' },
					el( components.TextControl, {
						label: __( 'Name for screen readers', 'varz-builder' ),
						help: __( 'E.g. "Featured projects" - the slider is announced as a carousel with this name.', 'varz-builder' ),
						value: a.label || '',
						onChange: function ( v ) {
							props.setAttributes( { label: v || undefined } );
						},
						__nextHasNoMarginBottom: true,
					} ),
					el( 'div', { style: { height: 12 } } ),
					VIEW.map( function ( v ) {
						return el( components.SelectControl, {
							key: 'view-' + v[ 0 ],
							label: v[ 1 ],
							value: countOf( first[ 'flb' + ( v[ 0 ] ? '-' + v[ 0 ] : '' ) ] ),
							options: counts.map( function ( n ) {
								return { label: n || ( v[ 0 ] ? __( 'Same as wider screens', 'varz-builder' ) : __( 'Default (1)', 'varz-builder' ) ), value: n };
							} ),
							onChange: function ( n ) {
								setView( v[ 0 ], n );
							},
							__nextHasNoMarginBottom: true,
						} );
					} ),
					el( 'div', { style: { height: 12 } } ),
					el( components.ToggleControl, { label: __( 'Arrows', 'varz-builder' ), checked: !! a.arrows, onChange: function ( on ) {
						toggle( 'arrows', on );
					}, __nextHasNoMarginBottom: true } ),
					el( components.ToggleControl, { label: __( 'Dots', 'varz-builder' ), checked: !! a.dots, onChange: function ( on ) {
						toggle( 'dots', on );
					}, __nextHasNoMarginBottom: true } ),
					a.dots ? el( components.SelectControl, {
						label: __( 'Dots look', 'varz-builder' ),
						value: a.dotLook || '',
						options: [
							{ label: __( 'Round', 'varz-builder' ), value: '' },
							{ label: __( 'Pill (active one wider)', 'varz-builder' ), value: 'pill' },
							{ label: __( 'Square', 'varz-builder' ), value: 'square' },
							{ label: __( 'Line', 'varz-builder' ), value: 'line' },
							{ label: __( 'Ring', 'varz-builder' ), value: 'ring' },
							{ label: __( 'Numbers', 'varz-builder' ), value: 'number' },
						],
						onChange: function ( v ) {
							props.setAttributes( { dotLook: v || undefined } );
						},
						__nextHasNoMarginBottom: true,
					} ) : null,
					a.arrows ? el( components.SelectControl, {
						label: __( 'Arrows look', 'varz-builder' ),
						value: SL.arrowLook( a.arrowLook ).look,
						options: [
							{ label: __( 'Round', 'varz-builder' ), value: 'round' },
							{ label: __( 'Square', 'varz-builder' ), value: 'square' },
							{ label: __( 'Outline', 'varz-builder' ), value: 'outline' },
							{ label: __( 'Icon only', 'varz-builder' ), value: 'plain' },
						],
						onChange: function ( v ) {
							var bar = SL.arrowLook( a.arrowLook ).bar;
							props.setAttributes( { arrowLook: ( ( 'round' === v ? '' : v ) + ( bar ? ' bar' : '' ) ).trim() || undefined } );
						},
						__nextHasNoMarginBottom: true,
					} ) : null,
					a.arrows ? el( components.ToggleControl, { label: __( 'Arrows under the slides', 'varz-builder' ), help: __( 'Next to the dots instead of over the slides.', 'varz-builder' ), checked: SL.arrowLook( a.arrowLook ).bar, onChange: function ( on ) {
						var look = SL.arrowLook( a.arrowLook ).look;
						var value = ( 'round' === look ? '' : look ) + ( on ? ' bar' : '' );
						props.setAttributes( { arrowLook: value.trim() || undefined } );
					}, __nextHasNoMarginBottom: true } ) : null,
					el( components.ToggleControl, { label: __( 'Loop', 'varz-builder' ), help: __( 'Arrows go from the last slide to the first.', 'varz-builder' ), checked: typeof a.loop === 'string', onChange: function ( on ) {
						toggle( 'loop', on );
					}, __nextHasNoMarginBottom: true } ),
					el( components.ToggleControl, { label: __( 'Autoplay', 'varz-builder' ), help: __( 'With a pause button; pauses on hover and focus, off for visitors who prefer reduced motion.', 'varz-builder' ), checked: !! a.autoplay, onChange: function ( on ) {
						props.setAttributes( { autoplay: on ? '5000' : undefined } );
					}, __nextHasNoMarginBottom: true } ),
					a.autoplay ? el( components.RangeControl, {
						label: __( 'Seconds per slide', 'varz-builder' ),
						min: 2,
						max: 20,
						value: Math.round( parseInt( a.autoplay, 10 ) / 1000 ),
						onChange: function ( v ) {
							props.setAttributes( { autoplay: String( ( v || 5 ) * 1000 ) } );
						},
						__nextHasNoMarginBottom: true,
					} ) : null
				),
				styleSection( { id: clientId + '-track', title: __( 'Track', 'varz-builder' ), set: 'track', initialOpen: false, style: a.trackStyle, onChange: function ( v ) {
					props.setAttributes( { trackStyle: v } );
				} } ),
				styleSection( { id: clientId + '-root', title: __( 'Spacing', 'varz-builder' ), set: 'stack', initialOpen: false, style: a.style, onChange: function ( v ) {
					props.setAttributes( { style: v } );
				} } )
			),
			el( 'div', Object.assign( { key: 'block' }, blockProps, { 'aria-label': a.label || undefined } ),
				el( 'div', { className: 'varz-slider-wrap' }, el( 'div', trackProps ), arrows ),
				( a.dots || a.autoplay ) ? el( 'div', { className: 'varz-slider-bar' },
					a.autoplay ? el( 'span', { className: 'varz-slider-play', 'aria-hidden': 'true' }, '❚❚' ) : null,
					a.dots ? children.map( function ( c, i ) {
						return el( 'span', { key: c.clientId, className: 'varz-slider-dot' + ( i === 0 ? ' is-active' : '' ), 'aria-hidden': 'true' } );
					} ) : null
				) : null
			),
		];
	}

	wp.blocks.registerBlockType( 'varz/slider', {
		apiVersion: 3,
		title: __( 'VARZ slider', 'varz-builder' ),
		description: __( 'Slides on CSS scroll-snap (swipe works without any script); arrows, dots, mouse drag, autoplay with varz-slider.js.', 'varz-builder' ),
		category: 'design',
		icon: 'slides',
		keywords: [ 'varz', 'slider', 'carousel', 'slideshow', 'interactive' ],
		attributes: {
			style: styleAttribute( '[data-varz-slider]' ),
			label: { type: 'string', source: 'attribute', selector: '[data-varz-slider]', attribute: 'aria-label' },
			autoplay: { type: 'string', source: 'attribute', selector: '[data-varz-slider]', attribute: 'data-vz-autoplay' },
			// "" when present
			loop: { type: 'string', source: 'attribute', selector: '[data-varz-slider]', attribute: 'data-vz-loop' },
			// "button" when present
			arrows: { type: 'string', source: 'attribute', selector: '[data-varz-prev]', attribute: 'type' },
			dots: { type: 'string', source: 'attribute', selector: '[data-varz-dot]', attribute: 'type' },
			// looks of the controls (varz-slider.js data-vz-dots / data-vz-arrows); none = round, over the slides
			dotLook: { type: 'string', source: 'attribute', selector: '[data-varz-slider]', attribute: 'data-vz-dots' },
			arrowLook: { type: 'string', source: 'attribute', selector: '[data-varz-slider]', attribute: 'data-vz-arrows' },
			trackStyle: styleAttribute( '[data-varz-track]' ),
		},
		variations: [ {
			name: 'default',
			title: __( 'VARZ slider', 'varz-builder' ),
			isDefault: true,
			scope: [ 'inserter' ],
			attributes: { style: '', trackStyle: vzSite( SL.track ), arrows: 'button', dots: 'button', loop: '' },
		} ],
		supports: SUPPORTS,
		edit: SliderEdit,
		save: function ( props ) {
			var a = props.attributes;
			var controls = V.siteHtml( SL.controls( { play: !! a.autoplay, dots: !! a.dots, arrows: !! a.arrows, dotLook: a.dotLook, arrowLook: a.arrowLook } ) );
			return el( 'div', be.useBlockProps.save( {
				'data-varz-slider': '',
				'data-vz-autoplay': a.autoplay || undefined,
				'data-vz-loop': typeof a.loop === 'string' ? '' : undefined,
				'data-vz-dots': a.dotLook || undefined,
				'data-vz-arrows': a.arrowLook || undefined,
				'aria-label': a.label || undefined,
				style: a.style || undefined,
			} ),
				el( 'div', { style: vzSite( SL.wrap ) },
					el( 'div', { 'data-varz-track': '', style: a.trackStyle || undefined }, el( be.InnerBlocks.Content ) ),
					a.arrows ? el( RawHTML, null, V.siteHtml( SL.arrows( a.arrowLook ) ) ) : null
				),
				controls ? el( RawHTML, null, controls ) : null
			);
		},
	} );

	/* ---------- gallery (varz-lightbox.js) ---------- */

	var GA = VZB.components.gallery;

	function galleryImage( media ) {
		var sizes = media.sizes || {};
		var thumb = sizes.large || sizes.medium_large || sizes.medium || null;
		return {
			full: media.url,
			url: thumb ? thumb.url : media.url,
			alt: media.alt || '',
			cls: media.id ? 'wp-image-' + media.id : '',
		};
	}

	function GalleryEdit( props ) {
		var a = props.attributes;
		var images = a.images || [];
		var ref = useVerbatimStyle( a.style || '' );
		var blockProps = be.useBlockProps( { ref: ref } );
		// one gallery per block in the viewer
		useEffect( function () {
			if ( ! a.group ) {
				if ( data.dispatch( BE ).__unstableMarkNextChangeAsNotPersistent ) {
					data.dispatch( BE ).__unstableMarkNextChangeAsNotPersistent();
				}
				props.setAttributes( { group: 'gallery-' + Math.random().toString( 36 ).slice( 2, 7 ) } );
			}
		}, [] );
		function onSelect( list ) {
			props.setAttributes( { images: ( list || [] ).map( galleryImage ) } );
		}
		var ids = images.map( function ( img ) {
			var m = /wp-image-(\d+)/.exec( img.cls || '' );
			return m ? +m[ 1 ] : null;
		} ).filter( Boolean );

		if ( ! images.length ) {
			return el( 'div', be.useBlockProps(), el( be.MediaPlaceholder, {
				icon: 'format-gallery',
				labels: { title: __( 'VARZ gallery', 'varz-builder' ), instructions: __( 'Images open in an image viewer (lightbox) on the page.', 'varz-builder' ) },
				accept: 'image/*',
				allowedTypes: [ 'image' ],
				multiple: true,
				onSelect: onSelect,
			} ) );
		}
		return [
			el( be.BlockControls, { group: 'other', key: 'toolbar' }, el( be.MediaUploadCheck, null, el( be.MediaUpload, {
				allowedTypes: [ 'image' ],
				multiple: true,
				gallery: true,
				value: ids,
				onSelect: onSelect,
				render: function ( o ) {
					return el( components.ToolbarButton, { onClick: o.open }, __( 'Edit gallery', 'varz-builder' ) );
				},
			} ) ) ),
			el( be.InspectorControls, { key: 'inspector' },
				styleSection( { id: props.clientId + '-list', title: __( 'Gallery', 'varz-builder' ), set: 'grid', style: a.style, onChange: function ( v ) {
					props.setAttributes( { style: v } );
				} } ),
				styleSection( { id: props.clientId + '-img', title: __( 'Images', 'varz-builder' ), set: 'image', initialOpen: false, style: a.imgStyle, onChange: function ( v ) {
					props.setAttributes( { imgStyle: v } );
				} } )
			),
			el( 'ul', Object.assign( { key: 'block' }, blockProps ), images.map( function ( img, i ) {
				return el( 'li', { key: i },
					styled( 'span', a.linkStyle, {}, [ styled( 'img', a.imgStyle, { key: 'img', src: img.url, alt: img.alt || '' } ) ] )
				);
			} ) ),
		];
	}

	wp.blocks.registerBlockType( 'varz/gallery', {
		apiVersion: 3,
		title: __( 'VARZ gallery', 'varz-builder' ),
		description: __( 'An image grid - a click opens the images in an image viewer (varz-lightbox.js) with arrows, swipe and keyboard.', 'varz-builder' ),
		category: 'design',
		icon: 'format-gallery',
		keywords: [ 'varz', 'gallery', 'lightbox', 'images', 'photos' ],
		attributes: {
			style: styleAttribute( 'ul' ),
			group: { type: 'string', source: 'attribute', selector: 'a', attribute: 'data-varz-lightbox' },
			linkStyle: styleAttribute( 'a' ),
			imgStyle: styleAttribute( 'img' ),
			images: {
				type: 'array',
				source: 'query',
				selector: 'li',
				query: {
					full: { type: 'string', source: 'attribute', selector: 'a', attribute: 'href' },
					url: { type: 'string', source: 'attribute', selector: 'img', attribute: 'src' },
					alt: { type: 'string', source: 'attribute', selector: 'img', attribute: 'alt', default: '' },
					cls: { type: 'string', source: 'attribute', selector: 'img', attribute: 'class' },
					caption: { type: 'string', source: 'attribute', selector: 'a', attribute: 'data-vz-caption' },
				},
				default: [],
			},
		},
		variations: [ {
			name: 'default',
			title: __( 'VARZ gallery', 'varz-builder' ),
			isDefault: true,
			scope: [ 'inserter' ],
			attributes: { style: vzSite( GA.list ), linkStyle: vzSite( GA.link ), imgStyle: vzSite( GA.image ) },
		} ],
		supports: SUPPORTS,
		edit: GalleryEdit,
		save: function ( props ) {
			var a = props.attributes;
			return el( 'ul', be.useBlockProps.save( { 'data-varz-gallery': '', style: a.style || undefined } ), ( a.images || [] ).map( function ( img, i ) {
				return el( 'li', { key: i }, el( 'a', {
					href: img.full,
					'data-varz-lightbox': a.group || '',
					'data-vz-caption': img.caption || undefined,
					style: a.linkStyle || undefined,
				}, el( 'img', {
					src: img.url,
					alt: img.alt || '',
					className: img.cls || undefined,
					loading: 'lazy',
					style: a.imgStyle || undefined,
				} ) ) );
			} ) );
		},
	} );

	/* ---------- builder markup -> VARZ blocks (Custom HTML and VARZ content blocks) ---------- */

	/**
	 * Replaces a block holding builder markup with VARZ blocks (assets/js/convert.js); parts no VARZ block
	 * can reproduce exactly stay as they are in "VARZ content" blocks.
	 */
	VZB.convertBlockToVarz = function ( clientId, html ) {
		// the attribute can be empty while the block still holds its markup (raw source read lazily)
		if ( ! html ) {
			var block = data.select( BE ).getBlock( clientId );
			html = block ? wp.blocks.getBlockContent( block ) : '';
		}
		var result = VZB.convert.htmlToBlocks( html || '' );
		var notices = data.dispatch( 'core/notices' );
		var only = result.blocks.length === 1 && result.blocks[ 0 ].name === 'varz/content';
		if ( ! result.blocks.length || only ) {
			notices.createInfoNotice( __( 'Nothing to convert: this markup has no parts that VARZ blocks can reproduce exactly.', 'varz-builder' ), { type: 'snackbar' } );
			return;
		}
		data.dispatch( BE ).replaceBlocks( clientId, result.blocks );
		notices.createSuccessNotice( result.kept
			? wp.i18n.sprintf( /* translators: %d: number of parts kept as VARZ content */ wp.i18n._n( 'Converted to VARZ blocks - %d part kept as VARZ content (edit it with the builder).', 'Converted to VARZ blocks - %d parts kept as VARZ content (edit them with the builder).', result.kept, 'varz-builder' ), result.kept )
			: __( 'Converted to VARZ blocks.', 'varz-builder' ), { type: 'snackbar' } );
	};

	/* ---------- posts: any public post type as a grid, list or carousel (rendered on the server) ---------- */

	var POSTS = window.varzBuilderPosts || { types: [] };

	function PostsTerms( props ) {
		var tax = props.taxonomy;
		var terms = wp.data.useSelect( function ( select ) {
			return tax && tax.restOk ? select( 'core' ).getEntityRecords( 'taxonomy', tax.slug, { per_page: 100, hide_empty: true, _fields: 'id,name' } ) : null;
		}, [ tax && tax.slug ] );
		if ( ! tax ) {
			return null;
		}
		if ( ! terms ) {
			return el( components.Spinner );
		}
		var chosen = props.value || [];
		return el( 'div', { className: 'varz-posts-terms' }, terms.length ? terms.map( function ( term ) {
			return el( components.CheckboxControl, {
				key: term.id,
				label: term.name,
				checked: chosen.indexOf( term.id ) > -1,
				onChange: function ( on ) {
					props.onChange( on ? chosen.concat( [ term.id ] ) : chosen.filter( function ( id ) {
						return id !== term.id;
					} ) );
				},
				__nextHasNoMarginBottom: true,
			} );
		} ) : el( 'p', {}, __( 'No terms yet.', 'varz-builder' ) ) );
	}

	wp.blocks.registerBlockType( 'varz/posts', {
		apiVersion: 3,
		title: __( 'VARZ posts', 'varz-builder' ),
		description: __( 'The latest posts, pages, products or any other public type - as a grid, a list or a carousel. VARZ styles only.', 'varz-builder' ),
		category: 'design',
		icon: 'grid-view',
		keywords: [ 'varz', 'posts', 'latest', 'blog', 'query', 'carousel', 'grid' ],
		attributes: Object.assign( {}, POSTS.attributes || {}, { varzShow: { type: 'object' } } ),
		// rendered on the server: only the attributes it declares (no anchor)
		supports: { html: false, className: false, customClassName: false, customCSS: false },
		edit: function ( props ) {
			var a = props.attributes;
			var set = props.setAttributes;
			var blockProps = be.useBlockProps();
			var type = POSTS.types.filter( function ( t ) {
				return t.slug === a.postType;
			} )[ 0 ] || POSTS.types[ 0 ] || { taxonomies: [] };
			var taxonomy = type.taxonomies.filter( function ( t ) {
				return t.slug === a.taxonomy;
			} )[ 0 ];
			var C = components;
			var toggle = function ( key, label ) {
				return el( C.ToggleControl, { label: label, checked: !! a[ key ], onChange: function ( v ) {
					var next = {};
					next[ key ] = v;
					set( next );
				}, __nextHasNoMarginBottom: true } );
			};
			var range = function ( key, label, min, max ) {
				return el( C.RangeControl, { label: label, value: a[ key ], min: min, max: max, onChange: function ( v ) {
					var next = {};
					next[ key ] = v;
					set( next );
				}, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } );
			};
			var select = function ( key, label, options ) {
				return el( C.SelectControl, { label: label, value: a[ key ], options: options, onChange: function ( v ) {
					var next = {};
					next[ key ] = v;
					set( next );
				}, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } );
			};
			var text = function ( key, label, help ) {
				return el( C.TextControl, { label: label, help: help, value: a[ key ], onChange: function ( v ) {
					var next = {};
					next[ key ] = v;
					set( next );
				}, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } );
			};
			var carousel = a.layout === 'carousel';
			return [
				el( be.InspectorControls, { key: 'controls' },
					el( C.PanelBody, { title: __( 'Items', 'varz-builder' ) },
						el( C.SelectControl, {
							label: __( 'Content type', 'varz-builder' ),
							value: a.postType,
							options: POSTS.types.map( function ( t ) {
								return { value: t.slug, label: t.label };
							} ),
							onChange: function ( v ) {
								set( { postType: v, taxonomy: '', terms: [] } );
							},
							__nextHasNoMarginBottom: true,
							__next40pxDefaultSize: true,
						} ),
						range( 'number', __( 'Number of items', 'varz-builder' ), 1, 24 ),
						select( 'orderBy', __( 'Order by', 'varz-builder' ), [
							{ value: 'date', label: __( 'Date', 'varz-builder' ) },
							{ value: 'modified', label: __( 'Last modified', 'varz-builder' ) },
							{ value: 'title', label: __( 'Title', 'varz-builder' ) },
							{ value: 'menu_order', label: __( 'Page order', 'varz-builder' ) },
							{ value: 'comment_count', label: __( 'Comments', 'varz-builder' ) },
							{ value: 'rand', label: __( 'Random', 'varz-builder' ) },
						] ),
						select( 'order', __( 'Order', 'varz-builder' ), [
							{ value: 'desc', label: __( 'Newest / Z-A first', 'varz-builder' ) },
							{ value: 'asc', label: __( 'Oldest / A-Z first', 'varz-builder' ) },
						] ),
						range( 'offset', __( 'Skip the first', 'varz-builder' ), 0, 20 ),
						toggle( 'excludeCurrent', __( 'Leave out the page being viewed', 'varz-builder' ) ),
						type.taxonomies.length ? el( C.SelectControl, {
							label: __( 'Only from', 'varz-builder' ),
							value: a.taxonomy,
							options: [ { value: '', label: __( 'All items', 'varz-builder' ) } ].concat( type.taxonomies.map( function ( t ) {
								return { value: t.slug, label: t.label };
							} ) ),
							onChange: function ( v ) {
								set( { taxonomy: v, terms: [] } );
							},
							__nextHasNoMarginBottom: true,
							__next40pxDefaultSize: true,
						} ) : null,
						el( PostsTerms, { taxonomy: taxonomy, value: a.terms, onChange: function ( v ) {
							set( { terms: v } );
						} } ),
						text( 'emptyText', __( 'Text when there are no items', 'varz-builder' ), __( 'Empty: the block shows nothing.', 'varz-builder' ) )
					),
					el( C.PanelBody, { title: __( 'Layout', 'varz-builder' ) },
						select( 'layout', __( 'Layout', 'varz-builder' ), [
							{ value: 'grid', label: __( 'Grid of cards', 'varz-builder' ) },
							{ value: 'list', label: __( 'List - image on the side', 'varz-builder' ) },
							{ value: 'carousel', label: __( 'Carousel', 'varz-builder' ) },
						] ),
						a.layout !== 'list' ? [
							range( 'columns', carousel ? __( 'Cards in view - desktop', 'varz-builder' ) : __( 'Columns - desktop', 'varz-builder' ), 1, 6 ),
							range( 'columnsTablet', carousel ? __( 'Cards in view - tablet', 'varz-builder' ) : __( 'Columns - tablet', 'varz-builder' ), 1, 4 ),
							range( 'columnsPhone', carousel ? __( 'Cards in view - phone', 'varz-builder' ) : __( 'Columns - phone', 'varz-builder' ), 1, 2 ),
						] : null,
						text( 'gap', __( 'Space between cards', 'varz-builder' ), __( 'E.g. 24px, 2rem.', 'varz-builder' ) ),
						carousel ? [
							toggle( 'arrows', __( 'Arrows', 'varz-builder' ) ),
							toggle( 'dots', __( 'Dots', 'varz-builder' ) ),
							range( 'autoplay', __( 'Autoplay (seconds, 0: off)', 'varz-builder' ), 0, 15 ),
							toggle( 'loop', __( 'Loop', 'varz-builder' ) ),
						] : null
					),
					el( C.PanelBody, { title: __( 'Card parts', 'varz-builder' ), initialOpen: false },
						toggle( 'showImage', __( 'Featured image', 'varz-builder' ) ),
						a.showImage ? select( 'imageRatio', __( 'Image shape', 'varz-builder' ), [
							{ value: '3/2', label: '3:2' }, { value: '4/3', label: '4:3' }, { value: '16/9', label: '16:9' },
							{ value: '1', label: '1:1' }, { value: '3/4', label: '3:4' }, { value: 'auto', label: __( 'As uploaded', 'varz-builder' ) },
						] ) : null,
						toggle( 'showTerm', __( 'Category (or the type\'s first category-like term)', 'varz-builder' ) ),
						toggle( 'showTitle', __( 'Title', 'varz-builder' ) ),
						a.showTitle ? select( 'titleTag', __( 'Title tag', 'varz-builder' ), [
							{ value: 'h2', label: 'H2' }, { value: 'h3', label: 'H3' }, { value: 'h4', label: 'H4' }, { value: 'p', label: __( 'Paragraph', 'varz-builder' ) },
						] ) : null,
						toggle( 'showExcerpt', __( 'Excerpt', 'varz-builder' ) ),
						a.showExcerpt ? range( 'excerptWords', __( 'Excerpt words', 'varz-builder' ), 5, 60 ) : null,
						toggle( 'showDate', __( 'Date', 'varz-builder' ) ),
						toggle( 'showAuthor', __( 'Author', 'varz-builder' ) ),
						toggle( 'showReading', __( 'Reading time', 'varz-builder' ) ),
						text( 'readMore', __( '"Read more" link', 'varz-builder' ), __( 'Its text, e.g. "Read article". Empty: no link.', 'varz-builder' ) )
					),
					styleSection( { id: props.clientId + '-posts', title: __( 'Wrapper', 'varz-builder' ), set: 'posts', style: a.style, initialOpen: false, onChange: function ( v ) {
						set( { style: v } );
					} } ),
					styleSection( { id: props.clientId + '-card', title: __( 'Cards', 'varz-builder' ), set: 'column', style: a.cardStyle, initialOpen: false, onChange: function ( v ) {
						set( { cardStyle: v } );
					} } ),
					styleSection( { id: props.clientId + '-title', title: __( 'Titles', 'varz-builder' ), set: 'text', style: a.titleStyle, initialOpen: false, onChange: function ( v ) {
						set( { titleStyle: v } );
					} } )
				),
				el( 'div', Object.assign( { key: 'preview' }, blockProps ),
					el( wp.serverSideRender, { block: 'varz/posts', attributes: a, httpMethod: 'POST' } )
				),
			];
		},
		save: function () {
			return null;
		},
	} );

	// "Convert to VARZ blocks" in the toolbar of Custom HTML blocks
	wp.hooks.addFilter( 'editor.BlockEdit', 'varz-builder/convert-html', function ( BlockEdit ) {
		return function ( props ) {
			if ( props.name !== 'core/html' || ! props.isSelected ) {
				return el( BlockEdit, props );
			}
			return [
				el( BlockEdit, Object.assign( { key: 'edit' }, props ) ),
				el( be.BlockControls, { key: 'convert', group: 'other' }, el( components.ToolbarButton, {
					icon: 'layout',
					label: __( 'Convert to VARZ blocks', 'varz-builder' ),
					showTooltip: true,
					onClick: function () {
						VZB.convertBlockToVarz( props.clientId, props.attributes.content );
					},
				} ) ),
			];
		};
	} );
}( window.wp, window.varzBuilderStyle ) );
