<?php
/**
 * Library section: dark contact details - heading beside address, phone, email and hours rows.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Contact details - dark', 'varz-builder' ),
	'category' => 'contact',
	'keywords' => [ 'contact', 'address', 'location', 'phone', 'email', 'hours', 'dark' ],
	'content'  => [
		'eyebrow' => __( 'Visit us', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'We would love to [[hear from you]]', 'varz-builder' ),
		'text'    => __( 'Drop by, call or write - whatever suits you best.', 'varz-builder' ),
		'rows'    => [
			[ 'map-pin', __( 'Address', 'varz-builder' ), __( '123 Example Street, City', 'varz-builder' ) ],
			[ 'phone', __( 'Phone', 'varz-builder' ), '+1 555 0100' ],
			[ 'mail', __( 'Email', 'varz-builder' ), 'hello@example.com' ],
			[ 'clock', __( 'Opening hours', 'varz-builder' ), __( 'Monday to Friday, 9:00 - 17:00', 'varz-builder' ) ],
		],
	],
	'render'   => function ( array $c ): string {
		$out = '';
		foreach ( $c['rows'] as $i => $r ) {
			$out .= varz_builder_lib_in( 'div', '', varz_builder_lib_row( $r, true ), .1 * $i );
		}
		return varz_builder_lib_dark( '110px' ) . '<div style="' . VARZ_BUILDER_LIB_WRAP . '--pos:relative;--z:1;--d:grid;--gtc:1fr 1.2fr;--g:64px;--ai:center;--gtc-m:1fr;">'
			. varz_builder_lib_head( $c, true )
			. '<div style="--d:grid;--gtc:1fr 1fr;--gtc-s:1fr;--g:28px;">' . $out . '</div></div></section>';
	},
];
