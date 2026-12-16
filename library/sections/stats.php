<?php
/**
 * Library section: an accent band with four counters (they count up when they come into view).
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Stats - accent band', 'varz-builder' ),
	'category' => 'stats',
	'keywords' => [ 'stats', 'numbers', 'counter', 'facts', 'band' ],
	'content'  => [
		/* translators: sample numbers - written as numbers are in your language (the counter keeps the marks) */
		'stats' => [ [ __( '1,200', 'varz-builder' ), '+', __( 'Happy customers', 'varz-builder' ) ], [ '98', '%', __( 'Satisfaction', 'varz-builder' ) ], [ '15', '', __( 'Years of experience', 'varz-builder' ) ], [ '24', '/7', __( 'Support', 'varz-builder' ) ] ],
	],
	'render'   => function ( array $c ): string {
		$out = '';
		foreach ( $c['stats'] as $i => $s ) {
			$out .= varz_builder_lib_in( 'div', '--d:flex;--fld:column;--g:10px;--ta:start;--p:0 0 0 22px;--p-s:0 0 0 14px;--bw:0 0 0 2px;--bs:solid;--bc:' . varz_builder_lib_w( 30 ) . ';',
				'<p data-varz-counter data-vz-duration="1600" style="--m:0;--fs:clamp(2.6rem, 6vw, 4.2rem);--fw:700;--lh:1;--ls:-.04em;--c:var(--vz-c-white);"><span data-vz-count>' . esc_html( $s[0] ) . '</span>' . ( '' !== $s[1] ? '<span>' . esc_html( $s[1] ) . '</span>' : '' ) . '</p><p style="--m:0;--c:' . varz_builder_lib_w( 85 ) . ';">' . esc_html( $s[2] ) . '</p>', .1 * $i );
		}
		return '<section style="--pos:relative;--of:hidden;--p:96px ' . VARZ_BUILDER_LIB_EDGE . ';--p-m:64px ' . VARZ_BUILDER_LIB_EDGE . ';--bgc:var(--vz-c-accent);--bgi:radial-gradient(700px 400px at 100% 0%, ' . varz_builder_lib_w( 20 ) . ', transparent 70%), linear-gradient(135deg, var(--vz-c-accent), var(--vz-c-accent2));">'
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:grid;--gtc:repeat(4,minmax(0,1fr));--g:40px;--gtc-x:repeat(2,minmax(0,1fr));--g-s:36px 20px;">' . $out . '</div></section>';
	},
];
