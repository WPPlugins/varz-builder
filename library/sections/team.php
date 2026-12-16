<?php
/**
 * Library section: team - four people with initials avatars, role and a short line.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Team - four people', 'varz-builder' ),
	'category' => 'about',
	'keywords' => [ 'team', 'people', 'staff', 'members', 'about' ],
	'content'  => [
		'eyebrow' => __( 'Team', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'The people [[behind it]]', 'varz-builder' ),
		'text'    => __( 'A small team with a lot of experience.', 'varz-builder' ),
		'people'  => [
			[ __( 'Alex Morgan', 'varz-builder' ), __( 'Founder', 'varz-builder' ) ],
			[ __( 'Sam Lee', 'varz-builder' ), __( 'Design', 'varz-builder' ) ],
			[ __( 'Jordan Blake', 'varz-builder' ), __( 'Development', 'varz-builder' ) ],
			[ __( 'Taylor Reed', 'varz-builder' ), __( 'Support', 'varz-builder' ) ],
		],
	],
	'render'   => function ( array $c ): string {
		$out = '';
		foreach ( $c['people'] as $i => $p ) {
			$out .= varz_builder_lib_in( 'div', '--d:flex;--fld:column;--ai:center;--g:12px;--ta:center;--p:32px 20px;--br:20px;--bgc:var(--vz-c-bg);',
				varz_builder_lib_avatar( $p[0], 96 ) . '<h3 style="--m:8px 0 0;--fs:1.2rem;--fw:700;--c:var(--vz-c-dark);">' . esc_html( $p[0] ) . '</h3><p style="--m:0;--c:var(--vz-c-muted);">' . esc_html( $p[1] ) . '</p>', .1 * $i );
		}
		return varz_builder_lib_light( false, '110px', '64px' )
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:flex;--fld:column;--g:56px;">'
			. varz_builder_lib_head( $c, false, true )
			. '<div style="--d:grid;--gtc:repeat(4,minmax(0,1fr));--g:24px;--gtc-l:repeat(2,minmax(0,1fr));--gtc-s:1fr;">' . $out . '</div></div></section>';
	},
];
