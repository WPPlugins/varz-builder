<?php
/**
 * Library section: a compact accent band - title and text on one side, a button on the other.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Call to action - accent band', 'varz-builder' ),
	'category' => 'cta',
	'keywords' => [ 'call to action', 'cta', 'band', 'banner', 'button' ],
	'content'  => [
		'title'  => __( 'Questions? We are happy to help.', 'varz-builder' ),
		'text'   => __( 'Write to us or call - we answer within one business day.', 'varz-builder' ),
		'button' => [ __( 'Get in touch', 'varz-builder' ), '#', 'light' ],
	],
	'render'   => function ( array $c ): string {
		return '<section style="--p:56px ' . VARZ_BUILDER_LIB_EDGE . ';--bgc:var(--vz-c-accent);--bgi:linear-gradient(135deg, var(--vz-c-accent), var(--vz-c-accent2));--c:' . varz_builder_lib_w( 85 ) . ';">'
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:flex;--flw:wrap;--jc:space-between;--ai:center;--g:24px 40px;">'
			. '<div style="--d:flex;--fld:column;--g:8px;--ta:start;"><h2 style="--m:0;--fs:clamp(1.5rem, 3vw, 2.1rem);--lh:1.2;--fw:700;--c:var(--vz-c-white);">' . esc_html( $c['title'] ) . '</h2><p style="--m:0;--fs:1.1rem;">' . esc_html( $c['text'] ) . '</p></div>'
			. varz_builder_lib_btn( $c['button'] )
			. '</div></section>';
	},
];
