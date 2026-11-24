<?php
/**
 * "Edit with VARZ" in the admin bar - on the front end (singular views) and in the admin.
 */

defined( 'ABSPATH' ) || exit;

add_action( 'admin_bar_menu', function ( WP_Admin_Bar $bar ) {
	$post = is_admin() ? get_post() : ( is_singular() ? get_queried_object() : null );
	if ( ! $post instanceof WP_Post || ! varz_builder_user_can_edit( $post ) ) {
		return;
	}
	$bar->add_node( [
		'id'    => 'varz-builder',
		'title' => esc_html__( 'Edit with VARZ', 'varz-builder' ),
		'href'  => varz_builder_editor_url( $post ),
	] );
}, 81 );
