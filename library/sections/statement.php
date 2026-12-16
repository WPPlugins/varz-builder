<?php
/**
 * Library section: dark, one big quote or statement with a caption.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Big quote - dark', 'varz-builder' ),
	'category' => 'testimonials',
	'keywords' => [ 'quote', 'statement', 'testimonial', 'mission', 'dark' ],
	'content'  => [
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'text'    => __( 'A short, memorable sentence about your mission or [[what a customer said]] about working with you.', 'varz-builder' ),
		'caption' => __( 'Name, Company', 'varz-builder' ),
	],
	'render'   => function ( array $c ): string {
		return '<section style="--pos:relative;--of:hidden;--p:130px ' . VARZ_BUILDER_LIB_EDGE . ';--p-m:80px ' . VARZ_BUILDER_LIB_EDGE . ';--bgc:var(--vz-c-black);--ta:center;--bgi:radial-gradient(600px 300px at 50% 100%, ' . varz_builder_lib_a( 30 ) . ', transparent 70%);">'
			. '<figure style="--maw:980px;--m:0 auto;--d:flex;--fld:column;--g:28px;--ai:center;--pos:relative;--z:1;">'
			. varz_builder_lib_in( 'div', '--d:inline-flex;', varz_builder_lib_icon( 'quote', 44, '--c:var(--vz-c-accent);' ) )
			. varz_builder_lib_in( 'blockquote', '--m:0;--p:0;--bw:0;--fs:clamp(1.6rem, 4vw, 2.8rem);--lh:1.25;--fw:600;--ls:-.03em;--c:var(--vz-c-white);', '<p style="--m:0;">' . varz_builder_lib_t( $c['text'] ) . '</p>', .1 )
			. varz_builder_lib_in( 'figcaption', '--fs:13px;--fw:700;--ls:.16em;--tt:uppercase;--c:' . varz_builder_lib_w( 55 ) . ';', esc_html( $c['caption'] ), .2 )
			. '</figure>' . varz_builder_lib_rings( 520, 'position:absolute;left:-180px;top:-180px;', .05 ) . '</section>';
	},
];
