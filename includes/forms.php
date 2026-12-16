<?php
/**
 * Simple contact form: <form data-varz-form="contact"> anywhere in builder markup (pattern "Contact form").
 * assets/js/forms.js posts it here, the message is emailed to the site admin.
 *
 * POST /wp-json/varz-builder/v1/form
 * - a nonce: forms.js fetches a fresh one from GET /varz-builder/v1/form/token right before sending (a nonce
 *   printed into the page would go stale where pages are cached);
 * - spam: hidden "website" field must stay empty, the form must be open for 3+ seconds,
 *   max 5 messages per 10 minutes from one IP;
 * - the visitor's address goes to Reply-To (From stays the site, as mail servers expect);
 * - recipient: VARZ > Settings > Forms - the default address, or the one a form names by key
 *   (data-varz-form-to="sales" -> "_to"): addresses never come from the request, so the endpoint
 *   cannot be used to mail anyone else; subject template, demo mode (nothing is sent);
 * - hooks: varz_builder_form_recipient, varz_builder_form_pre_send (send it elsewhere, e.g. a CRM),
 *   varz_builder_form_submitted (after sending).
 */

defined( 'ABSPATH' ) || exit;

add_action( 'rest_api_init', function () {
	// a fresh nonce for one form submission - fetched by forms.js right before sending, so it also works on
	// cached pages (a nonce printed into the page would go stale in a page cache)
	register_rest_route( 'varz-builder/v1', '/form/token', [
		'methods'             => WP_REST_Server::READABLE,
		'permission_callback' => '__return_true', // public: anyone may send the contact form
		'callback'            => function () {
			$response = rest_ensure_response( [ 'token' => wp_create_nonce( 'varz_builder_form' ) ] );
			$response->header( 'Cache-Control', 'no-store' );
			return $response;
		},
	] );
	register_rest_route( 'varz-builder/v1', '/form', [
		'methods'             => WP_REST_Server::CREATABLE,
		'permission_callback' => '__return_true', // public form: the nonce and the spam checks are in the callback
		'callback'            => 'varz_builder_form_submit',
	] );
} );

function varz_builder_form_submit( WP_REST_Request $request ) {
	$params = $request->get_body_params() ? $request->get_body_params() : $request->get_params();
	$fail   = new WP_Error( 'varz_form_failed', __( 'The message could not be sent.', 'varz-builder' ), [ 'status' => 400 ] );

	// the form's nonce (/form/token)
	$token = isset( $params['_token'] ) ? sanitize_text_field( (string) $params['_token'] ) : '';
	if ( ! $token || ! wp_verify_nonce( $token, 'varz_builder_form' ) ) {
		return new WP_Error( 'varz_form_token', __( 'The form expired - please send it again.', 'varz-builder' ), [ 'status' => 403 ] );
	}

	// bots: honeypot filled or sent faster than a human types
	$opened = isset( $params['_opened'] ) ? (int) $params['_opened'] : 0;
	if ( ! empty( $params['website'] ) || ! $opened || ( time() - $opened ) < 3 ) {
		return $fail;
	}

	// rate limit per IP
	$ip    = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	$key   = 'varz_form_' . md5( $ip );
	$count = (int) get_transient( $key );
	if ( $count >= 5 ) {
		return new WP_Error( 'varz_form_limit', __( 'Too many messages, please try again later.', 'varz-builder' ), [ 'status' => 429 ] );
	}

	$email = sanitize_email( $params['email'] ?? '' );
	if ( ! is_email( $email ) ) {
		return new WP_Error( 'varz_form_email', __( 'Please enter a valid email address.', 'varz-builder' ), [ 'status' => 400 ] );
	}
	$name    = sanitize_text_field( $params['name'] ?? '' );
	$message = sanitize_textarea_field( $params['message'] ?? '' );

	// any other fields added to the form in the builder: "Label: value" lines
	$fields = [];
	foreach ( $params as $field => $value ) {
		if ( in_array( $field, [ 'name', 'email', 'message', 'website' ], true ) || 0 === strpos( (string) $field, '_' ) || count( $fields ) >= 30 ) {
			continue;
		}
		// a checkbox group (name="options[]"): its checked values, comma separated (plain values only)
		if ( is_array( $value ) ) {
			$value = implode( ', ', array_filter( array_map( 'sanitize_text_field', array_filter( $value, 'is_scalar' ) ), 'strlen' ) );
		}
		$fields[ sanitize_text_field( ucfirst( str_replace( [ '-', '_' ], ' ', (string) $field ) ) ) ] = mb_substr( sanitize_textarea_field( (string) $value ), 0, 2000 );
	}

	$data = [
		'to'      => sanitize_key( $params['_to'] ?? '' ),
		'form'    => sanitize_key( $params['_form'] ?? 'contact' ),
		'name'    => mb_substr( $name, 0, 200 ),
		'email'   => $email,
		'message' => mb_substr( $message, 0, 5000 ),
		'fields'  => $fields,
		'page'    => esc_url_raw( $params['_page'] ?? '' ),
	];

	$settings = varz_builder_forms_settings();
	// demo mode: everything as usual, but nothing is sent
	$sent = $settings['demo'] ? true : apply_filters( 'varz_builder_form_pre_send', null, $data ); // a CRM or another system can take over (true / WP_Error)
	if ( null === $sent ) {
		$site = wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES );
		// the named recipient (by key), else the default address, else the admin email
		$to = '';
		foreach ( $settings['recipients'] as $recipient ) {
			if ( $data['to'] && $recipient['key'] === $data['to'] ) {
				$to = $recipient['emails'];
			}
		}
		$to      = $to ? $to : ( $settings['to'] ? $settings['to'] : get_option( 'admin_email' ) );
		$to      = apply_filters( 'varz_builder_form_recipient', array_map( 'trim', explode( ',', $to ) ), $data );
		$subject = strtr(
			$settings['subject'] ? $settings['subject'] : '[{site}] {form}: {name}',
			[
				'{site}'  => $site,
				'{form}'  => ucfirst( str_replace( [ '-', '_' ], ' ', $data['form'] ) ),
				'{name}'  => $data['name'] ? $data['name'] : $email,
				'{email}' => $email,
				'{page}'  => $data['page'],
			]
		);
		$subject = str_replace( [ "\r", "\n" ], ' ', $subject );
		$body    = __( 'Name', 'varz-builder' ) . ': ' . $data['name'] . "\n" . __( 'Email', 'varz-builder' ) . ': ' . $email . "\n";
		foreach ( $fields as $label => $value ) {
			$body .= $label . ': ' . $value . "\n";
		}
		$body .= "\n" . $data['message'] . "\n\n-- \n";
		/* translators: %s: page address */
		$body .= sprintf( __( 'Sent from %s', 'varz-builder' ), $data['page'] ? $data['page'] : home_url( '/' ) );
		$sent  = wp_mail( $to, $subject, $body, [ 'Reply-To: ' . ( $data['name'] ? str_replace( [ '"', "\r", "\n" ], '', $data['name'] ) . ' <' . $email . '>' : $email ) ] );
	}

	set_transient( $key, $count + 1, 10 * MINUTE_IN_SECONDS );
	do_action( 'varz_builder_form_submitted', $data, $sent );

	if ( is_wp_error( $sent ) ) {
		return $sent;
	}
	return $sent ? [ 'sent' => true ] : new WP_Error( 'varz_form_mail', __( 'The message could not be sent.', 'varz-builder' ), [ 'status' => 500 ] );
}

