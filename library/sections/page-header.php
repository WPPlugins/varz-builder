<?php
/**
 * Library section: dark page header - eyebrow, title, text, link chips.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Page header - dark', 'varz-builder' ),
	'category' => 'header',
	'keywords' => [ 'page header', 'title', 'intro', 'dark', 'banner' ],
	'content'  => [
		'eyebrow' => __( 'About us', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'The page title with [[a highlight]]', 'varz-builder' ),
		'text'    => __( 'A sentence or two that introduces this page and what visitors will find on it.', 'varz-builder' ),
		'chips'   => [ [ __( 'First topic', 'varz-builder' ), '#' ], [ __( 'Second topic', 'varz-builder' ), '#' ], [ __( 'Third topic', 'varz-builder' ), '#' ] ],
	],
	'render'   => function ( array $c ): string {
		$chips = '';
		foreach ( $c['chips'] as $ch ) {
			$chips .= '<a href="' . esc_url( $ch[1] ) . '" style="--d:inline-flex;--ai:center;--p:9px 18px;--br:999px;--bw:1px;--bs:solid;--bc:' . varz_builder_lib_w( 20 ) . ';--c:var(--vz-c-white);--td:none;--fs:15px;--tr:all .25s ease;--hov-bgc:var(--vz-c-accent);--hov-bc:var(--vz-c-accent);--hov-c:var(--vz-c-white);">' . esc_html( $ch[0] ) . '</a>';
		}
		return varz_builder_lib_dark( '150px' )
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--pos:relative;--z:1;--d:flex;--fld:column;--g:22px;--ta:start;">'
			. '<div style="--d:flex;">' . varz_builder_lib_eyebrow( $c['eyebrow'], true ) . '</div>'
			. '<h1 style="--m:0;--maw:900px;--fs:clamp(2.4rem, 6vw, 4.2rem);--lh:1.05;--ls:-.04em;--fw:700;--c:var(--vz-c-white);">' . varz_builder_lib_t( $c['title'] ) . '</h1>'
			. '<p style="--m:0;--maw:640px;--fs:1.2rem;--lh:1.65;">' . esc_html( $c['text'] ) . '</p>'
			. ( $chips ? varz_builder_lib_in( 'div', '--d:flex;--flw:wrap;--g:10px;--mbs:6px;', $chips, .2 ) : '' )
			. '</div>'
			. varz_builder_lib_rings( 460, 'position:absolute;right:-120px;bottom:-200px;', .07 )
			. '</section>';
	},
];
