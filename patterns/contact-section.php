<?php
/**
 * Pattern: contact section - heading, text and contact details next to the contact form.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'       => __( 'Contact section', 'varz-builder' ),
	'description' => __( 'Heading, text and contact details next to a contact form.', 'varz-builder' ),
	'category'    => __( 'Forms', 'varz-builder' ),
	'keywords'    => [ 'contact', 'form', 'section', 'columns' ],
	'needs_html'  => true,
	'icon'        => 'view-column-2',
	'html'        => '<section style="--p:64px 20px;--p-m:40px 16px;">'
		. '<div style="--d:grid;--gtc:minmax(0,1fr) minmax(0,1.2fr);--g:48px;--gtc-m:1fr;--g-m:32px;--maw:var(--vz-container-maw, 1200px);--m:0 auto;">'
		. '<div>'
		. '<h2 style="--m:0 0 16px;">' . esc_html__( 'Get in touch', 'varz-builder' ) . '</h2>'
		. '<p style="--m:0 0 24px;--c:var(--vz-c-muted);">' . esc_html__( 'Questions, ideas or a project in mind? Send a message - we usually answer within one business day.', 'varz-builder' ) . '</p>'
		. '<p style="--m:0 0 8px;"><strong>' . esc_html__( 'Email', 'varz-builder' ) . ':</strong> hello@example.com</p>'
		. '<p style="--m:0;"><strong>' . esc_html__( 'Phone', 'varz-builder' ) . ':</strong> +1 555 0100</p>'
		. '</div>'
		. varz_builder_contact_form_html()
		. '</div></section>',
];
