<?php
/**
 * Library section: a dark call-to-action card - title, text, buttons, decorative rings.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Call to action - dark card', 'varz-builder' ),
	'category' => 'cta',
	'keywords' => [ 'call to action', 'cta', 'contact', 'card', 'dark', 'banner' ],
	'content'  => [
		'eyebrow' => __( 'Ready?', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'Let us start [[your project]]', 'varz-builder' ),
		'text'    => __( 'Tell us what you have in mind - we will get back to you with ideas and a plan.', 'varz-builder' ),
		'buttons' => [ [ __( 'Contact us', 'varz-builder' ), '#' ], [ __( 'See our work', 'varz-builder' ), '#', 'ghost' ] ],
		'bg'      => 'bg',
	],
	'render'   => function ( array $c ): string {
		$box = '<div style="--pos:relative;--of:hidden;--d:grid;--gtc:1.5fr 1fr;--g:40px;--ai:center;--gtc-m:1fr;--p:68px 60px;--p-m:44px 26px;--br:26px;--bsh:0 40px 80px -40px rgba(0,0,0,.6);--bgc:var(--vz-c-black);--c:' . varz_builder_lib_w( 72 ) . ';--ta:start;--bgi:radial-gradient(520px 380px at 100% 0%, ' . varz_builder_lib_a( 50 ) . ', transparent 70%), radial-gradient(' . varz_builder_lib_w( 6 ) . ' 1px, transparent 1.6px);--bgs:auto, 24px 24px;">'
			. '<div style="--d:flex;--fld:column;--g:20px;--pos:relative;--z:1;">' . varz_builder_lib_eyebrow( $c['eyebrow'], true ) . varz_builder_lib_h2( $c['title'], true ) . '<p style="--m:0;--fs:1.125rem;">' . esc_html( $c['text'] ) . '</p>'
			. varz_builder_lib_btns( $c['buttons'], '--mbs:8px;' ) . '</div>'
			. '<div style="--d:flex;--jc:center;--d-m:none;--pos:relative;--z:1;">' . varz_builder_lib_rings( 240, 'display:block;', .2 ) . '</div></div>';
		return varz_builder_lib_light( 'bg' === $c['bg'], '96px', '56px' ) . '<div style="' . VARZ_BUILDER_LIB_WRAP . '">' . varz_builder_lib_in( 'div', '', $box, 0, 'translateY(40px) scale(.98)' ) . '</div></section>';
	},
];
