<?php
/**
 * Full screen editor: wp-admin/post.php?post=<id>&action=varz_builder
 */

defined( 'ABSPATH' ) || exit;

add_action( 'post_action_varz_builder', function ( $post_id ) {
	$post = get_post( $post_id );
	if ( ! $post || ! varz_builder_user_can_edit( $post ) ) {
		wp_die( esc_html__( 'Sorry, you are not allowed to edit this item with VARZ Builder.', 'varz-builder' ), 403 );
	}

	//new posts from "Add New" are auto-drafts - make them real drafts so they have a preview URL
	//(block mode: the block editor saves the draft before it opens the builder)
	if ( 'auto-draft' === $post->post_status && ! varz_builder_is_block_mode() ) {
		wp_update_post( [
			'ID'          => $post->ID,
			'post_status' => 'draft',
			// core titles new auto-drafts "Auto Draft" - start untitled
			'post_title'  => '',
		] );
		$post = get_post( $post->ID );
	}

	varz_builder_enqueue_editor_assets( $post );
	//this screen skips the enqueue hooks that normally unhook the deprecated emoji printer (notice with WP_DEBUG)
	remove_action( 'wp_print_styles', 'print_emoji_styles' );
	nocache_headers();
	require VARZ_BUILDER_DIR . 'templates/editor.php';
	exit;
} );

/**
 * Block mode (…&action=varz_builder&varz_block=1): the builder runs in an overlay of the block editor
 * and edits one "VARZ content" block - markup in and out via postMessage, nothing is saved to the post.
 */
function varz_builder_is_block_mode(): bool {
	$nonce = isset( $_GET['_vzbnonce'] ) ? sanitize_text_field( wp_unslash( $_GET['_vzbnonce'] ) ) : '';
	// the block editor's overlay asks for it (includes/block.php: the nonce)
	return ! empty( $_GET['varz_block'] ) && wp_verify_nonce( $nonce, 'varz_builder_block' );
}

