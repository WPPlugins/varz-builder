/* "Edit with VARZ" button in the block editor header toolbar (falls back to the post status panel) */
( function ( wp, cfg ) {
	if ( ! wp || ! wp.plugins || ! cfg ) {
		return;
	}
	var el = wp.element.createElement;
	var useState = wp.element.useState;
	var useEffect = wp.element.useEffect;
	var createPortal = wp.element.createPortal;
	var PostStatusInfo = ( wp.editor && wp.editor.PluginPostStatusInfo ) || ( wp.editPost && wp.editPost.PluginPostStatusInfo );

	//no slot for the header toolbar - its left part has had these classes since WP 6.5 (and before)
	var TOOLBAR = '.editor-document-tools__left, .edit-post-header-toolbar__left';

	function openBuilder() {
		var editor = wp.data.select( 'core/editor' );
		var dispatch = wp.data.dispatch( 'core/editor' );
		//unsaved block editor changes would overwrite the builder (or be lost) - save first
		if ( editor.isEditedPostDirty() ) {
			dispatch.savePost().then( function () {
				window.location.href = cfg.url;
			} );
			return;
		}
		window.location.href = cfg.url;
	}

	function button( style ) {
		return el( wp.components.Button, {
			variant: 'primary',
			onClick: openBuilder,
			size: 'compact',
			className: 'varz-builder-edit-button',
			style: style,
		}, cfg.label );
	}

	//the toolbar mounts after the plugin and is re-created when switching modes - follow it
	function useToolbar() {
		var state = useState( null );
		var node = state[ 0 ];
		var setNode = state[ 1 ];
		useEffect( function () {
			function find() {
				var found = document.querySelector( TOOLBAR );
				setNode( function ( prev ) {
					return prev === found ? prev : found;
				} );
			}
			find();
			var observer = new MutationObserver( find );
			observer.observe( document.body, { childList: true, subtree: true } );
			return function () {
				observer.disconnect();
			};
		}, [] );
		return node;
	}

	wp.plugins.registerPlugin( 'varz-builder', {
		render: function () {
			var toolbar = useToolbar();
			if ( toolbar && createPortal ) {
				return createPortal( button( { marginInlineStart: '8px' } ), toolbar );
			}
			return PostStatusInfo ? el( PostStatusInfo, null, button() ) : null;
		},
	} );
} )( window.wp, window.varzBuilderBlockEditor );
