<?php
/**
 * VARZ framework on the front end - the assets manager.
 *
 * The varz theme registers 'varz' style/script handles itself (add_theme_support( 'varz' )).
 * With any other theme the plugin registers ONE build of its bundled copy (assets/vendor/css), the one chosen in
 * VARZ > Settings > Framework: 5 or 3 breakpoints (builder Global > Framework), with or without the reset,
 * plain (--p) or prefixed (--vz-p) variable names - and loads it on pages with VARZ content or on every page.
 */

defined( 'ABSPATH' ) || exit;

/**
 * Framework choices for themes without the framework: reset, prefix, where to load.
 *
 * @return array{reset: bool, prefix: bool, load: string}
 */
function varz_builder_framework(): array {
	$saved = get_option( 'varz_builder_framework', [] );
	return varz_builder_sanitize_framework( is_array( $saved ) ? $saved : [] );
}

/**
 * Known values only (defaults: with the reset, plain names, pages with VARZ content).
 *
 * @param mixed $value submitted value.
 * @return array{reset: bool, prefix: bool, load: string}
 */
function varz_builder_sanitize_framework( $value ): array {
	$value = is_array( $value ) ? $value : [];
	return [
		'reset'  => ! isset( $value['reset'] ) || in_array( $value['reset'], [ true, 1, '1', 'yes' ], true ),
		'prefix' => isset( $value['prefix'] ) && in_array( $value['prefix'], [ true, 1, '1', 'yes' ], true ),
		'load'   => isset( $value['load'] ) && 'everywhere' === $value['load'] ? 'everywhere' : 'content',
	];
}

/**
 * Does the theme bring the framework (the VARZ theme)? Then the theme decides the build and the plugin's choices
 * do not apply: the theme's variable names (plain or prefixed), its breakpoints, the reset.
 */
function varz_builder_theme_has_varz(): bool {
	return current_theme_supports( 'varz' );
}

/**
 * Variable names the markup uses: true = prefixed (--vz-p). With the VARZ theme its choice (Customizer >
 * WordPress styles & scripts), otherwise VARZ > Settings > Framework.
 */
function varz_builder_prefixed(): bool {
	if ( varz_builder_theme_has_varz() ) {
		return function_exists( 'varz_prefixed' ) && varz_prefixed();
	}
	return (bool) varz_builder_framework()['prefix'];
}

/**
 * The builder canvas works with plain names on every site (canvas.php converts a prefixed page to plain).
 */
function varz_builder_in_canvas(): bool {
	return function_exists( 'varz_builder_canvas_post_id' ) && varz_builder_canvas_post_id();
}

/**
 * The bundled build for the current choices, e.g. "varz-prefixed-slim-no-reset" (assets/vendor/css/{name}.css).
 */
function varz_builder_css_build(): string {
	$framework = varz_builder_framework();
	return 'varz'
		. ( varz_builder_prefixed() && ! varz_builder_in_canvas() ? '-prefixed' : '' )
		. ( 'slim' === varz_builder_settings()['breakpoints'] ? '-slim' : '' )
		. ( $framework['reset'] ? '' : '-no-reset' );
}

function varz_builder_register_varz_assets(): void {
	$settings = varz_builder_settings();
	if ( ! wp_style_is( 'varz', 'registered' ) ) {
		wp_register_style( 'varz', VARZ_BUILDER_URL . 'assets/vendor/css/' . varz_builder_css_build() . '.css', [], VARZ_BUILDER_VERSION );
	}
	if ( ! wp_script_is( 'varz', 'registered' ) ) {
		wp_register_script( 'varz', VARZ_BUILDER_URL . 'assets/vendor/varz.js', [], VARZ_BUILDER_VERSION, [ 'in_footer' => true ] );
		// prefixed build: varz.js and the components write the markup they make with --vz- names too
		if ( varz_builder_prefixed() && ! varz_builder_in_canvas() ) {
			wp_add_inline_script( 'varz', 'document.documentElement.setAttribute("data-vz-prefix","");', 'before' );
		}
	}
	// components (the varz theme registers its own copies): slider, lightbox, video - they use varz.js;
	// minified in vendor/, readable sources in vendor/src/
	foreach ( [ 'slider', 'lightbox', 'video' ] as $component ) {
		if ( ! wp_script_is( 'varz-' . $component, 'registered' ) ) {
			wp_register_script( 'varz-' . $component, VARZ_BUILDER_URL . 'assets/vendor/varz-' . $component . '.js', [ 'varz' ], VARZ_BUILDER_VERSION, [ 'in_footer' => true ] );
			wp_add_inline_script( 'varz-' . $component, varz_builder_component_i18n( $component ) );
		}
	}
	if ( $settings['tokens'] && ! wp_style_is( 'varz-tokens', 'registered' ) ) {
		wp_register_style( 'varz-tokens', varz_builder_tokens_url(), [ 'varz' ], VARZ_BUILDER_VERSION );
	}
}

/** tokens shipped with the plugin - the builder's component library is made for exactly this version */
function varz_builder_tokens_url(): string {
	return VARZ_BUILDER_URL . 'assets/vendor/css/varz-tokens.css';
}

