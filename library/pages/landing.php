<?php
/**
 * Library page: Landing - one offer: centered hero, values, split, pricing, testimonials, FAQ, call to action.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'       => __( 'Landing page', 'varz-builder' ),
	'order'       => 50,
	'description' => __( 'One offer on one page, for a campaign or a product launch.', 'varz-builder' ),
	'sections'    => [ 'hero-centered', 'values', 'split', 'pricing', 'testimonials', 'faq', 'cta' ],
];
