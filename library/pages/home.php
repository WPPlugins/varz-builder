<?php
/**
 * Library page: Home - hero, logos band, services, stats, process, testimonials, call to action.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'       => __( 'Home', 'varz-builder' ),
	'order'       => 10,
	'description' => __( 'A complete front page: hero, services, numbers, process, reviews and a call to action.', 'varz-builder' ),
	'sections'    => [ 'hero', 'marquee', 'cards', 'stats', 'steps', 'testimonials', 'cta' ],
];
