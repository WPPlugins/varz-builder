<?php
/**
 * Library section: dark cards - ways to work together, offers, offices.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Ways to work - dark cards', 'varz-builder' ),
	'category' => 'features',
	'keywords' => [ 'options', 'offers', 'cards', 'dark', 'packages' ],
	'content'  => [
		'eyebrow' => __( 'Work with us', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'Choose the way [[that suits you]]', 'varz-builder' ),
		'text'    => '',
		'cards'   => [
			[ 'calendar', __( 'One project', 'varz-builder' ), __( 'A clear scope, a fixed timeline and a result you can use.', 'varz-builder' ) ],
			[ 'handshake', __( 'Ongoing partnership', 'varz-builder' ), __( 'A team at your side every month, as your needs change.', 'varz-builder' ) ],
			[ 'message-circle', __( 'Advice on demand', 'varz-builder' ), __( 'Book a session whenever you need a second opinion.', 'varz-builder' ) ],
		],
	],
	'render'   => function ( array $c ): string {
		$out = '';
		foreach ( $c['cards'] as $i => $m ) {
			$out .= varz_builder_lib_in( 'div', '--d:flex;--fld:column;--g:12px;--ta:start;--p:32px;--br:20px;--bgc:' . varz_builder_lib_w( 5 ) . ';--bw:1px;--bs:solid;--bc:' . varz_builder_lib_w( 12 ) . ';--tr:border-color .3s ease;--hov-bc:var(--vz-c-accent);', varz_builder_lib_ibox( $m[0] ) . '<h3 style="--m:8px 0 0;--fs:1.375rem;--fw:700;--c:var(--vz-c-white);">' . esc_html( $m[1] ) . '</h3><p style="--m:0;">' . esc_html( $m[2] ) . '</p>', .1 * $i );
		}
		return varz_builder_lib_dark( '110px' ) . '<div style="' . VARZ_BUILDER_LIB_WRAP . '--pos:relative;--z:1;--d:flex;--fld:column;--g:48px;">'
			. varz_builder_lib_head( $c, true )
			. '<div style="--d:grid;--gtc:repeat(' . count( $c['cards'] ) . ',minmax(0,1fr));--g:24px;--gtc-x:1fr;">' . $out . '</div></div></section>';
	},
];