/**
 * Front end: the small form script (and the sending spinner) once, when a form is printed - in post content,
 * any block (widgets, synced patterns, popups, theme parts) or a classic widget. Printed in the footer, so a
 * form anywhere on the page gets it; the next forms find it enqueued.
 *
 * @param string $html content being printed.
 * @return string the same content.
 */
function varz_builder_forms_enqueue( $html ) {
	static $done = false;
	if ( $done || is_admin() || ! is_string( $html ) || false === strpos( $html, 'data-varz-form' ) ) {
		return $html;
	}
	$done = true;
	wp_enqueue_script( 'varz-builder-forms', VARZ_BUILDER_URL . 'assets/js/forms.js', [], VARZ_BUILDER_VERSION, [ 'in_footer' => true, 'strategy' => 'defer' ] );
	$settings = varz_builder_forms_settings();
	wp_localize_script( 'varz-builder-forms', 'varzBuilderForms', [
		'url'      => esc_url_raw( rest_url( 'varz-builder/v1/form' ) ),
		'token'    => esc_url_raw( rest_url( 'varz-builder/v1/form/token' ) ),
		// for forms without their own texts
		'success'  => $settings['success'],
		'error'    => $settings['error'],
		'sending'  => __( 'Sending...', 'varz-builder' ),
		// a checkbox group with data-varz-form-required and nothing checked
		'required' => __( 'Please check at least one box.', 'varz-builder' ),
	] );
	// while sending (aria-busy): a spinner after the submit button's text - slower with reduced motion
	wp_register_style( 'varz-builder-forms', false, [], VARZ_BUILDER_VERSION );
	wp_enqueue_style( 'varz-builder-forms' );
	wp_add_inline_style( 'varz-builder-forms', 'form[data-varz-form][aria-busy=true] [type=submit]{cursor:progress}form[data-varz-form][aria-busy=true] [type=submit]::after{content:"";display:inline-block;flex-shrink:0;width:1em;height:1em;margin-inline-start:.4em;vertical-align:-.15em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;box-sizing:border-box;animation:varz-form-spin .7s linear infinite}@keyframes varz-form-spin{to{transform:rotate(1turn)}}@media (prefers-reduced-motion:reduce){form[data-varz-form][aria-busy=true] [type=submit]::after{animation-duration:2s}}' );
	return $html;
}
add_filter( 'render_block', 'varz_builder_forms_enqueue', 99 );
foreach ( [ 'the_content', 'widget_text', 'widget_block_content' ] as $varz_builder_hook ) {
	add_filter( $varz_builder_hook, 'varz_builder_forms_enqueue', 99 );
}
