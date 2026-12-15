<?php
/**
 * Canvas mode: the real front-end page (theme header/footer included) loaded inside the editor iframe.
 *
 * ?varz_builder_canvas=<post_id> on the post preview URL:
 * - the post content is replaced by its raw editable markup wrapped in [data-vzb-root];
 * - the admin bar is hidden, the page is never cached.
 * Only the [data-vzb-root] subtree is editable, everything else is theme context.
 */

defined( 'ABSPATH' ) || exit;

function varz_builder_canvas_post_id(): int {
	static $id = null;
	if ( null !== $id ) {
		return $id;
	}
	$id = 0;
	$requested = isset( $_GET['varz_builder_canvas'] ) ? absint( $_GET['varz_builder_canvas'] ) : 0;
	$nonce     = isset( $_GET['_vzbnonce'] ) ? sanitize_text_field( wp_unslash( $_GET['_vzbnonce'] ) ) : '';
	// the editor's iframe (varz_builder_canvas_url(): a nonce for this post) and a user who may edit it
	if ( $requested && wp_verify_nonce( $nonce, 'varz_builder_canvas_' . $requested ) && varz_builder_user_can_edit( $requested ) ) {
		$id = $requested;
	}
	return $id;
}

add_action( 'init', function () {
	if ( ! varz_builder_canvas_post_id() ) {
		return;
	}
	add_filter( 'show_admin_bar', '__return_false' );
	nocache_headers();
} );

/**
 * Prefixed sites (--vz-p): the builder edits plain names - the whole canvas page (content, theme parts, menu
 * icons ...) is turned into plain names and gets the plain build (varz_builder_css_build()).
 */
add_action( 'template_redirect', function () {
	if ( varz_builder_canvas_post_id() && varz_builder_prefixed() ) {
		// WordPress' template enhancement output buffer (6.9+): no buffer of our own; older versions keep the
		// theme's prefixed names in the canvas (the edited content itself comes converted - editor.php)
		add_filter( 'wp_template_enhancement_output_buffer', function ( $html ) {
			$count = 0;
			return varz_builder_convert_html( (string) $html, false, $count, true );
		} );
	}
} );

add_action( 'wp_enqueue_scripts', function () {
	if ( ! varz_builder_canvas_post_id() ) {
		return;
	}
	varz_builder_enqueue_varz();
	wp_enqueue_style( 'varz-builder-canvas', VARZ_BUILDER_URL . 'assets/css/canvas.css', [ 'varz' ], VARZ_BUILDER_VERSION );
}, 30 );

/**
 * Component scripts (slider, lightbox, video, map, popup triggers) change the markup they run on (dots, labels) - not in the canvas,
 * whoever enqueued them (the theme loads them for content that uses them).
 */
add_action( 'wp_footer', function () {
	if ( varz_builder_canvas_post_id() ) {
		wp_dequeue_script( 'varz-slider' );
		wp_dequeue_script( 'varz-lightbox' );
		wp_dequeue_script( 'varz-video' );
		wp_dequeue_script( 'varz-builder-map' );
		wp_dequeue_script( 'varz-builder-counter' );
		wp_dequeue_script( 'varz-builder-countdown' );
		wp_dequeue_script( 'varz-builder-compare' );
		wp_dequeue_script( 'varz-builder-pdf' );
		wp_dequeue_script( 'varz-popup' );
	}
}, 1 );

/**
 * Last priority: ignore whatever other filters produced and output the raw markup.
 * Only once and only for the edited post - excerpts/widgets/other loops keep working, and so do calls made
 * while the head is printed (SEO plugins build descriptions from the content). Not "after wp_head": block
 * themes render the page body (the Post Content block) before the head.
 */
add_filter( 'the_content', function ( $content ) {
	static $done = false;
	$post_id     = varz_builder_canvas_post_id();
	if ( $done || ! $post_id || (int) get_the_ID() !== $post_id || doing_action( 'wp_head' ) || doing_filter( 'get_the_excerpt' ) || doing_filter( 'wp_trim_excerpt' ) ) {
		return $content;
	}
	$done = true;
	// an empty content area: the editor puts the markup in (its config, JSON - includes/editor.php), so
	// nothing of the saved markup is printed here
	return '<div data-vzb-root></div>';
}, PHP_INT_MAX );
