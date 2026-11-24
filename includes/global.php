<?php
/**
 * Global design settings: CSS variables (typed), global typography, external fonts.
 *
 * Element styles live in the markup only. Site-wide design tokens need one home, so they are kept
 * in a single option and printed as one <style> on every front-end page after varz.css:
 *
 * varz_builder_global = [
 *   'data'  => [ 'variables' => [...], 'styles' => [ bp => [ selector => [ prop => value ] ] ], 'fonts' => [...] ],
 *   'css'   => the CSS built here from the styles (varz_builder_global_css()) - never CSS sent by a browser,
 *   'fonts' => the fonts stylesheet URL built here from the font names,
 * ]
 *
 * Only known breakpoints, selectors (:root, body, h1-h6, p, a) and property names (CSS properties, --variables)
 * are kept; values that could leave their declaration (braces, semicolons, comments, tags, @-rules, javascript:
 * or expression()) are dropped.
 */

defined( 'ABSPATH' ) || exit;

const VARZ_BUILDER_GLOBAL_OPTION = 'varz_builder_global';

function varz_builder_get_global(): array {
	$global = get_option( VARZ_BUILDER_GLOBAL_OPTION, [] );
	return wp_parse_args( is_array( $global ) ? $global : [], [
		'data'   => [ 'variables' => [], 'styles' => new stdClass(), 'fonts' => [] ],
		'styles' => [],
		'css'    => '',
		'fonts'  => '',
	] );
}

/**
 * Framework settings (Global -> Framework):
 * - breakpoints: 'slim' = varz-slim.css (x m s: desktop, tablet, phone - the default) | 'full' = varz.css (g x l m s)
 * - tokens: load varz-tokens.css (design tokens add-on)
 */
function varz_builder_settings(): array {
	$data     = varz_builder_get_global()['data'];
	$settings = is_array( $data ) && isset( $data['settings'] ) && is_array( $data['settings'] ) ? $data['settings'] : [];
	$breakpoints = isset( $settings['breakpoints'] ) ? $settings['breakpoints'] : 'slim';
	// the VARZ theme owns the breakpoints (Customizer > Layout & spacing), the builder follows it
	if ( current_theme_supports( 'varz-customizer' ) ) {
		$breakpoints = function_exists( 'varz_framework_variant' ) ? varz_framework_variant() : get_theme_mod( 'framework_breakpoints', 'slim' );
	}
	return [
		'breakpoints' => 'full' === $breakpoints ? 'full' : 'slim',
		'tokens'      => isset( $settings['tokens'] ) ? (bool) $settings['tokens'] : true,
	];
}

/** breakpoint keys available with the current framework variant */
function varz_builder_breakpoint_keys(): array {
	return 'slim' === varz_builder_settings()['breakpoints'] ? [ 'x', 'm', 's' ] : [ 'g', 'x', 'l', 'm', 's' ];
}

/**
 * The VARZ theme owns colors, fonts, font sizes and button/form tokens (Customizer) and syncs them
 * with the builder Global settings in both directions. Null with other themes.
 */
function varz_builder_theme_sync(): ?array {
	if ( current_theme_supports( 'varz-customizer' ) && function_exists( 'varz_theme_sync_get' ) ) {
		return varz_theme_sync_get();
	}
	return null;
}

function varz_builder_user_can_edit_global(): bool {
	return current_user_can( 'edit_theme_options' ) && current_user_can( 'unfiltered_html' );
}

/** Breakpoint buckets of the global styles: '' (all screens), dark (dark mode), then the max-width ones. */
function varz_builder_global_buckets(): array {
	return [ '' => '', 'dark' => '', 'g' => '1399px', 'x' => '1199px', 'l' => '991px', 'm' => '767px', 's' => '575px' ];
}

/** VARZ color tokens varz.css redefines for dark mode: their light values apply in light mode only. */
function varz_builder_dark_aware_tokens(): array {
	return [ '--vz-c-light', '--vz-c-dark', '--vz-c-font', '--vz-c-muted', '--vz-c-bg', '--vz-c-border' ];
}

/** One declaration value: plain CSS only - nothing that could close the declaration or the rule, or run code. */
function varz_builder_sanitize_css_value( $value ): string {
	$value = trim( preg_replace( '/\s+/', ' ', wp_strip_all_tags( (string) $value ) ) );
	if ( '' === $value || strlen( $value ) > 500 || preg_match( '/[{};<>\\\\]|\/\*|@|javascript\s*:|expression\s*\(|behavior\s*:|-moz-binding/i', $value ) ) {
		return '';
	}
	// url() only for https images and data: images
	if ( preg_match_all( '/url\(\s*([\'"]?)(.*?)\1\s*\)/i', $value, $urls ) ) {
		foreach ( $urls[2] as $url ) {
			if ( ! preg_match( '#^(https://|data:image/(png|jpe?g|gif|webp|svg\+xml)[;,])#i', $url ) ) {
				return '';
			}
		}
	}
	return $value;
}

/**
 * The global styles, cleaned: [ bucket => [ selector => [ property => value ] ] ] with known buckets and
 * selectors, a CSS property or --variable name, a safe value.
 */
