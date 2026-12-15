<?php
/**
 * Pattern: stats row - four counters with labels (assets/js/counter.js counts them up when they come into view).
 */

defined( 'ABSPATH' ) || exit;

$varz_builder_stat = function ( string $number, string $suffix, string $label ): string {
	return '<div style="--ta:center;">'
		. '<p data-varz-counter data-vz-duration="2000" style="--m:0;--fs:48px;--fw:800;--lh:1.1;--c:var(--vz-c-dark);"><span data-vz-count>' . esc_html( $number ) . '</span>' . ( $suffix ? '<span>' . esc_html( $suffix ) . '</span>' : '' ) . '</p>'
		. '<p style="--m:4px 0 0;--c:var(--vz-c-muted);">' . esc_html( $label ) . '</p></div>';
};

return [
	'title'       => __( 'Stats row', 'varz-builder' ),
	'description' => __( 'Four numbers that count up when they come into view, with labels.', 'varz-builder' ),
	'category'    => __( 'Sections', 'varz-builder' ),
	'keywords'    => [ 'stats', 'numbers', 'counter', 'facts' ],
	'icon'        => 'stats',
	'html'        => '<section style="--p:64px 20px;--p-m:40px 16px;">'
		. '<div style="--d:grid;--gtc:repeat(4,minmax(0,1fr));--gtc-m:repeat(2,minmax(0,1fr));--g:32px;--g-m:24px;--maw:var(--vz-container-maw, 1200px);--m:0 auto;">'
		/* translators: a sample number - written as numbers are in your language (the counter keeps the marks) */
		. $varz_builder_stat( __( '1,200', 'varz-builder' ), '+', __( 'Happy customers', 'varz-builder' ) )
		. $varz_builder_stat( '98', '%', __( 'Satisfaction', 'varz-builder' ) )
		. $varz_builder_stat( '24', '/7', __( 'Support', 'varz-builder' ) )
		. $varz_builder_stat( '15', '', __( 'Years of experience', 'varz-builder' ) )
		. '</div></section>',
];
