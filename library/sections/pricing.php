<?php
/**
 * Library section: three price plans, the middle one highlighted.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Pricing - three plans', 'varz-builder' ),
	'category' => 'pricing',
	'keywords' => [ 'pricing', 'plans', 'prices', 'packages', 'subscription' ],
	'content'  => [
		'eyebrow' => __( 'Pricing', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'Simple plans, [[no surprises]]', 'varz-builder' ),
		'text'    => __( 'Pick the plan that fits you now - you can change it at any time.', 'varz-builder' ),
		'period'  => __( '/ month', 'varz-builder' ),
		'badge'   => __( 'Most popular', 'varz-builder' ),
		'plans'   => [
			[ __( 'Starter', 'varz-builder' ), '$19', __( 'For individuals who are just starting.', 'varz-builder' ), [ __( 'First feature', 'varz-builder' ), __( 'Second feature', 'varz-builder' ), __( 'Email support', 'varz-builder' ) ], __( 'Choose Starter', 'varz-builder' ), '#' ],
			[ __( 'Pro', 'varz-builder' ), '$49', __( 'For growing teams that need more.', 'varz-builder' ), [ __( 'Everything in Starter', 'varz-builder' ), __( 'Third feature', 'varz-builder' ), __( 'Fourth feature', 'varz-builder' ), __( 'Priority support', 'varz-builder' ) ], __( 'Choose Pro', 'varz-builder' ), '#' ],
			[ __( 'Business', 'varz-builder' ), '$99', __( 'For companies with bigger needs.', 'varz-builder' ), [ __( 'Everything in Pro', 'varz-builder' ), __( 'Fifth feature', 'varz-builder' ), __( 'A personal contact', 'varz-builder' ) ], __( 'Choose Business', 'varz-builder' ), '#' ],
		],
	],
	'render'   => function ( array $c ): string {
		$out = '';
		foreach ( $c['plans'] as $i => $p ) {
			$hot   = 1 === $i;
			$items = '';
			foreach ( $p[3] as $li ) {
				$items .= varz_builder_lib_check( $li );
			}
			$out .= varz_builder_lib_in( 'div', '--pos:relative;--d:flex;--fld:column;--g:18px;--ta:start;--p:36px 32px;--p-s:28px 22px;--br:22px;--bgc:var(--vz-c-' . ( $hot ? 'black' : 'light' ) . ');--c:' . ( $hot ? varz_builder_lib_w( 75 ) : 'var(--vz-c-font)' ) . ';--bw:' . ( $hot ? '2px' : '1px' ) . ';--bs:solid;--bc:' . ( $hot ? 'var(--vz-c-accent)' : 'var(--vz-c-border)' ) . ';' . ( $hot ? '--bsh:0 30px 60px -30px ' . varz_builder_lib_a( 60 ) . ';' : '' ),
				( $hot ? '<span style="--pos:absolute;--t:-14px;--l:32px;--p:5px 12px;--br:999px;--bgc:var(--vz-c-accent);--c:var(--vz-c-white);--fs:12px;--fw:700;--ls:.08em;--tt:uppercase;">' . esc_html( $c['badge'] ) . '</span>' : '' )
				. '<h3 style="--m:0;--fs:1.25rem;--fw:700;--c:var(--vz-c-' . ( $hot ? 'white' : 'dark' ) . ');">' . esc_html( $p[0] ) . '</h3>'
				. '<p style="--m:0;--d:flex;--ai:baseline;--g:6px;"><span style="--fs:3rem;--fw:700;--lh:1;--ls:-.03em;--c:var(--vz-c-' . ( $hot ? 'white' : 'dark' ) . ');">' . esc_html( $p[1] ) . '</span><span style="--c:' . ( $hot ? varz_builder_lib_w( 60 ) : 'var(--vz-c-muted)' ) . ';">' . esc_html( $c['period'] ) . '</span></p>'
				. '<p style="--m:0;--c:' . ( $hot ? varz_builder_lib_w( 70 ) : 'var(--vz-c-muted)' ) . ';">' . esc_html( $p[2] ) . '</p>'
				. '<ul style="--m:0;--p:18px 0 0;--lst:none;--d:flex;--fld:column;--g:10px;--bw:1px 0 0;--bs:solid;--bc:' . ( $hot ? varz_builder_lib_w( 12 ) : 'var(--vz-c-border)' ) . ';--fs:15px;">' . $items . '</ul>'
				. varz_builder_lib_btns( [ [ $p[4], $p[5], $hot ? 'primary' : 'outline' ] ], '--mbs:auto;--pbs:8px;--fld:column;' ), .12 * $i );
		}
		return varz_builder_lib_light( true )
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:flex;--fld:column;--g:60px;">'
			. varz_builder_lib_head( $c, false, true )
			. '<div style="--d:grid;--gtc:repeat(3,minmax(0,1fr));--g:24px;--ai:stretch;--gtc-x:1fr;--maw-x:520px;--m-x:0 auto;--w-x:100%;">' . $out . '</div></div></section>';
	},
];
