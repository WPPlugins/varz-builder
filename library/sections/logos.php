<?php
/**
 * Library section: dark logo cards - clients, partners or projects.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Clients - logo cards', 'varz-builder' ),
	'category' => 'logos',
	'keywords' => [ 'logos', 'clients', 'partners', 'brands', 'dark' ],
	'content'  => [
		'eyebrow' => __( 'Clients', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'Teams that [[work with us]]', 'varz-builder' ),
		'text'    => __( 'Replace these placeholder logos with your clients or partners.', 'varz-builder' ),
		'logos'   => [ [ 'Northwind', 'circle', __( 'Retail', 'varz-builder' ) ], [ 'Lumen', 'square', __( 'Energy', 'varz-builder' ) ], [ 'Summit', 'peak', __( 'Travel', 'varz-builder' ) ], [ 'Tidal', 'wave', __( 'Finance', 'varz-builder' ) ] ],
	],
	'render'   => function ( array $c ): string {
		$cards = '';
		foreach ( $c['logos'] as $i => $l ) {
			$cards .= varz_builder_lib_in( 'div', '--miw:0;', '<div style="--pos:relative;--of:hidden;--d:flex;--fld:column;--ai:center;--jc:center;--g:22px;--h:100%;--mih:200px;--mih-s:150px;--p:36px 28px;--p-s:24px 14px;--g-s:16px;--br:20px;--bw:1px;--bs:solid;--bc:' . varz_builder_lib_w( 10 ) . ';--bgc:' . varz_builder_lib_w( 3 ) . ';--bgi:radial-gradient(300px 180px at 50% 120%, ' . varz_builder_lib_a( 26 ) . ', transparent 70%);--tr:all .4s ' . VARZ_BUILDER_LIB_EASE . ';--hov-bc:' . varz_builder_lib_a( 70 ) . ';--hov-tf:translateY(-6px);">'
				. '<div style="--d:flex;--ai:center;--jc:center;--w:100%;--maw:220px;--c:var(--vz-c-white);">' . varz_builder_lib_logo( $l[0], $l[1] ) . '</div>'
				. '<p style="--m:0;--d:inline-flex;--ai:center;--g:8px;--fs:12px;--fw:700;--ls:.12em;--tt:uppercase;--c:' . varz_builder_lib_w( 55 ) . ';"><span aria-hidden="true" style="--d:block;--w:7px;--h:7px;--br:50%;--bgc:var(--vz-c-accent);"></span>' . esc_html( $l[2] ) . '</p>'
				. '</div>', .08 * $i );
		}
		return varz_builder_lib_dark( '110px', '', false )
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--pos:relative;--z:1;--d:flex;--fld:column;--g:52px;--g-m:36px;">'
			. varz_builder_lib_head( $c, true, true )
			. '<div style="--d:grid;--gtc:repeat(' . min( 4, count( $c['logos'] ) ) . ',minmax(0,1fr));--gtc-m:repeat(2,minmax(0,1fr));--g:20px;--g-s:12px;">' . $cards . '</div>'
			. '</div></section>';
	},
];
