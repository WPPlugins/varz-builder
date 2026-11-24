/**
 * "VARZ content" block (varz/content): VARZ markup inside block editor content, like the Classic block.
 *
 * - save: the markup as is (attribute source "raw") - the front end shows exactly what the builder made;
 * - edit: live preview + "Edit with VARZ", which opens the whole builder UI in a full screen overlay
 *   in block mode. Protocol (postMessage, same origin):
 *     builder -> here  { source: 'varz-builder', type: 'ready' | 'apply' (html) | 'close' }
 *     here -> builder  { source: 'varz-block', type: 'load', html }
 */
( function ( wp, cfg ) {
	if ( ! wp || ! wp.blocks || ! cfg ) {
		return;
	}
	var el = wp.element.createElement;
	var RawHTML = wp.element.RawHTML;
	var __ = wp.i18n.__;
	var blockEditor = wp.blockEditor;
	var components = wp.components;

	var icon = el(
		'svg',
		{ viewBox: '0 0 24 24', width: 24, height: 24, xmlns: 'http://www.w3.org/2000/svg' },
		el( 'path', { d: 'M4 4h16v4H4zM4 10h7v10H4zM13 10h7v4h-7zM13 16h7v4h-7z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' } )
	);

	/**
	 * Opens the builder over the block editor for one block's markup.
	 *
	 * @param {string}   html    current markup.
	 * @param {Function} onApply called with the new markup on every Apply / Done.
	 */
	function openBuilder( html, onApply ) {
		var origin = window.location.origin;
		var overlay = document.createElement( 'div' );
		var frame = document.createElement( 'iframe' );
		var opener = document.activeElement;

		overlay.className = 'varz-block-builder';
		overlay.setAttribute( 'role', 'dialog' );
		overlay.setAttribute( 'aria-modal', 'true' );
		overlay.setAttribute( 'aria-label', __( 'VARZ Builder', 'varz-builder' ) );
		overlay.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#1d2327;';
		frame.style.cssText = 'display:block;width:100%;height:100%;border:0;';
		frame.title = __( 'VARZ Builder', 'varz-builder' );
		frame.src = cfg.url + ( cfg.url.indexOf( '?' ) > -1 ? '&' : '?' ) + 't=' + Date.now();
		overlay.appendChild( frame );
		document.body.appendChild( overlay );
		document.documentElement.style.overflow = 'hidden';

		function close() {
			window.removeEventListener( 'message', onMessage );
			overlay.remove();
			document.documentElement.style.overflow = '';
			if ( opener && opener.focus ) {
				opener.focus();
			}
		}

		function onMessage( e ) {
			if ( e.origin !== origin || e.source !== frame.contentWindow || ! e.data || e.data.source !== 'varz-builder' ) {
				return;
			}
			if ( e.data.type === 'ready' ) {
				frame.contentWindow.postMessage( { source: 'varz-block', type: 'load', html: html }, origin );
			} else if ( e.data.type === 'apply' ) {
				html = String( e.data.html || '' );
				onApply( html );
			} else if ( e.data.type === 'close' ) {
				close();
			}
		}
		window.addEventListener( 'message', onMessage );
		frame.focus();
	}

	/** the builder canvas is the post preview - a brand new post has to exist as a draft first */
	function withSavedPost( run ) {
		var editor = wp.data.select( 'core/editor' );
		var post = editor && editor.getCurrentPost();
		if ( post && post.status === 'auto-draft' ) {
			wp.data.dispatch( 'core/editor' ).savePost().then( run );
			return;
		}
		run();
	}

	function Edit( props ) {
		var content = props.attributes.content || '';
		var blockProps = blockEditor.useBlockProps( { className: 'varz-content-block' } );

		function open() {
			withSavedPost( function () {
				openBuilder( content, function ( html ) {
					props.setAttributes( { content: html } );
				} );
			} );
		}

		var toolbar = cfg.canEdit ? el(
			blockEditor.BlockControls,
			{ group: 'block' },
			el( components.ToolbarButton, { icon: 'edit', label: __( 'Edit with VARZ', 'varz-builder' ), onClick: open, showTooltip: true } ),
			window.VZB && VZB.convertBlockToVarz && content.trim() ? el( components.ToolbarButton, {
				icon: 'layout',
				label: __( 'Convert to VARZ blocks', 'varz-builder' ),
				showTooltip: true,
				onClick: function () {
					VZB.convertBlockToVarz( props.clientId, content );
				},
			} ) : null
		) : null;

		if ( ! content.trim() ) {
			return el( 'div', blockProps, toolbar, el(
				components.Placeholder,
				{
					icon: icon,
					label: __( 'VARZ content', 'varz-builder' ),
					instructions: cfg.canEdit
						? __( 'Build this part of the page visually: VARZ Builder opens with only this block.', 'varz-builder' )
						: __( 'Editing this block needs the permission to add unfiltered HTML.', 'varz-builder' ),
				},
				cfg.canEdit ? el( components.Button, { variant: 'primary', onClick: open }, __( 'Edit with VARZ', 'varz-builder' ) ) : null
			) );
		}

		return el(
			'div',
			Object.assign( {}, blockProps, {
				onDoubleClick: cfg.canEdit ? open : undefined,
				title: cfg.canEdit ? __( 'Double click to edit with VARZ', 'varz-builder' ) : undefined,
			} ),
			toolbar,
			// markup as on the front end; clicks select the block instead of following links
			el( 'div', { className: 'varz-content-block__preview' }, el( RawHTML, null, content ) ),
			cfg.canEdit && props.isSelected ? el(
				components.Button,
				{ variant: 'primary', className: 'varz-content-block__edit', onClick: open },
				__( 'Edit with VARZ', 'varz-builder' )
			) : null
		);
	}

	wp.blocks.registerBlockType( 'varz/content', {
		apiVersion: 3,
		title: __( 'VARZ content', 'varz-builder' ),
		description: __( 'Build this part of the page visually with VARZ Builder.', 'varz-builder' ),
		category: 'design',
		icon: icon,
		keywords: [ 'varz', 'builder', 'html' ],
		attributes: {
			content: { type: 'string', source: 'raw' },
		},
		supports: { html: false, className: false, customClassName: false },
		edit: Edit,
		save: function ( props ) {
			return el( RawHTML, null, props.attributes.content );
		},
	} );
}( window.wp, window.varzBuilderBlock ) );