function varz_builder_sanitize_global_styles( $styles ): array {
	$selectors = [ ':root', 'body', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'a' ];
	$out       = [];
	foreach ( is_array( $styles ) ? $styles : [] as $bucket => $rules ) {
		if ( ! array_key_exists( (string) $bucket, varz_builder_global_buckets() ) || ! is_array( $rules ) ) {
			continue;
		}
		foreach ( $rules as $selector => $decls ) {
			if ( ! in_array( $selector, $selectors, true ) || ! is_array( $decls ) ) {
				continue;
			}
			foreach ( $decls as $prop => $value ) {
				// custom properties anywhere, CSS properties only on the elements (not :root)
				$ok = preg_match( '/^--[a-z0-9][a-z0-9-]{0,62}$/', (string) $prop ) || ( ':root' !== $selector && preg_match( '/^[a-z][a-z-]{1,40}$/', (string) $prop ) );
				$v  = $ok ? varz_builder_sanitize_css_value( $value ) : '';
				if ( '' !== $v ) {
					$out[ (string) $bucket ][ $selector ][ (string) $prop ] = $v;
				}
			}
		}
	}
	return $out;
}

/** The stored global data, cleaned (variables, styles, fonts, settings). */
function varz_builder_sanitize_global_data( $data ): array {
	$data      = is_array( $data ) ? $data : [];
	$variables = [];
	foreach ( (array) ( $data['variables'] ?? [] ) as $var ) {
		if ( is_array( $var ) && preg_match( '/^--[a-z0-9][a-z0-9-]{0,62}$/', (string) ( $var['name'] ?? '' ) ) ) {
			$variables[] = [
				'name'  => (string) $var['name'],
				'label' => sanitize_text_field( (string) ( $var['label'] ?? '' ) ),
				'type'  => in_array( $var['type'] ?? '', [ 'dimension', 'color', 'font-family', 'string' ], true ) ? $var['type'] : 'string',
			];
		}
	}
	$fonts = [];
	foreach ( (array) ( $data['fonts'] ?? [] ) as $font ) {
		// "Inter:400,700"
		if ( is_string( $font ) && preg_match( '/^[A-Za-z0-9 ]{1,60}(:[0-9,i ]{1,60})?$/', trim( $font ) ) ) {
			$fonts[] = trim( $font );
		}
	}
	$settings = is_array( $data['settings'] ?? null ) ? $data['settings'] : [];
	return [
		'variables' => $variables,
		'styles'    => (object) varz_builder_sanitize_global_styles( $data['styles'] ?? [] ),
		'fonts'     => $fonts,
		'settings'  => (object) array_filter(
			[
				'breakpoints' => isset( $settings['breakpoints'] ) ? ( 'full' === $settings['breakpoints'] ? 'full' : 'slim' ) : null,
				'tokens'      => isset( $settings['tokens'] ) ? (bool) $settings['tokens'] : null,
			],
			fn( $v ) => null !== $v
		),
	];
}

/** Declarations of one bucket's rules ($dark_aware: null = all, true / false = only / without the dark-aware tokens). */
function varz_builder_global_rules( array $rules, ?bool $dark_aware = null ): string {
	$css = '';
	foreach ( $rules as $selector => $decls ) {
		$out = '';
		foreach ( $decls as $prop => $value ) {
			$is_dark_aware = ':root' === $selector && in_array( $prop, varz_builder_dark_aware_tokens(), true );
			if ( null === $dark_aware || $dark_aware === $is_dark_aware ) {
				$out .= $prop . ':' . $value . ';';
			}
		}
		$css .= '' !== $out ? $selector . '{' . $out . '}' : '';
	}
	return $css;
}

/**
 * The global CSS from the (sanitized) styles - the same order the editor previews: all screens, light-only token
 * values, dark mode, then each breakpoint (largest first).
 */
function varz_builder_global_css( array $styles ): string {
	$styles = varz_builder_sanitize_global_styles( $styles );
	$css    = varz_builder_global_rules( $styles[''] ?? [], false );
	$light  = varz_builder_global_rules( $styles[''] ?? [], true );
	$css   .= '' !== $light ? '@media (prefers-color-scheme: light){' . $light . '}' : '';
	$dark   = varz_builder_global_rules( $styles['dark'] ?? [] );
	$css   .= '' !== $dark ? '@media (prefers-color-scheme: dark){' . $dark . '}' : '';
	foreach ( varz_builder_global_buckets() as $bucket => $max ) {
		if ( '' !== $max ) {
			$rules = varz_builder_global_rules( $styles[ $bucket ] ?? [] );
			$css  .= '' !== $rules ? '@media (max-width:' . $max . '){' . $rules . '}' : '';
		}
	}
	return $css;
}

/**
 * Every save of the global option (the Global panel, settings import, starter sites): the data cleaned, the CSS
 * and the fonts URL rebuilt here - whatever CSS or URL came with it is not kept.
 */
