<?php
/**
 * Display conditions: show or hide any block (VARZ, core, other plugins' - widgets too) and any VARZ Builder
 * element by who visits, where, when and how. Decided on the server: an item that does not show is not in
 * the page at all (no CSS hiding, no script). The editors always show everything.
 *
 * Stored as { mode: all | any, action: show | hide, rules: [ { type, not?, ...values } ] } - in the block
 * attribute "varzShow", on builder markup in data-varz-show (assets/js/conditions.js edits both).
 *
 * Rule types: login, role, page, singular, archive, posts, term_archive, has_term, date_from, date_until,
 * weekdays, hours, query, referrer, cookie, language, wc_page, wc_cart, wc_bought. More: the filter
 * "varz_builder_condition_{type}" (return true / false).
 *
 * Page caches: login and role rules work with usual page caches (they skip logged-in visitors); time,
 * query, referrer, cookie and language rules may be served stale from a full-page cache.
 */

defined( 'ABSPATH' ) || exit;

/* ---------- blocks: every block type takes the attribute, the render drops what does not show ---------- */

add_filter( 'register_block_type_args', function ( $args ) {
	$args['attributes']              = $args['attributes'] ?? [];
	$args['attributes']['varzShow'] = [ 'type' => 'object' ];
	return $args;
} );

/**
 * Editor previews (the block renderer, VARZ Builder's canvas) show everything.
 */
function varz_builder_conditions_apply(): bool {
	if ( is_admin() || ( function_exists( 'varz_builder_canvas_post_id' ) && varz_builder_canvas_post_id() ) ) {
		return false;
	}
	$uri = isset( $_SERVER['REQUEST_URI'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '';
	return false === strpos( $uri, 'block-renderer' );
}

add_filter( 'render_block', function ( $content, $block ) {
	if ( empty( $block['attrs']['varzShow'] ) || ! varz_builder_conditions_apply() ) {
		return $content;
	}
	require_once VARZ_BUILDER_DIR . 'includes/conditions-rules.php';
	return varz_builder_show( $block['attrs']['varzShow'] ) ? $content : '';
}, 5, 2 );

/* ---------- builder markup (Custom HTML mode): elements with data-varz-show ---------- */

/**
 * Removes the elements whose conditions do not hold (only on content that has any).
 */
function varz_builder_conditions_html( $html ) {
	if ( false === strpos( (string) $html, 'data-varz-show' ) || ! varz_builder_conditions_apply() ) {
		return $html;
	}
	require_once VARZ_BUILDER_DIR . 'includes/conditions-rules.php';
	$doc      = new DOMDocument();
	$previous = libxml_use_internal_errors( true );
	$doc->loadHTML( '<?xml encoding="utf-8"?><div id="varz-show-root">' . $html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD );
	libxml_clear_errors();
	libxml_use_internal_errors( $previous );
	$xpath   = new DOMXPath( $doc );
	$changed = false;
	foreach ( iterator_to_array( $xpath->query( '//*[@data-varz-show]' ) ) as $node ) {
		if ( ! $node->parentNode ) {
			continue; // inside an element removed already
		}
		$conditions = json_decode( $node->getAttribute( 'data-varz-show' ), true );
		if ( varz_builder_show( $conditions ) ) {
			$node->removeAttribute( 'data-varz-show' );
		} else {
			$node->parentNode->removeChild( $node );
		}
		$changed = true;
	}
	if ( ! $changed ) {
		return $html;
	}
	$root = $doc->getElementById( 'varz-show-root' );
	$out  = '';
	foreach ( $root->childNodes as $child ) {
		$out .= $doc->saveHTML( $child );
	}
	return $out;
}
// before the posts placeholders render (97) and the component scripts are picked (99)
add_filter( 'the_content', 'varz_builder_conditions_html', 96 );
add_filter( 'widget_block_content', 'varz_builder_conditions_html', 96 );

/* ---------- editors ---------- */

// one script for the block editors and VARZ Builder - loaded before the VARZ blocks register (they depend on it),
// so its attribute filter reaches them too; late on init: every post type and taxonomy is known
add_action( 'init', function () {
	if ( ! is_admin() && ! varz_builder_is_rest_request() ) {
		return;
	}
	wp_register_script( 'varz-builder-conditions', VARZ_BUILDER_URL . 'assets/js/conditions.js', [ 'wp-i18n' ], VARZ_BUILDER_VERSION, true );
	wp_register_script( 'varz-builder-conditions-editor', VARZ_BUILDER_URL . 'assets/js/conditions-editor.js', [ 'varz-builder-conditions', 'wp-hooks', 'wp-blocks', 'wp-block-editor', 'wp-components', 'wp-compose', 'wp-data', 'wp-core-data', 'wp-element', 'wp-i18n' ], VARZ_BUILDER_VERSION, true );
	foreach ( [ 'varz-builder-conditions', 'varz-builder-conditions-editor' ] as $handle ) {
		wp_set_script_translations( $handle, 'varz-builder' );
	}
	wp_localize_script( 'varz-builder-conditions', 'varzBuilderConditions', varz_builder_conditions_editor_data() );
	wp_register_style( 'varz-builder-conditions', VARZ_BUILDER_URL . 'assets/css/conditions.css', [], VARZ_BUILDER_VERSION );
}, 99 );

// the panel on every block (block, site and widgets editors) - for everyone who edits
add_action( 'enqueue_block_editor_assets', function () {
	if ( current_user_can( 'edit_posts' ) ) {
		wp_enqueue_script( 'varz-builder-conditions-editor' );
		wp_enqueue_style( 'varz-builder-conditions' );
	}
} );

// the badge inside the editor canvas (an iframe)
add_action( 'enqueue_block_assets', function () {
	if ( is_admin() ) {
		wp_enqueue_style( 'varz-builder-conditions' );
	}
} );

/* ---------- editor data ---------- */

/**
 * Choices for the conditions panel: roles, post types, taxonomies, WooCommerce.
 */
function varz_builder_conditions_editor_data(): array {
	$types = [];
	foreach ( get_post_types( [ 'public' => true ], 'objects' ) as $type ) {
		if ( 'attachment' !== $type->name ) {
			$types[] = [ 'value' => $type->name, 'label' => $type->labels->name, 'rest' => $type->rest_base ?: $type->name ];
		}
	}
	$taxonomies = [];
	foreach ( get_taxonomies( [ 'public' => true, 'show_in_rest' => true ], 'objects' ) as $taxonomy ) {
		if ( 'post_format' !== $taxonomy->name ) {
			$taxonomies[] = [ 'value' => $taxonomy->name, 'label' => $taxonomy->labels->singular_name, 'rest' => $taxonomy->rest_base ?: $taxonomy->name ];
		}
	}
	return [
		'roles'       => array_map( fn( $slug, $role ) => [ 'value' => $slug, 'label' => translate_user_role( $role['name'] ) ], array_keys( wp_roles()->roles ), wp_roles()->roles ),
		'types'       => $types,
		'taxonomies'  => $taxonomies,
		'woocommerce' => class_exists( 'WooCommerce' ),
		'timezone'    => wp_timezone_string(),
	];
}
