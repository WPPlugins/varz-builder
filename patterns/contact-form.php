<?php
/**
 * Pattern: simple contact form (name, email, message) - sent by includes/forms.php.
 * Success / error texts are attributes of the form, so they are edited with the markup.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'       => __( 'Contact form', 'varz-builder' ),
	'description' => __( 'Name, email and message - the message is emailed to the site admin.', 'varz-builder' ),
	'category'    => __( 'Forms', 'varz-builder' ),
	'keywords'    => [ 'contact', 'form', 'email' ],
	'needs_html'  => true,
	'icon'        => 'edit-document',
	'html'        => varz_builder_contact_form_html(),
];
