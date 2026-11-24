<?php
/**
 * Theme settings: export, import, reset - Customizer > "Export, import & reset" (with the VARZ theme).
 *
 * Everything happens in the Customizer (assets/js/settings-transfer.js):
 * - Export: the current values (unsaved changes included) of every VARZ setting and the logo as a JSON file,
 *   optionally Additional CSS; images are listed with their URLs too, for another site.
 * - Import: a file's values are set in the Customizer - the preview shows them, Publish keeps them (each value
 *   goes through the theme's sanitizer then), closing the Customizer drops them. On another site its images are
 *   found in the Media Library by URL or downloaded (the REST route below).
 * - Reset: every VARZ setting back to its default, the same way (Publish keeps it).
 *
 * File: { format: "varz-settings", version: 1, theme, theme_version, site, date, settings: { id: value },
 * media: { id: url }, custom_css? }.
 */

defined( 'ABSPATH' ) || exit;

/**
 * The logos (Site Identity): moved with the settings, kept by a reset.
 */
const VARZ_BUILDER_TRANSFER_LOGOS = [ 'custom_logo', 'custom_logo_inverse' ];

/**
 * The settings moved: the VARZ theme's Customizer settings (registered) and the logos.
 *
 * @param WP_Customize_Manager $manager the Customizer.
 * @return string[] setting ids.
 */
function varz_builder_transfer_ids( WP_Customize_Manager $manager ): array {
	if ( ! function_exists( 'varz_customizer_settings' ) ) {
		return [];
	}
	$ids = array_merge( array_keys( varz_customizer_settings() ), VARZ_BUILDER_TRANSFER_LOGOS );
	return array_values( array_filter( array_unique( $ids ), fn( $id ) => (bool) $manager->get_setting( $id ) ) );
}

/**
 * Settings holding an attachment id (images): exported with their URLs too.
 *
 * @param string[] $ids setting ids.
 * @return string[]
 */
function varz_builder_transfer_media_ids( array $ids ): array {
	$defs  = function_exists( 'varz_customizer_settings' ) ? varz_customizer_settings() : [];
	$media = VARZ_BUILDER_TRANSFER_LOGOS;
	foreach ( $defs as $id => $def ) {
		if ( isset( $def['type'] ) && 'media' === $def['type'] ) {
			$media[] = $id;
		}
	}
	return array_values( array_intersect( $media, $ids ) );
}

add_action( 'customize_register', function ( WP_Customize_Manager $manager ) {
	if ( ! current_theme_supports( 'varz-customizer' ) || ! current_user_can( 'edit_theme_options' ) ) {
		return;
	}
	$manager->add_section( 'varz_builder_transfer', [
		'title'       => __( 'Export, import & reset', 'varz-builder' ),
		'description' => __( 'Imported and reset settings show in the preview first - Publish keeps them, closing the Customizer without publishing drops them.', 'varz-builder' ),
		'priority'    => 1000,
	] );
	$manager->add_control( new class( $manager, 'varz_builder_transfer', [
		'section'  => 'varz_builder_transfer',
		'settings' => [],
	] ) extends WP_Customize_Control {
		/**
		 * The buttons (settings-transfer.js handles them).
		 */
		public function render_content() {
			$block = 'display:flex;flex-direction:column;gap:8px;margin:0 0 24px;';
			?>
			<div class="varz-transfer">
				<div style="<?php echo esc_attr( $block ); ?>">
					<span class="customize-control-title"><?php esc_html_e( 'Export', 'varz-builder' ); ?></span>
					<span class="description customize-control-description"><?php esc_html_e( 'A file with every theme setting and the logos - as they are in the Customizer now.', 'varz-builder' ); ?></span>
					<label><input type="checkbox" data-varz-transfer="export-css" checked> <?php esc_html_e( 'Include Additional CSS', 'varz-builder' ); ?></label>
					<button type="button" class="button" data-varz-transfer="export"><?php esc_html_e( 'Export settings', 'varz-builder' ); ?></button>
				</div>
				<div style="<?php echo esc_attr( $block ); ?>">
					<span class="customize-control-title"><?php esc_html_e( 'Import', 'varz-builder' ); ?></span>
					<span class="description customize-control-description"><?php esc_html_e( 'A file exported here, on this or another site. Images from another site are downloaded to the Media Library.', 'varz-builder' ); ?></span>
					<input type="file" accept=".json,application/json" data-varz-transfer="file" aria-label="<?php esc_attr_e( 'Settings file to import', 'varz-builder' ); ?>">
					<label><input type="checkbox" data-varz-transfer="import-css" checked> <?php esc_html_e( 'Import Additional CSS (if the file has it)', 'varz-builder' ); ?></label>
					<button type="button" class="button" data-varz-transfer="import" disabled><?php esc_html_e( 'Import settings', 'varz-builder' ); ?></button>
				</div>
				<div style="<?php echo esc_attr( $block ); ?>">
					<span class="customize-control-title"><?php esc_html_e( 'Reset', 'varz-builder' ); ?></span>
					<span class="description customize-control-description"><?php esc_html_e( 'Every theme setting back to its default. The logos, menus and widgets stay.', 'varz-builder' ); ?></span>
					<button type="button" class="button" data-varz-transfer="reset"><?php esc_html_e( 'Reset theme settings', 'varz-builder' ); ?></button>
				</div>
				<p role="status" aria-live="polite" data-varz-transfer="status" style="margin:0;font-weight:600;"></p>
			</div>
			<?php
		}
	} );
}, 20 );