add_filter( 'sanitize_option_' . VARZ_BUILDER_GLOBAL_OPTION, function ( $value ) {
	$value  = is_array( $value ) ? $value : [];
	$data   = varz_builder_sanitize_global_data( $value['data'] ?? [] );
	$styles = varz_builder_sanitize_global_styles( $value['styles'] ?? (array) $data['styles'] );
	return [
		'data'   => $data,
		'styles' => $styles,
		'css'    => varz_builder_global_css( $styles ),
		'fonts'  => varz_builder_global_fonts_url( $data['fonts'] ),
	];
} );

/** "Inter:400,700" font names -> the fonts.bunny.net stylesheet ('' without fonts). */
function varz_builder_global_fonts_url( array $fonts ): string {
	$families = array_map(
		function ( $font ) {
			$parts = explode( ':', $font, 2 );
			return rawurlencode( preg_replace( '/\s+/', '-', strtolower( trim( $parts[0] ) ) ) ) . ( isset( $parts[1] ) ? ':' . preg_replace( '/\s+/', '', $parts[1] ) : '' );
		},
		$fonts
	);
	return $families ? 'https://fonts.bunny.net/css?display=swap&family=' . implode( '|', $families ) : '';
}

/** Only bunny.net / Google fonts stylesheets */
function varz_builder_sanitize_fonts_url( string $url ): string {
	$url  = esc_url_raw( $url, [ 'https' ] );
	$host = wp_parse_url( $url, PHP_URL_HOST );
	return in_array( $host, [ 'fonts.bunny.net', 'fonts.googleapis.com' ], true ) ? $url : '';
}

// the fonts stylesheet (id varz-builder-fonts-css - the canvas updates it live) with a preconnect to its host
// with the VARZ theme the fonts are self-hosted by the theme (no request to fonts.bunny.net from visitors)
function varz_builder_fonts_url(): string {
	$global = varz_builder_get_global();
	return $global['fonts'] && ! current_theme_supports( 'varz-customizer' ) ? $global['fonts'] : '';
}

add_action( 'wp_enqueue_scripts', function () {
	$url = varz_builder_fonts_url();
	if ( $url ) {
		wp_enqueue_style( 'varz-builder-fonts', $url, [], null ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion -- the fonts service's URL: a version parameter would change the request
	}
}, 20 );

add_filter( 'wp_resource_hints', function ( $urls, $relation ) {
	$url = 'preconnect' === $relation ? varz_builder_fonts_url() : '';
	if ( $url ) {
		$urls[] = [ 'href' => 'https://' . wp_parse_url( $url, PHP_URL_HOST ), 'crossorigin' => 'anonymous' ];
	}
	return $urls;
}, 10, 2 );

// front end + canvas: after the theme / plugin stylesheets, so the variables override varz.css defaults.
// The CSS is rebuilt from the stored data on output too (nothing stored as CSS is printed as is).
add_action( 'wp_enqueue_scripts', function () {
	$global = varz_builder_get_global();
	$data   = is_array( $global['data'] ) ? $global['data'] : [];
	$css    = varz_builder_global_css( (array) ( $global['styles'] ? $global['styles'] : ( $data['styles'] ?? [] ) ) );
	$canvas = function_exists( 'varz_builder_canvas_post_id' ) && varz_builder_canvas_post_id();
	if ( '' === $css && ! $canvas ) {
		return;
	}
	// always present in the canvas - the editor updates it live (id varz-builder-global-inline-css)
	wp_register_style( 'varz-builder-global', false, [], VARZ_BUILDER_VERSION );
	wp_enqueue_style( 'varz-builder-global' );
	wp_add_inline_style( 'varz-builder-global', wp_strip_all_tags( $css ) );
}, 30 );

add_action( 'rest_api_init', function () {
	register_rest_route( 'varz-builder/v1', '/global', [
		[
			'methods'             => WP_REST_Server::READABLE,
			'permission_callback' => 'varz_builder_user_can_edit_global',
			'callback'            => function () {
				return array_merge( varz_builder_get_global(), array( 'theme' => varz_builder_theme_sync() ) );
			},
		],
		[
			'methods'             => WP_REST_Server::EDITABLE,
			'permission_callback' => 'varz_builder_user_can_edit_global',
			'args'                => [
				// the design data; styles = the part printed by the plugin (the VARZ theme prints what it syncs)
				'data'   => [ 'type' => 'object', 'required' => true ],
				'styles' => [ 'type' => 'object', 'default' => [] ],
				'theme'  => [ 'type' => 'object' ],
			],
			'callback'            => function ( WP_REST_Request $request ) {
				// cleaned and the CSS built by the option's sanitize filter
				update_option(
					VARZ_BUILDER_GLOBAL_OPTION,
					[
						'data'   => (array) $request['data'],
						'styles' => (array) $request['styles'],
					],
					true
				);
				$global = varz_builder_get_global();

				// shared settings go to the theme Customizer (sanitized there)
				$theme = null;
				if ( is_array( $request['theme'] ) && varz_builder_theme_sync() && function_exists( 'varz_theme_sync_set' ) ) {
					$theme = varz_theme_sync_set( $request['theme'] );
				}
				return array_merge( $global, array( 'theme' => $theme ? $theme : varz_builder_theme_sync() ) );
			},
		],
	] );
} );
