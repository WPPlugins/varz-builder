<?php
/**
 * Library section: light centered hero - eyebrow, big title, text, two buttons, a row of logos under it.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Hero - centered', 'varz-builder' ),
	'category' => 'hero',
	'keywords' => [ 'hero', 'header', 'intro', 'centered', 'light' ],
	'content'  => [
		'eyebrow' => __( 'Welcome', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'Build something [[people love]]', 'varz-builder' ),
		'text'    => __( 'A short introduction that explains what you do and invites visitors to take the next step.', 'varz-builder' ),
		'buttons' => [ [ __( 'Get started', 'varz-builder' ), '#' ], [ __( 'Contact us', 'varz-builder' ), '#', 'outline' ] ],
		'note'    => __( 'Trusted by companies like these', 'varz-builder' ),
		'logos'   => [ [ 'Northwind', 'circle' ], [ 'Lumen', 'square' ], [ 'Summit', 'peak' ], [ 'Tidal', 'wave' ] ],
	],
	'render'   => function ( array $c ): string {
		$logos = '';
		foreach ( $c['logos'] as $l ) {
			$logos .= '<div style="--w:150px;--w-s:120px;--c:var(--vz-c-muted);--o:.8;">' . varz_builder_lib_logo( $l[0], $l[1] ) . '</div>';
		}
		return '<section style="--pos:relative;--of:hidden;--p:150px ' . VARZ_BUILDER_LIB_EDGE . ' 110px;--p-m:96px ' . VARZ_BUILDER_LIB_EDGE . ' 64px;--bgc:var(--vz-c-light);--ta:center;--bgi:radial-gradient(800px 420px at 50% 0%, ' . varz_builder_lib_a( 14 ) . ', transparent 70%);">'
			. '<div style="--maw:860px;--m:0 auto;--d:flex;--fld:column;--ai:center;--g:24px;">'
			. varz_builder_lib_eyebrow( $c['eyebrow'], false, true )
			. '<h1 style="--m:0;--fs:clamp(2.6rem, 6vw, 4.6rem);--lh:1.05;--ls:-.045em;--fw:700;--c:var(--vz-c-dark);">' . varz_builder_lib_t( $c['title'] ) . '</h1>'
			. '<p style="--m:0;--maw:620px;--fs:1.2rem;--lh:1.65;--c:var(--vz-c-muted);">' . esc_html( $c['text'] ) . '</p>'
			. varz_builder_lib_btns( $c['buttons'], '--jc:center;--mbs:6px;--w-s:100%;' )
			. '</div>'
			. varz_builder_lib_in( 'div', '--maw:960px;--m:72px auto 0;--m-m:48px auto 0;--d:flex;--fld:column;--ai:center;--g:24px;',
				'<p style="--m:0;--fs:13px;--fw:700;--ls:.12em;--tt:uppercase;--c:var(--vz-c-muted);">' . esc_html( $c['note'] ) . '</p>'
				. '<div style="--d:flex;--flw:wrap;--jc:center;--ai:center;--g:24px 56px;--g-s:20px 32px;">' . $logos . '</div>', .2 )
			. '</section>';
	},
];