function varz_builder_enqueue_editor_assets( WP_Post $post ): void {
	// the icon set for the Icon element (menu-icons.php loads it only while menu item icons are on)
	require_once VARZ_BUILDER_DIR . 'includes/icons.php';
	$url = VARZ_BUILDER_URL . 'assets/';
	$ver = VARZ_BUILDER_VERSION;

	varz_builder_register_varz_assets();
	wp_enqueue_media( [ 'post' => $post->ID ] );

	wp_enqueue_style( 'varz-builder-editor', $url . 'css/editor.css', [ 'varz', 'varz-builder-value-editors' ], $ver );

	wp_register_script( 'varz-builder-style-attr', $url . 'js/style-attr.js', [], $ver, true );
	wp_localize_script( 'varz-builder-style-attr', 'varzBuilderVars', varz_builder_vars_data() );
	wp_register_script( 'varz-builder-props', $url . 'js/props.js', [ 'wp-i18n' ], $ver, true );
	wp_register_script( 'varz-builder-icons', $url . 'js/icons.js', [], $ver, true );
	wp_register_script( 'varz-builder-markdown', $url . 'js/markdown.js', [], $ver, true );
	wp_register_script( 'varz-builder-tokens', $url . 'js/tokens.js', [], $ver, true );
	if ( ! wp_script_is( 'varz-builder-components', 'registered' ) ) {
		wp_register_script( 'varz-builder-components', $url . 'js/components.js', [], $ver, true );
	}
	wp_register_script( 'varz-builder-library', $url . 'js/library.js', [ 'wp-i18n', 'varz-builder-tokens', 'varz-builder-components' ], $ver, true );
	// the countdown element: the site's time zone ("Europe/Kyiv" or "+02:00") turns its date into a moment
	wp_add_inline_script( 'varz-builder-components', 'window.varzBuilderTimezone=' . wp_json_encode( wp_timezone_string() ) . ';', 'before' );
	// the Library window (sections, pages, patterns - asked for from the server when it first opens)
	wp_enqueue_style( 'varz-builder-library-window', $url . 'css/library-window.css', [ 'varz-builder-editor' ], $ver );
	wp_register_script( 'varz-builder-library-window', $url . 'js/library-window.js', [ 'wp-i18n', 'varz-builder-icons' ], $ver, true );
	wp_register_script( 'varz-builder-global', $url . 'js/global.js', [ 'wp-i18n', 'varz-builder-props', 'varz-builder-style-attr', 'varz-builder-tokens' ], $ver, true );
	wp_enqueue_script(
		'varz-builder-editor',
		$url . 'js/editor.js',
		[ 'wp-i18n', 'varz-builder-icons', 'varz-builder-markdown', 'varz-builder-style-attr', 'varz-builder-button-icon', 'varz-builder-props', 'varz-builder-library', 'varz-builder-library-window', 'varz-builder-global', 'varz-builder-value-editors', 'media-editor' ],
		$ver,
		true
	);
	// display conditions (the element panel's Conditions section) and the posts element's choices
	wp_enqueue_script( 'varz-builder-conditions' );
	// one global for the posts element (editor.js) and the block (blocks.js, saving as VARZ blocks)
	$posts_data = varz_builder_posts_editor_data();
	wp_localize_script( 'varz-builder-editor', 'varzBuilderPosts', $posts_data );
	wp_localize_script( 'varz-builder-blocks', 'varzBuilderPosts', $posts_data );
	// JavaScript translations (languages/plugins/varz-builder-{locale}-{hash}.json)
	foreach ( [ 'varz-builder-props', 'varz-builder-library', 'varz-builder-library-window', 'varz-builder-global', 'varz-builder-editor' ] as $handle ) {
		wp_set_script_translations( $handle, 'varz-builder' );
	}

	// saving as VARZ blocks: the block definitions turn the markup into blocks (assets/js/convert.js)
	$save_as = varz_builder_is_block_mode() ? 'html' : varz_builder_save_as();
	if ( 'blocks' === $save_as ) {
		wp_localize_script( 'varz-builder-block', 'varzBuilderBlock', [ 'canEdit' => false, 'url' => '' ] );
		wp_localize_script( 'varz-builder-blocks', 'varzBuilderStyle', varz_builder_style_config() );
		wp_enqueue_script( 'varz-builder-block' );
		wp_enqueue_script( 'varz-builder-blocks' );
		wp_enqueue_script( 'varz-builder-convert' );
	}
	$editable = varz_builder_is_block_mode() ? [ 'raw' => [], 'html' => '', 'converted' => false ] : varz_builder_get_editable_html( $post );
	// the markup to edit goes to the editor as data (JSON) - the canvas prints an empty content area. The builder
	// edits plain variable names: a prefixed site's content is converted here.
	$page_html = (string) $editable['html'];
	if ( '' !== $page_html && varz_builder_prefixed() ) {
		$count     = 0;
		$page_html = varz_builder_convert_html( $page_html, false, $count, true );
	}

	$type = get_post_type_object( $post->post_type );
	wp_localize_script( 'varz-builder-editor', 'varzBuilderConfig', [
		'saveAs'     => $save_as,
		// blocks from the block editor, by marker number - kept as they are when unchanged
		'rawBlocks'  => (object) $editable['raw'],
		'converted'  => (bool) $editable['converted'],
		'postId'     => $post->ID,
		'title'      => 'auto-draft' === $post->post_status ? '' : $post->post_title,
		'status'     => $post->post_status,
		'postType'   => $type->labels->singular_name,
		'canPublish' => current_user_can( $type->cap->publish_posts ),
		'canvasUrl'  => varz_builder_is_block_mode() ? add_query_arg( 'varz_builder_block', '1', varz_builder_canvas_url( $post ) ) : varz_builder_canvas_url( $post ),
		'blockMode'  => varz_builder_is_block_mode(),
		'viewUrl'    => get_permalink( $post ),
		// the Cookie / notice bar's link (Settings > Privacy); empty: '#'
		'privacyUrl' => get_privacy_policy_url(),
		'editUrl'    => get_edit_post_link( $post, 'raw' ),
		'revisionsUrl' => varz_builder_revisions_url( $post ),
		'exitUrl'    => admin_url( 'edit.php?post_type=' . $post->post_type ),
		'saveUrl'    => rest_url( 'varz-builder/v1/posts/' . $post->ID ),
		'nonce'      => wp_create_nonce( 'wp_rest' ),
		'restRoot'   => esc_url_raw( rest_url() ),
		'global'     => varz_builder_get_global(),
		'themeSync'  => varz_builder_theme_sync(),
		'canGlobal'  => varz_builder_user_can_edit_global(),
		// "Page HTML" export: the framework from this site's copy (the plugin's own files) - plain names (the
		// builder's markup), this site's breakpoints, with the reset (a page of its own); the components it uses
		// (varz_builder_component_assets).
		'varzCss'    => VARZ_BUILDER_URL . 'assets/vendor/css/varz' . ( 'slim' === varz_builder_settings()['breakpoints'] ? '-slim' : '' ) . '.css',
		'varzJs'     => VARZ_BUILDER_URL . 'assets/vendor/varz.js',
		'exportAssets' => varz_builder_export_assets(),
		'settings'     => varz_builder_settings(),
		'breakpoints'  => varz_builder_breakpoint_keys(),
		'tokensUrl'    => varz_builder_settings()['tokens'] ? varz_builder_tokens_url() : '',
		// the Library window: its data (REST, when it first opens) and the previews' document
		'library'      => [
			'url'     => rest_url( 'varz-builder/v1/library' ),
			'preview' => varz_builder_library_preview_url(),
		],
		'icons'        => varz_builder_editor_icons(),
		// "Add your own icon" under the icon pickers: the theme's Customizer > Icons with the VARZ theme, else
		// VARZ > Settings - only for users who can open it
		'iconsAddUrl'  => varz_builder_icons_add_url(),
		// forms: the recipients' keys and names only (addresses stay on the server)
		'formRecipients' => array_map( fn( $r ) => [ 'key' => $r['key'], 'label' => $r['label'] ? $r['label'] : $r['key'] ], varz_builder_forms_settings()['recipients'] ),
		'formsUrl'       => admin_url( 'admin.php?page=varz-builder' ),
	] );
	// the markup as JSON: wp_localize_script() decodes HTML entities in its strings - the text "&lt;p&gt;" of a
	// code sample would become a real <p> element.
	wp_add_inline_script( 'varz-builder-editor', 'varzBuilderConfig.pageHtml = ' . wp_json_encode( $page_html ) . ';', 'before' );
}