add_action( 'customize_controls_enqueue_scripts', function () {
	global $wp_customize;
	if ( ! current_theme_supports( 'varz-customizer' ) || ! $wp_customize instanceof WP_Customize_Manager ) {
		return;
	}
	$ids      = varz_builder_transfer_ids( $wp_customize );
	$defaults = [];
	foreach ( $ids as $id ) {
		if ( ! in_array( $id, VARZ_BUILDER_TRANSFER_LOGOS, true ) ) {
			$defaults[ $id ] = $wp_customize->get_setting( $id )->default;
		}
	}
	$css = 'custom_css[' . get_stylesheet() . ']';
	wp_enqueue_script( 'varz-builder-settings-transfer', VARZ_BUILDER_URL . 'assets/js/settings-transfer.js', [ 'customize-controls', 'wp-api-fetch', 'wp-i18n' ], VARZ_BUILDER_VERSION, true );
	wp_set_script_translations( 'varz-builder-settings-transfer', 'varz-builder' );
	wp_localize_script( 'varz-builder-settings-transfer', 'varzBuilderTransfer', [
		'ids'          => $ids,
		'defaults'     => $defaults,
		'media'        => varz_builder_transfer_media_ids( $ids ),
		'css'          => $wp_customize->get_setting( $css ) ? $css : '',
		'site'         => untrailingslashit( home_url() ),
		'theme'        => get_template(),
		'themeVersion' => (string) wp_get_theme( get_template() )->get( 'Version' ),
	] );
} );

add_action( 'rest_api_init', function () {
	register_rest_route( 'varz-builder/v1', '/settings/media', [
		'methods'             => 'POST',
		'callback'            => 'varz_builder_transfer_media',
		'permission_callback' => fn() => current_user_can( 'edit_theme_options' ) && current_user_can( 'upload_files' ),
		'args'                => [
			'urls' => [
				'type'     => 'object',
				'required' => true,
			],
		],
	] );
} );

/**
 * Images of an imported settings file (another site): setting id => URL -> setting id => attachment id here.
 * An image already in the Media Library (same URL) is used, else it is downloaded; 0 when that fails.
 *
 * @param WP_REST_Request $request urls: { setting id: image URL }.
 */
function varz_builder_transfer_media( WP_REST_Request $request ): array {
	$out = [];
	foreach ( (array) $request['urls'] as $id => $url ) {
		$url = esc_url_raw( (string) $url, [ 'http', 'https' ] );
		$key = sanitize_key( (string) $id );
		if ( '' === $key ) {
			continue;
		}
		$found = $url ? attachment_url_to_postid( $url ) : 0;
		if ( ! $found && $url && wp_http_validate_url( $url ) ) {
			require_once ABSPATH . 'wp-admin/includes/media.php';
			require_once ABSPATH . 'wp-admin/includes/file.php';
			require_once ABSPATH . 'wp-admin/includes/image.php';
			$new   = media_sideload_image( $url, 0, null, 'id' );
			$found = is_wp_error( $new ) ? 0 : (int) $new;
		}
		$out[ $key ] = (int) $found;
	}
	return $out;
}
