<?php
/**
 * Clean up (VARZ > Settings > Clean up): WordPress extras a site may not need, each switched off on its own -
 * front end only, the admin keeps everything. Option varz_builder_cleanup = list of the items switched off.
 */

defined( 'ABSPATH' ) || exit;

/**
 * The items: key => [ label, description ].
 *
 * @return array<string, array{0: string, 1: string}>
 */
function varz_builder_cleanup_items(): array {
	return [
		'emoji'          => [ __( 'Emoji script and styles', 'varz-builder' ), __( 'Replaces emoji with images on old browsers - modern browsers show emoji themselves.', 'varz-builder' ) ],
		'jquery_migrate' => [ __( 'jQuery Migrate', 'varz-builder' ), __( 'A compatibility layer for old jQuery code. If something stops working, a plugin needs it - turn it back on.', 'varz-builder' ) ],
		'generator'      => [ __( 'Generator tags', 'varz-builder' ), __( 'The WordPress (and plugin) version in the page head and the feeds.', 'varz-builder' ) ],
		'rsd'            => [ __( 'RSD link', 'varz-builder' ), __( 'For old desktop blogging apps (XML-RPC).', 'varz-builder' ) ],
		'shortlink'      => [ __( 'Shortlink', 'varz-builder' ), __( 'The ?p=123 address in the page head and the HTTP headers.', 'varz-builder' ) ],
		'rest_links'     => [ __( 'REST API links', 'varz-builder' ), __( 'In the page head and the HTTP headers - the REST API itself keeps working.', 'varz-builder' ) ],
		'oembed'         => [ __( 'oEmbed discovery', 'varz-builder' ), __( 'The links other sites use to embed your posts as cards, and the embed script.', 'varz-builder' ) ],
		'feed_links'     => [ __( 'Feed links', 'varz-builder' ), __( 'The RSS links in the page head - the feeds themselves keep working.', 'varz-builder' ) ],
		'dashicons'      => [ __( 'Dashicons for visitors', 'varz-builder' ), __( 'The admin icon font, when the admin bar is not shown.', 'varz-builder' ) ],
		'block_styles'   => [ __( 'WordPress block styles', 'varz-builder' ), __( 'The block library, global styles and layout CSS (about 15 KB per page). Core blocks (columns, gallery, cover, buttons ...) then lose their layout - for sites built with VARZ markup and blocks only. Block themes need these styles.', 'varz-builder' ) ],
	];
}

/**
 * Items switched off.
 *
 * @return string[]
 */
function varz_builder_cleanup(): array {
	$saved = get_option( 'varz_builder_cleanup', [] );
	return is_array( $saved ) ? $saved : [];
}

/**
 * Known keys only.
 *
 * @param mixed $value submitted value.
 * @return string[]
 */
function varz_builder_sanitize_cleanup( $value ): array {
	$all = [ 'emoji', 'jquery_migrate', 'generator', 'rsd', 'shortlink', 'rest_links', 'oembed', 'feed_links', 'dashicons', 'block_styles' ];
	return array_values( array_intersect( $all, array_map( 'sanitize_key', (array) $value ) ) );
}

function varz_builder_cleanup_off( string $item ): bool {
	return in_array( $item, varz_builder_cleanup(), true );
}

// jQuery without jQuery Migrate on the front end (the scripts are registered before "init").
add_action( 'wp_default_scripts', function ( $scripts ) {
	if ( is_admin() || ! varz_builder_cleanup_off( 'jquery_migrate' ) || empty( $scripts->registered['jquery'] ) ) {
		return;
	}
	$scripts->registered['jquery']->deps = array_values( array_diff( $scripts->registered['jquery']->deps, [ 'jquery-migrate' ] ) );
} );

