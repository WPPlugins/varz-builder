<?php
/**
 * Plugin Name: VARZ Builder
 * Plugin URI: https://varz.dev/wordpress/varz-builder/
 * Description: Responsive pages without extra CSS: a visual builder that writes every style into the HTML as VARZ CSS variables - one small framework file covers them all. Nothing is generated or compiled, no post meta.
 * Version: 1.2.1
 * Requires at least: 6.5
 * Requires PHP: 8.2
 * Author: VARZ team, the ExS team
 * Author URI: https://varz.dev/wordpress/
 * License: GNU General Public License v3 or later
 * License URI: https://www.gnu.org/licenses/gpl-3.0.html
 * Text Domain: varz-builder
 */

defined( 'ABSPATH' ) || exit;

define( 'VARZ_BUILDER_VERSION', '1.2.1' );
define( 'VARZ_BUILDER_FILE', __FILE__ );
define( 'VARZ_BUILDER_DIR', plugin_dir_path( __FILE__ ) );
define( 'VARZ_BUILDER_URL', plugin_dir_url( __FILE__ ) );

/**
 * Is this a REST API request? (REST_REQUEST is defined later, when the request is parsed.)
 */
function varz_builder_is_rest_request(): bool {
	$uri = isset( $_SERVER['REQUEST_URI'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '';
	// pretty permalinks: /wp-json/...; plain ones: ?rest_route=/...
	return false !== strpos( $uri, '/' . rest_get_url_prefix() . '/' ) || (bool) preg_match( '/[?&]rest_route=/', $uri );
}

/**
 * The plugin's own scripts and styles: version + the file's time, so an updated file reaches browsers at once
 * (the plugin version alone stays the same between releases).
 */
function varz_builder_asset_version( $src ) {
	$base = preg_replace( '#^https?:#', '', VARZ_BUILDER_URL );
	$path = preg_replace( '#^https?:#', '', strtok( (string) $src, '?' ) );
	if ( 0 !== strpos( $path, $base ) ) {
		return $src;
	}
	$file = VARZ_BUILDER_DIR . substr( $path, strlen( $base ) );
	return is_file( $file ) ? add_query_arg( 'ver', VARZ_BUILDER_VERSION . '.' . filemtime( $file ), $src ) : $src;
}
add_filter( 'script_loader_src', 'varz_builder_asset_version' );
add_filter( 'style_loader_src', 'varz_builder_asset_version' );

// every request: access rules, content helpers, framework assets + variable names, style filter (content saved
// anywhere: admin, REST, XML-RPC ...), global settings, the admin bar link (front end too), menu item icons
require VARZ_BUILDER_DIR . 'includes/settings.php';
require VARZ_BUILDER_DIR . 'includes/content.php';
require VARZ_BUILDER_DIR . 'includes/page-template.php';
require VARZ_BUILDER_DIR . 'includes/assets.php';
require VARZ_BUILDER_DIR . 'includes/cleanup.php';
require VARZ_BUILDER_DIR . 'includes/prefix.php';
require VARZ_BUILDER_DIR . 'includes/kses.php';
require VARZ_BUILDER_DIR . 'includes/global.php';
require VARZ_BUILDER_DIR . 'includes/admin-bar.php';
require VARZ_BUILDER_DIR . 'includes/menu-icons.php';
require VARZ_BUILDER_DIR . 'includes/posts-block.php';
require VARZ_BUILDER_DIR . 'includes/conditions.php';

$varz_builder_admin = is_admin();
$varz_builder_rest  = varz_builder_is_rest_request();

// front end and REST: the contact form (its script, its endpoint), the dynamic elements (TOC, breadcrumbs, share ...)
if ( ! $varz_builder_admin ) {
	require VARZ_BUILDER_DIR . 'includes/forms.php';
	require VARZ_BUILDER_DIR . 'includes/dynamic-elements.php';
}
// block editor (admin) and the REST requests it makes (block patterns): blocks, patterns
if ( $varz_builder_admin || $varz_builder_rest ) {
	require VARZ_BUILDER_DIR . 'includes/block.php';
	require VARZ_BUILDER_DIR . 'includes/blocks.php';
	require VARZ_BUILDER_DIR . 'includes/patterns.php';
}
// admin: "Edit with VARZ" links, the builder screen, the settings page, the conversion tool
if ( $varz_builder_admin ) {
	require VARZ_BUILDER_DIR . 'includes/admin.php';
	require VARZ_BUILDER_DIR . 'includes/admin-menu.php';
	require VARZ_BUILDER_DIR . 'includes/settings-page.php';
	require VARZ_BUILDER_DIR . 'includes/convert-tool.php';
	require VARZ_BUILDER_DIR . 'includes/editor.php';
}
// starter sites: export (admin), the import steps (REST), VARZ > Starter sites
if ( $varz_builder_admin || $varz_builder_rest ) {
	require VARZ_BUILDER_DIR . 'includes/starter/tokens.php';
	require VARZ_BUILDER_DIR . 'includes/starter/export.php';
	require VARZ_BUILDER_DIR . 'includes/starter/import.php';
}
if ( $varz_builder_admin ) {
	require VARZ_BUILDER_DIR . 'includes/starter/admin.php';
}
// builder save endpoint
if ( $varz_builder_rest ) {
	require VARZ_BUILDER_DIR . 'includes/rest.php';
}
// the page inside the builder iframe (?varz_builder_canvas=ID with its nonce - checked in canvas.php, which does
// nothing on any other request)
require VARZ_BUILDER_DIR . 'includes/canvas.php';
// the Library (sections, pages, patterns): its REST route and the previews' document (?varz_builder_library=1
// with its nonce) - the definitions load only when asked for
require VARZ_BUILDER_DIR . 'includes/library.php';
// theme settings export / import / reset (Customizer, with the VARZ theme): the Customizer - its screen and its
// preview - and the REST route for images; $wp_customize exists from plugins_loaded on.
if ( $varz_builder_admin || $varz_builder_rest ) {
	require VARZ_BUILDER_DIR . 'includes/settings-transfer.php';
} else {
	add_action( 'plugins_loaded', function () {
		if ( isset( $GLOBALS['wp_customize'] ) ) {
			require_once VARZ_BUILDER_DIR . 'includes/settings-transfer.php';
		}
	}, 20 );
}
unset( $varz_builder_admin, $varz_builder_rest );
