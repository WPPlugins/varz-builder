<?php
/**
 * Builder Library (assets/js/library-window.js): Sections, Pages and Patterns in one window of the editor.
 *
 * - Sections: library/sections/{slug}.php returns [ title, category, keywords, content (default texts),
 *   render (function: content => markup), needs_html? ] - plain VARZ markup in the theme's colors.
 * - Pages: library/pages/{slug}.php returns [ title, order, description, sections: [ slug | [ slug, content overrides ] ] ].
 * - Patterns: varz_builder_patterns() (the plugin's own and what themes add with the varz_builder_patterns filter).
 *
 * GET varz-builder/v1/library - everything, asked for when the Library first opens (not in the editor config).
 * The previews render in ?varz_builder_library=1 (with its nonce): an empty front-end document with the site's
 * own styles (theme, framework, design tokens, global styles), which the window fills with the markup.
 */

defined( 'ABSPATH' ) || exit;

/** Section categories, in the order the window lists them: slug => label. */
function varz_builder_library_categories(): array {
	return (array) apply_filters( 'varz_builder_library_categories', [
		'hero'         => __( 'Hero', 'varz-builder' ),
		'header'       => __( 'Page headers', 'varz-builder' ),
		'features'     => __( 'Features', 'varz-builder' ),
		'stats'        => __( 'Stats', 'varz-builder' ),
		'process'      => __( 'Process', 'varz-builder' ),
		'about'        => __( 'About', 'varz-builder' ),
		'pricing'      => __( 'Pricing', 'varz-builder' ),
		'testimonials' => __( 'Testimonials', 'varz-builder' ),
		'logos'        => __( 'Logos', 'varz-builder' ),
		'banners'      => __( 'Banners', 'varz-builder' ),
		'faq'          => __( 'FAQ', 'varz-builder' ),
		'cta'          => __( 'Call to action', 'varz-builder' ),
		'contact'      => __( 'Contact', 'varz-builder' ),
	] );
}

/** The section definitions: slug => definition (without markup). */
function varz_builder_library_section_defs(): array {
	static $defs = null;
	if ( null === $defs ) {
		require_once VARZ_BUILDER_DIR . 'includes/library-parts.php';
		$defs  = [];
		$files = glob( VARZ_BUILDER_DIR . 'library/sections/*.php' );
		sort( $files );
		foreach ( $files as $file ) {
			$def = include $file;
			if ( is_array( $def ) && isset( $def['render'] ) && is_callable( $def['render'] ) ) {
				$defs[ basename( $file, '.php' ) ] = $def;
			}
		}
		/**
		 * Library sections: slug => [ title, category, keywords, content, render, needs_html? ].
		 */
		$defs = (array) apply_filters( 'varz_builder_library_sections', $defs );
	}
	return $defs;
}

/** One section's markup, its default texts replaced by $content where given. '' for an unknown slug. */
function varz_builder_library_section_html( string $slug, array $content = [] ): string {
	$def = varz_builder_library_section_defs()[ $slug ] ?? null;
	if ( ! $def ) {
		return '';
	}
	return trim( (string) call_user_func( $def['render'], array_replace( (array) ( $def['content'] ?? [] ), $content ) ) );
}

/** May this user insert it? Forms are stripped from content saved without unfiltered_html. */
function varz_builder_library_allowed( array $def ): bool {
	return empty( $def['needs_html'] ) || current_user_can( 'unfiltered_html' );
}

/** Sections for the window: [ id, title, category, keywords, html ]. */
function varz_builder_library_sections(): array {
	$out = [];
	foreach ( varz_builder_library_section_defs() as $slug => $def ) {
		if ( ! varz_builder_library_allowed( $def ) ) {
			continue;
		}
		$out[] = [
			'id'       => $slug,
			'title'    => (string) $def['title'],
			'category' => (string) ( $def['category'] ?? '' ),
			'keywords' => array_values( (array) ( $def['keywords'] ?? [] ) ),
			'html'     => varz_builder_library_section_html( $slug ),
		];
	}
	// in the categories' order
	$order = array_flip( array_keys( varz_builder_library_categories() ) );
	usort( $out, function ( $a, $b ) use ( $order ) {
		return ( $order[ $a['category'] ] ?? 999 ) <=> ( $order[ $b['category'] ] ?? 999 );
	} );
	return $out;
}

