<?php
/**
 * Library page: Services - page header, two services in detail, ways to work, pricing, FAQ, call to action.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'       => __( 'Services', 'varz-builder' ),
	'order'       => 30,
	'description' => __( 'What you offer in detail, with plans, prices and answers.', 'varz-builder' ),
	'sections'    => [
		[ 'page-header', [ 'eyebrow' => __( 'Services', 'varz-builder' ), 'title' => __( 'Everything you need, [[in one place]]', 'varz-builder' ) ] ],
		'feature',
		[ 'feature', [ 'num' => '02', 'icon' => 'settings', 'title' => __( 'A second service, [[step by step]]', 'varz-builder' ), 'tag' => __( 'New', 'varz-builder' ), 'flip' => true ] ],
		'plans',
		'pricing',
		'faq',
		'cta-band',
	],
];