add_action( 'init', function () {
	if ( is_admin() || ! varz_builder_cleanup() ) {
		return;
	}
	if ( varz_builder_cleanup_off( 'emoji' ) ) {
		remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
		remove_action( 'wp_enqueue_scripts', 'wp_enqueue_emoji_styles' );
		remove_action( 'wp_print_styles', 'print_emoji_styles' );
		remove_filter( 'the_content_feed', 'wp_staticize_emoji' );
		remove_filter( 'comment_text_rss', 'wp_staticize_emoji' );
		remove_filter( 'wp_mail', 'wp_staticize_emoji_for_email' );
		add_filter( 'emoji_svg_url', '__return_false' );
	}
	if ( varz_builder_cleanup_off( 'generator' ) ) {
		remove_action( 'wp_head', 'wp_generator' );
		add_filter( 'the_generator', '__return_empty_string' );
	}
	if ( varz_builder_cleanup_off( 'rsd' ) ) {
		remove_action( 'wp_head', 'rsd_link' );
	}
	if ( varz_builder_cleanup_off( 'shortlink' ) ) {
		remove_action( 'wp_head', 'wp_shortlink_wp_head', 10 );
		remove_action( 'template_redirect', 'wp_shortlink_header', 11 );
	}
	if ( varz_builder_cleanup_off( 'rest_links' ) ) {
		remove_action( 'wp_head', 'rest_output_link_wp_head', 10 );
		remove_action( 'template_redirect', 'rest_output_link_header', 11 );
	}
	if ( varz_builder_cleanup_off( 'oembed' ) ) {
		remove_action( 'wp_head', 'wp_oembed_add_discovery_links' );
		remove_action( 'wp_head', 'wp_oembed_add_host_js' );
	}
	if ( varz_builder_cleanup_off( 'feed_links' ) ) {
		remove_action( 'wp_head', 'feed_links', 2 );
		remove_action( 'wp_head', 'feed_links_extra', 3 );
	}
	if ( varz_builder_cleanup_off( 'block_styles' ) ) {
		remove_action( 'wp_body_open', 'wp_global_styles_render_svg_filters' );
		remove_action( 'wp_footer', 'wp_enqueue_global_styles', 1 );
	}
} );

add_action( 'wp_enqueue_scripts', function () {
	if ( varz_builder_cleanup_off( 'dashicons' ) && ! is_admin_bar_showing() ) {
		wp_dequeue_style( 'dashicons' );
	}
}, 100 );

add_filter( 'print_styles_array', function ( $handles ) {
	if ( is_admin() || ! varz_builder_cleanup_off( 'block_styles' ) ) {
		return $handles;
	}
	$drop = [ 'wp-block-library', 'wp-block-library-theme', 'global-styles', 'classic-theme-styles', 'core-block-supports', 'core-block-supports-duotone' ];
	return array_values( array_filter( $handles, function ( $handle ) use ( $drop ) {
		return ! in_array( $handle, $drop, true ) && 0 !== strpos( $handle, 'wp-block-' );
	} ) );
} );

// without the global styles the theme palette's color classes (.has-accent-color ...) are gone - kept here, with the
// palette's own values (the VARZ theme's are its CSS variables, so they follow the Customizer and the dark scheme).
add_action( 'wp_enqueue_scripts', function () {
	if ( ! varz_builder_cleanup_off( 'block_styles' ) ) {
		return;
	}
	$palette = get_theme_support( 'editor-color-palette' );
	$css     = '';
	foreach ( is_array( $palette ) && isset( $palette[0] ) && is_array( $palette[0] ) ? $palette[0] : [] as $color ) {
		if ( empty( $color['slug'] ) || empty( $color['color'] ) ) {
			continue;
		}
		$slug   = sanitize_key( $color['slug'] );
		$value  = str_replace( [ '<', '>', '{', '}', ';' ], '', (string) $color['color'] );
		$css   .= ".has-$slug-color{color:$value!important}.has-$slug-background-color{background-color:$value!important}.has-$slug-border-color{border-color:$value!important}";
	}
	if ( $css ) {
		wp_register_style( 'varz-builder-palette', false, [], VARZ_BUILDER_VERSION );
		wp_enqueue_style( 'varz-builder-palette' );
		wp_add_inline_style( 'varz-builder-palette', $css );
	}
}, 20 );

/**
 * Settings field: a checkbox per item, ticked = switched off.
 */
function varz_builder_cleanup_field(): void {
	$off = varz_builder_cleanup();
	?>
	<fieldset>
		<legend class="screen-reader-text"><?php esc_html_e( 'Clean up', 'varz-builder' ); ?></legend>
		<p class="description" style="margin-bottom:10px;"><?php esc_html_e( 'Tick what your site does not need - it is left out of the pages visitors see (the admin keeps everything).', 'varz-builder' ); ?></p>
		<input type="hidden" name="varz_builder_cleanup[]" value="">
		<?php foreach ( varz_builder_cleanup_items() as $key => $item ) : ?>
			<label style="display:block;margin-bottom:8px;">
				<input type="checkbox" name="varz_builder_cleanup[]" value="<?php echo esc_attr( $key ); ?>" <?php checked( in_array( $key, $off, true ) ); ?>>
				<?php echo esc_html( $item[0] ); ?>
				<span class="description"> - <?php echo esc_html( $item[1] ); ?></span>
			</label>
		<?php endforeach; ?>
	</fieldset>
	<?php
}
