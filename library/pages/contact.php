<?php
/**
 * Library page: Contact - page header, details with the form, next steps, map.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'       => __( 'Contact', 'varz-builder' ),
	'order'       => 40,
	'description' => __( 'How to reach you: contact form, details, what happens next and a map.', 'varz-builder' ),
	'sections'    => [
		[ 'page-header', [ 'eyebrow' => __( 'Contact', 'varz-builder' ), 'title' => __( 'Get in [[touch]]', 'varz-builder' ), 'chips' => [] ] ],
		'contact',
		[ 'next-steps', [ 'bg' => 'light' ] ],
		'map',
	],
];
