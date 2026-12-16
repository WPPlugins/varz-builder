<?php
/**
 * Library section: contact - heading and details beside the contact form (sent by includes/forms.php).
 * Forms are stripped from content saved without unfiltered_html: offered only to users who have it.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'      => __( 'Contact - details and form', 'varz-builder' ),
	'category'   => 'contact',
	'keywords'   => [ 'contact', 'form', 'email', 'message', 'get in touch' ],
	'needs_html' => true,
	'content'    => [
		'eyebrow' => __( 'Contact', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'Let us [[talk]]', 'varz-builder' ),
		'text'    => __( 'Send us a message and we will get back to you within one business day.', 'varz-builder' ),
		'rows'    => [
			[ 'mail', __( 'Email', 'varz-builder' ), 'hello@example.com' ],
			[ 'phone', __( 'Phone', 'varz-builder' ), '+1 555 0100' ],
			[ 'map-pin', __( 'Address', 'varz-builder' ), __( '123 Example Street, City', 'varz-builder' ) ],
		],
	],
	'render'     => function ( array $c ): string {
		require_once VARZ_BUILDER_DIR . 'includes/patterns.php';
		$rows = '';
		foreach ( $c['rows'] as $r ) {
			$rows .= varz_builder_lib_row( $r, false, 'soft' );
		}
		return varz_builder_lib_light( true, '110px', '64px' )
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:grid;--gtc:1fr 1.2fr;--g:64px;--ai:start;--gtc-m:1fr;--g-m:40px;">'
			. '<div style="--d:flex;--fld:column;--g:32px;">' . varz_builder_lib_head( $c ) . '<div style="--d:grid;--g:22px;">' . $rows . '</div></div>'
			. varz_builder_lib_in( 'div', '--p:40px;--p-s:24px;--br:22px;--bgc:var(--vz-c-light);--bw:1px;--bs:solid;--bc:var(--vz-c-border);--bsh:0 30px 60px -40px rgba(0,0,0,.35);', str_replace( 'style="--maw:560px;"', 'style="--maw:none;"', varz_builder_contact_form_html() ), .15 )
			. '</div></section>';
	},
];