/** Pages for the window: [ id, title, description, sections: [ markup ] ]. */
function varz_builder_library_pages(): array {
	$defs  = varz_builder_library_section_defs();
	$pages = [];
	$files = glob( VARZ_BUILDER_DIR . 'library/pages/*.php' );
	sort( $files );
	foreach ( $files as $file ) {
		$page = include $file;
		if ( is_array( $page ) && ! empty( $page['sections'] ) ) {
			$pages[ basename( $file, '.php' ) ] = $page;
		}
	}
	/**
	 * Library pages: slug => [ title, description, sections: [ section slug | [ slug, content overrides ] ] ].
	 */
	$pages = (array) apply_filters( 'varz_builder_library_pages', $pages );
	uasort( $pages, function ( $a, $b ) {
		return ( $a['order'] ?? 100 ) <=> ( $b['order'] ?? 100 );
	} );
	$out   = [];
	foreach ( $pages as $slug => $page ) {
		$html = [];
		foreach ( (array) $page['sections'] as $entry ) {
			list( $section, $content ) = is_array( $entry ) ? [ (string) $entry[0], (array) ( $entry[1] ?? [] ) ] : [ (string) $entry, [] ];
			if ( isset( $defs[ $section ] ) && varz_builder_library_allowed( $defs[ $section ] ) ) {
				$html[] = varz_builder_library_section_html( $section, $content );
			}
		}
		if ( $html ) {
			$out[] = [
				'id'          => (string) $slug,
				'title'       => (string) $page['title'],
				'description' => (string) ( $page['description'] ?? '' ),
				'sections'    => $html,
			];
		}
	}
	return $out;
}

/** Patterns for the window: [ id, title, category, keywords, html ] (plain names - the builder edits them). */
function varz_builder_library_patterns(): array {
	require_once VARZ_BUILDER_DIR . 'includes/patterns.php';
	$out = [];
	foreach ( varz_builder_patterns() as $slug => $pattern ) {
		if ( ! varz_builder_library_allowed( $pattern ) ) {
			continue;
		}
		$out[] = [
			'id'       => (string) $slug,
			'title'    => (string) $pattern['title'],
			'category' => (string) ( $pattern['category'] ?? __( 'Sections', 'varz-builder' ) ),
			'keywords' => array_values( (array) ( $pattern['keywords'] ?? [] ) ),
			'html'     => trim( (string) $pattern['html'] ),
		];
	}
	return $out;
}

/** The previews' document (an empty page of the site), for the editor config. */
function varz_builder_library_preview_url(): string {
	return add_query_arg( [ 'varz_builder_library' => '1', '_vzbnonce' => wp_create_nonce( 'varz_builder_library' ) ], home_url( '/' ) );
}

/** Is this request the previews' document? */
function varz_builder_is_library_preview(): bool {
	static $on = null;
	if ( null === $on ) {
		$nonce = isset( $_GET['_vzbnonce'] ) ? sanitize_text_field( wp_unslash( $_GET['_vzbnonce'] ) ) : '';
		$on    = ! empty( $_GET['varz_builder_library'] ) && wp_verify_nonce( $nonce, 'varz_builder_library' ) && varz_builder_user_role_allowed();
	}
	return $on;
}

add_action( 'rest_api_init', function () {
	register_rest_route( 'varz-builder/v1', '/library', [
		'methods'             => WP_REST_Server::READABLE,
		'permission_callback' => function () {
			return varz_builder_user_role_allowed() && current_user_can( 'edit_posts' );
		},
		'callback'            => function () {
			return [
				'categories' => varz_builder_library_categories(),
				'sections'   => varz_builder_library_sections(),
				'pages'      => varz_builder_library_pages(),
				'patterns'   => varz_builder_library_patterns(),
			];
		},
	] );
} );

/**
 * The previews' document: the site's head and footer (styles, fonts, colors) around an empty body - no theme
 * template, no admin bar, never cached. Framework, design tokens and the logo strip's CSS are always in.
 */
add_action( 'init', function () {
	if ( ! varz_builder_is_library_preview() ) {
		return;
	}
	add_filter( 'show_admin_bar', '__return_false' );
	nocache_headers();
	add_action( 'wp_enqueue_scripts', function () {
		varz_builder_enqueue_varz();
		wp_enqueue_style( 'varz-builder-marquee' );
	}, 30 );
	// prefixed sites: plain names, as in the canvas (includes/canvas.php)
	if ( varz_builder_prefixed() ) {
		add_filter( 'wp_template_enhancement_output_buffer', function ( $html ) {
			$count = 0;
			return varz_builder_convert_html( (string) $html, false, $count, true );
		} );
	}
	add_filter( 'template_include', function () {
		return VARZ_BUILDER_DIR . 'templates/library-preview.php';
	}, PHP_INT_MAX );
} );
