<?php
/**
 * Library section: three testimonial cards with stars and initials avatars.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Testimonials - three cards', 'varz-builder' ),
	'category' => 'testimonials',
	'keywords' => [ 'testimonials', 'reviews', 'quotes', 'customers', 'cards' ],
	'content'  => [
		'eyebrow' => __( 'Testimonials', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'What [[our clients]] say', 'varz-builder' ),
		'text'    => '',
		'quotes'  => [
			[ __( 'A short quote from a happy customer about the result and how it felt to work together.', 'varz-builder' ), __( 'Alex Morgan', 'varz-builder' ), __( 'Founder, Company', 'varz-builder' ) ],
			[ __( 'A short quote from a happy customer about the result and how it felt to work together.', 'varz-builder' ), __( 'Sam Lee', 'varz-builder' ), __( 'Manager, Company', 'varz-builder' ) ],
			[ __( 'A short quote from a happy customer about the result and how it felt to work together.', 'varz-builder' ), __( 'Jordan Blake', 'varz-builder' ), __( 'Director, Company', 'varz-builder' ) ],
		],
	],
	'render'   => function ( array $c ): string {
		$stars = '<span role="img" aria-label="' . esc_attr__( '5 of 5 stars', 'varz-builder' ) . '" style="--d:inline-flex;--g:2px;--c:var(--vz-c-accent);">' . str_repeat( varz_builder_lib_icon( 'star', 18 ), 5 ) . '</span>';
		$out   = '';
		foreach ( $c['quotes'] as $i => $q ) {
			$out .= varz_builder_lib_in( 'figure', '--m:0;--d:flex;--fld:column;--g:20px;--ta:start;--p:34px 30px;--p-s:26px 22px;--br:20px;--bgc:var(--vz-c-light);--bw:1px;--bs:solid;--bc:var(--vz-c-border);',
				$stars
				. '<blockquote style="--m:0;--p:0;--bw:0;--fs:1.1rem;--lh:1.6;--c:var(--vz-c-font);"><p style="--m:0;">' . esc_html( $q[0] ) . '</p></blockquote>'
				. '<figcaption style="--mbs:auto;--d:flex;--ai:center;--g:14px;">' . varz_builder_lib_avatar( $q[1] ) . '<span style="--d:flex;--fld:column;"><strong style="--c:var(--vz-c-dark);">' . esc_html( $q[1] ) . '</strong><span style="--fs:14px;--c:var(--vz-c-muted);">' . esc_html( $q[2] ) . '</span></span></figcaption>', .12 * $i );
		}
		return varz_builder_lib_light( true, '110px', '64px' )
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:flex;--fld:column;--g:56px;">'
			. varz_builder_lib_head( $c, false, true )
			. '<div style="--d:grid;--gtc:repeat(3,minmax(0,1fr));--g:24px;--gtc-x:1fr;">' . $out . '</div></div></section>';
	},
];
