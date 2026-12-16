<?php
/**
 * Library page: About - page header, story, values, team, quote, call to action.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'       => __( 'About', 'varz-builder' ),
	'order'       => 20,
	'description' => __( 'Who you are: your story, values and team.', 'varz-builder' ),
	'sections'    => [
		[ 'page-header', [ 'chips' => [] ] ],
		'story',
		'values',
		'team',
		'statement',
		[ 'cta-band', [] ],
	],
];
