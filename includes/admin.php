<?php
/**
 * "Edit with VARZ" entry points in the admin: list row actions, block editor and classic editor.
 * (The admin bar link - front end too - is in admin-bar.php.)
 */

defined( 'ABSPATH' ) || exit;

function varz_builder_row_action( array $actions, WP_Post $post ): array {
	if ( varz_builder_user_can_edit( $post ) && 'trash' !== $post->post_status ) {
		$actions['varz_builder'] = sprintf(
			'<a href="%s">%s</a>',
			esc_url( varz_builder_editor_url( $post ) ),
			esc_html__( 'Edit with VARZ', 'varz-builder' )
		);
	}
	return $actions;
}
add_filter( 'page_row_actions', 'varz_builder_row_action', 10, 2 );
add_filter( 'post_row_actions', 'varz_builder_row_action', 10, 2 );

//block editor - button in the header toolbar (status panel fallback)
add_action( 'enqueue_block_editor_assets', function () {
	// the post editor only - the widgets and site editors use the block editor too
	$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
	if ( ! $screen || 'post' !== $screen->base ) {
		return;
	}
	$post = get_post();
	if ( ! $post || ! varz_builder_user_can_edit( $post ) ) {
		return;
	}
	wp_enqueue_script(
		'varz-builder-block-editor',
		VARZ_BUILDER_URL . 'assets/js/block-editor.js',
		[ 'wp-plugins', 'wp-element', 'wp-components', 'wp-data', 'wp-editor' ],
		VARZ_BUILDER_VERSION,
		true
	);
	wp_localize_script( 'varz-builder-block-editor', 'varzBuilderBlockEditor', [
		'url'   => varz_builder_editor_url( $post ),
		'label' => __( 'Edit with VARZ', 'varz-builder' ),
	] );
} );

//classic editor - a button in the title line, next to "Add New" (assets/js/classic-editor.js)
add_action( 'admin_enqueue_scripts', function ( $hook ) {
	if ( 'post.php' !== $hook && 'post-new.php' !== $hook ) {
		return;
	}
	$post = get_post();
	if ( ! $post || use_block_editor_for_post( $post ) || ! varz_builder_user_can_edit( $post ) ) {
		return;
	}
	wp_enqueue_script( 'varz-builder-classic-editor', VARZ_BUILDER_URL . 'assets/js/classic-editor.js', [], VARZ_BUILDER_VERSION, true );
	wp_localize_script( 'varz-builder-classic-editor', 'varzBuilderClassic', [
		'url'   => varz_builder_editor_url( $post ),
		'label' => __( 'Edit with VARZ', 'varz-builder' ),
	] );
} );

//classic editor - and in the Publish box
add_action( 'post_submitbox_misc_actions', function ( WP_Post $post ) {
	if ( ! varz_builder_user_can_edit( $post ) ) {
		return;
	}
	printf(
		'<div class="misc-pub-section"><a class="button" href="%s">%s</a></div>',
		esc_url( varz_builder_editor_url( $post ) ),
		esc_html__( 'Edit with VARZ', 'varz-builder' )
	);
} );