function varz_builder_enqueue_varz(): void {
	varz_builder_register_varz_assets();
	wp_enqueue_style( 'varz' );
	wp_enqueue_script( 'varz' );
	if ( varz_builder_settings()['tokens'] ) {
		wp_enqueue_style( 'varz-tokens' );
	}
}

//the varz theme loads the framework itself - tell it which variant and whether to add tokens
add_filter( 'varz_css_file', function ( $file ) {
	if ( 'slim' === varz_builder_settings()['breakpoints'] && false === strpos( $file, 'slim' ) ) {
		$file = preg_replace( '/^(varz(?:-prefixed)?)/', '$1-slim', $file );
	}
	return $file;
} );
// Global > Framework > Design tokens is the switch (on by default, as in the theme)
add_filter( 'varz_tokens', function () {
	return varz_builder_settings()['tokens'];
} );
add_filter( 'varz_tokens_url', 'varz_builder_tokens_url' );

add_action( 'wp_enqueue_scripts', function () {
	varz_builder_register_varz_assets();

	if ( varz_builder_theme_has_varz() ) {
		return;
	}
	// VARZ > Settings > Framework: on every page (VARZ markup outside the content: menus, widgets ...);
	// menu item icons are in every menu, so they need it everywhere too
	if ( 'everywhere' === varz_builder_framework()['load'] || varz_builder_menu_icons_enabled() ) {
		varz_builder_enqueue_varz();
		return;
	}
	if ( ! is_singular() ) {
		return;
	}
	$content = (string) get_post_field( 'post_content', get_queried_object_id() );
	// builder content, the "VARZ content" block or any VARZ block (section, tabs ...)
	if ( varz_builder_is_builder_content( $content ) || false !== strpos( $content, '<!-- wp:varz/' ) ) {
		varz_builder_enqueue_varz();
	}
}, 20 );

/**
 * Colors with other themes: light. varz.css follows the visitor's system dark mode (dark tokens), but the theme
 * keeps its own light background - dark headings would turn white on white. A VARZ light / dark switch still
 * works (it sets the same attribute); varz_builder_color_scheme = '' follows the system, 'dark' always dark.
 */
add_filter( 'language_attributes', function ( $output ) {
	if ( is_admin() || varz_builder_theme_has_varz() ) {
		return $output;
	}
	$scheme = (string) apply_filters( 'varz_builder_color_scheme', 'light' );
	return in_array( $scheme, [ 'light', 'dark' ], true ) ? $output . ' data-theme="' . esc_attr( $scheme ) . '"' : $output;
} );

/**
 * Translated texts of a component script (accessible labels).
 */
function varz_builder_component_i18n( string $component ): string {
	$texts = 'video' === $component ? [
		/* translators: %s: video title */
		'player'   => __( 'Video: %s', 'varz-builder' ),
		'untitled' => __( 'Video player', 'varz-builder' ),
	] : ( 'slider' === $component ? [
		'carousel' => __( 'carousel', 'varz-builder' ),
		'slide'    => __( 'slide', 'varz-builder' ),
		/* translators: 1: slide number, 2: number of slides */
		'slideOf'  => __( '%1$s of %2$s', 'varz-builder' ),
		/* translators: %s: slide number */
		'goTo'     => __( 'Go to slide %s', 'varz-builder' ),
		'prev'     => __( 'Previous slide', 'varz-builder' ),
		'next'     => __( 'Next slide', 'varz-builder' ),
		'pause'    => __( 'Pause autoplay', 'varz-builder' ),
		'play'     => __( 'Start autoplay', 'varz-builder' ),
	] : [
		'dialog'  => __( 'Media viewer', 'varz-builder' ),
		'close'   => __( 'Close', 'varz-builder' ),
		'prev'    => __( 'Previous', 'varz-builder' ),
		'next'    => __( 'Next', 'varz-builder' ),
		/* translators: 1: image number, 2: number of images */
		'counter' => __( '%1$s / %2$s', 'varz-builder' ),
	] );
	return 'varz.' . $component . '.i18n=' . wp_json_encode( $texts ) . ';';
}

/**
 * Component scripts only where the markup uses them (any theme). Not in the builder canvas: there the
 * markup is edited - the scripts would add generated parts (dots, labels) to it.
 */
function varz_builder_component_scripts( $html ) {
	if ( function_exists( 'varz_builder_canvas_post_id' ) && varz_builder_canvas_post_id() ) {
		return $html;
	}
	varz_builder_register_varz_assets();
	if ( false !== strpos( (string) $html, 'data-varz-slider' ) ) {
		wp_enqueue_script( 'varz-slider' );
	}
	if ( false !== strpos( (string) $html, 'data-varz-lightbox' ) ) {
		wp_enqueue_script( 'varz-lightbox' );
	}
	if ( false !== strpos( (string) $html, 'data-varz-video' ) ) {
		wp_enqueue_script( 'varz-video' );
	}
	return $html;
}
add_filter( 'the_content', 'varz_builder_component_scripts', 99 );
add_filter( 'widget_block_content', 'varz_builder_component_scripts', 99 );
