<?php
/**
 * "VARZ content" block (varz/content): a piece of builder markup inside any block editor content,
 * like the Classic block is a classic editor inside the block editor.
 *
 * - The markup is saved as is between the block comments (attribute source "raw", as core/html),
 *   so the front end renders exactly what the builder made - no render callback, no meta.
 * - In the block editor it shows a live preview; "Edit with VARZ" opens the whole builder UI in an
 *   overlay in block mode (only this block's markup is edited, Apply hands it back to the block).
 * - Editing follows the builder access settings (VARZ > Settings: post types, roles).
 */

defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
	wp_register_script(
		'varz-builder-block',
		VARZ_BUILDER_URL . 'assets/js/block.js',
		[ 'wp-blocks', 'wp-block-editor', 'wp-element', 'wp-components', 'wp-data', 'wp-i18n' ],
		VARZ_BUILDER_VERSION,
		true
	);
	wp_set_script_translations( 'varz-builder-block', 'varz-builder' );
	wp_register_style( 'varz-builder-block-editor', VARZ_BUILDER_URL . 'assets/css/block-editor.css', [], VARZ_BUILDER_VERSION );

	register_block_type(
		'varz/content',
		[
			'api_version'   => 3,
			'title'         => __( 'VARZ content', 'varz-builder' ),
			'description'   => __( 'Build this part of the page visually with VARZ Builder.', 'varz-builder' ),
			'category'      => 'design',
			'keywords'      => [ 'varz', 'builder', 'html' ],
			'attributes'    => [
				'content' => [
					'type'   => 'string',
					'source' => 'raw',
				],
			],
			'supports'      => [
				'html'            => false,
				'className'       => false,
				'customClassName' => false,
			],
			'editor_script' => 'varz-builder-block',
			'editor_style'  => 'varz-builder-block-editor',
		]
	);
} );

/**
 * Block editor: builder URL and capability for the block's "Edit with VARZ".
 */
add_action( 'enqueue_block_editor_assets', function () {
	$post = get_post();
	wp_localize_script( 'varz-builder-block', 'varzBuilderBlock', [
		'canEdit' => $post && varz_builder_user_can_edit( $post ),
		'url'     => $post ? add_query_arg(
			[
				'varz_block' => '1',
				'_vzbnonce'  => wp_create_nonce( 'varz_builder_block' ),
			],
			varz_builder_editor_url( $post )
		) : '',
	] );
} );

/**
 * The block preview needs the framework inside the editor canvas. The varz theme adds it as an
 * editor style already, other themes get the plugin's copy (styles only, no scripts in the editor).
 */
add_action( 'enqueue_block_assets', function () {
	if ( ! is_admin() || current_theme_supports( 'varz' ) ) {
		return;
	}
	// the Customizer and the Widgets screen draw their block editor in the admin page itself, not in a canvas
	// frame: the framework's reset would restyle WordPress's own fields there (text areas, selects ...)
	global $pagenow;
	if ( in_array( $pagenow, [ 'customize.php', 'widgets.php' ], true ) ) {
		return;
	}
	varz_builder_register_varz_assets();
	wp_enqueue_style( 'varz' );
	if ( varz_builder_settings()['tokens'] ) {
		wp_enqueue_style( 'varz-tokens' );
	}
} );
