<?php
/**
 * Access settings (VARZ > Settings): which post types and which user roles can use the builder
 * and the "VARZ content" block. Administrators always can (no lock-out).
 *
 * Users without the unfiltered_html capability (everyone but administrators on multisite, or any site
 * with DISALLOW_UNFILTERED_HTML) can edit too - WordPress filters their content when it is saved:
 * VARZ styles stay (includes/kses.php), scripts, forms and embeds are removed.
 */

defined( 'ABSPATH' ) || exit;

/** Builder access until the settings are saved: pages and posts, administrators and editors. */
function varz_builder_access_defaults(): array {
	return [
		'post_types' => [ 'page', 'post' ],
		'roles'      => [ 'administrator', 'editor' ],
	];
}

function varz_builder_access(): array {
	$saved = get_option( 'varz_builder_access', [] );
	$saved = is_array( $saved ) ? $saved : [];
	return array_merge( varz_builder_access_defaults(), array_intersect_key( array_map( fn( $v ) => (array) $v, $saved ), varz_builder_access_defaults() ) );
}

/**
 * Post types the builder can be enabled for: everything with an editor screen.
 */
function varz_builder_available_post_types(): array {
	$out = [];
	foreach ( get_post_types( [ 'show_ui' => true ], 'objects' ) as $type ) {
		if ( post_type_supports( $type->name, 'editor' ) && ! in_array( $type->name, [ 'attachment', 'wp_block', 'wp_navigation', 'wp_template', 'wp_template_part' ], true ) ) {
			$out[ $type->name ] = $type->labels->name;
		}
	}
	return $out;
}

/**
 * Current user may use the builder: administrator, or one of the chosen roles.
 */
function varz_builder_user_role_allowed(): bool {
	if ( ! is_user_logged_in() ) {
		return false;
	}
	if ( current_user_can( 'manage_options' ) || is_super_admin() ) {
		return true;
	}
	$roles = varz_builder_access()['roles'];
	return (bool) array_intersect( (array) wp_get_current_user()->roles, $roles );
}

/**
 * How the builder saves a page: "blocks" - VARZ blocks, editable in the block editor too (parts no
 * VARZ block reproduces exactly stay in "VARZ content" blocks); "html" - one Custom HTML block.
 */
function varz_builder_save_as(): string {
	return 'html' === get_option( 'varz_builder_save_as', 'blocks' ) ? 'html' : 'blocks';
}

/* ---------- forms (VARZ > Settings > Forms; used by includes/forms.php) ---------- */

/**
 * Form settings: default recipient, extra recipients by key (forms pick one with data-varz-form-to="key" - the
 * address never leaves the server), subject template, default messages, demo mode (nothing is sent).
 *
 * @return array{to: string, recipients: array, subject: string, success: string, error: string, demo: bool}
 */
function varz_builder_forms_settings(): array {
	$saved = get_option( 'varz_builder_forms', [] );
	return wp_parse_args(
		is_array( $saved ) ? $saved : [],
		[
			'to'         => '',
			'recipients' => [],
			'subject'    => '[{site}] {form}: {name}',
			'success'    => __( 'Thank you! Your message has been sent - we will answer soon.', 'varz-builder' ),
			'error'      => __( 'The message could not be sent. Please try again or write to us directly.', 'varz-builder' ),
			'demo'       => false,
		]
	);
}

/**
 * Known recipients only: key (lowercase), label, addresses (valid ones, comma separated).
 */
function varz_builder_sanitize_forms( $value ): array {
	$value  = is_array( $value ) ? $value : [];
	$emails = fn( $list ) => implode( ', ', array_filter( array_map( 'sanitize_email', explode( ',', (string) $list ) ), 'is_email' ) );
	$rows   = [];
	foreach ( (array) ( $value['recipients'] ?? [] ) as $row ) {
		$key = sanitize_key( $row['key'] ?? '' );
		$to  = $emails( $row['emails'] ?? '' );
		if ( '' !== $key && '' !== $to ) {
			$rows[ $key ] = [ 'key' => $key, 'label' => sanitize_text_field( $row['label'] ?? '' ), 'emails' => $to ];
		}
	}
	return [
		'to'         => $emails( $value['to'] ?? '' ),
		'recipients' => array_values( $rows ),
		'subject'    => sanitize_text_field( $value['subject'] ?? '' ),
		'success'    => sanitize_text_field( $value['success'] ?? '' ),
		'error'      => sanitize_text_field( $value['error'] ?? '' ),
		'demo'       => ! empty( $value['demo'] ),
	];
}
