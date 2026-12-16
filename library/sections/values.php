<?php
/**
 * Library section: three light value cards under a centered heading.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Values - three cards', 'varz-builder' ),
	'category' => 'features',
	'keywords' => [ 'values', 'benefits', 'cards', 'why us', 'features' ],
	'content'  => [
		'eyebrow' => __( 'Why us', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'What makes us [[different]]', 'varz-builder' ),
		'text'    => __( 'Three reasons people choose to work with you.', 'varz-builder' ),
		'cards'   => [
			[ 'heart', __( 'Care', 'varz-builder' ), __( 'A sentence about this value and what it means for your clients.', 'varz-builder' ) ],
			[ 'zap', __( 'Speed', 'varz-builder' ), __( 'A sentence about this value and what it means for your clients.', 'varz-builder' ) ],
			[ 'award', __( 'Quality', 'varz-builder' ), __( 'A sentence about this value and what it means for your clients.', 'varz-builder' ) ],
		],
	],
	'render'   => function ( array $c ): string {
		$out = '';
		foreach ( $c['cards'] as $i => $v ) {
			$out .= varz_builder_lib_in( 'div', '--d:flex;--fld:column;--g:14px;--ta:start;--p:38px 34px;--p-s:28px 24px;--br:20px;--bgc:var(--vz-c-light);--bw:1px;--bs:solid;--bc:var(--vz-c-border);--tr:transform .35s ease, box-shadow .35s ease;--hov-tf:translateY(-6px);--hov-bsh:0 30px 60px -30px rgba(0,0,0,.3);',
				varz_builder_lib_ibox( $v[0], 'soft', 28, 16 ) . '<h3 style="--m:10px 0 0;--fs:1.5rem;--fw:700;--c:var(--vz-c-dark);">' . esc_html( $v[1] ) . '</h3><p style="--m:0;--c:var(--vz-c-muted);">' . esc_html( $v[2] ) . '</p>', .12 * $i );
		}
		return varz_builder_lib_light( true, '110px', '64px' )
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:flex;--fld:column;--g:56px;">'
			. varz_builder_lib_head( $c, false, true )
			. '<div style="--d:grid;--gtc:repeat(' . count( $c['cards'] ) . ',minmax(0,1fr));--g:24px;--gtc-x:1fr;">' . $out . '</div></div></section>';
	},
];
