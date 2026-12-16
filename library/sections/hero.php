<?php
/**
 * Library section: dark hero - pill, big title, text, buttons, checks; a KPI card and a badge beside it.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Hero - dark with cards', 'varz-builder' ),
	'category' => 'hero',
	'keywords' => [ 'hero', 'header', 'intro', 'dark', 'banner' ],
	'content'  => [
		'pill_tag' => __( 'New', 'varz-builder' ),
		'pill'     => __( 'A short announcement', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'    => __( 'A clear promise for [[your visitors]]', 'varz-builder' ),
		'text'     => __( 'One or two sentences about what you offer, who it is for and why it matters. Keep it short and concrete.', 'varz-builder' ),
		'buttons'  => [ [ __( 'Get started', 'varz-builder' ), '#' ], [ __( 'Learn more', 'varz-builder' ), '#', 'ghost' ] ],
		'checks'   => [ __( 'First benefit', 'varz-builder' ), __( 'Second benefit', 'varz-builder' ), __( 'Third benefit', 'varz-builder' ) ],
		'kpi'      => [ __( 'Monthly growth', 'varz-builder' ), '+38%', __( 'this year', 'varz-builder' ) ],
		'badge'    => [ __( 'Trusted by teams', 'varz-builder' ), __( 'All over the world', 'varz-builder' ) ],
	],
	'render'   => function ( array $c ): string {
		$card = '--z:2;--bgc:color-mix(in srgb, var(--vz-c-black) 88%, var(--vz-c-white));--bw:1px;--bs:solid;--bc:' . varz_builder_lib_w( 12 ) . ';--br:18px;--p:22px 24px;--bsh:0 30px 60px -30px rgba(0,0,0,.8);';
		$bars = '';
		foreach ( [ 30, 44, 38, 58, 66, 80, 100 ] as $i => $h ) {
			$bars .= '<span style="--d:block;--fl:1;--h:' . $h . '%;--br:4px 4px 0 0;--bgc:' . ( 6 === $i ? 'var(--vz-c-accent)' : varz_builder_lib_w( 16 ) ) . ';"></span>';
		}
		$visual = '<div style="--pos:relative;--miw:0;--mih:460px;--mih-m:360px;">'
			. varz_builder_lib_in( 'div', '--pos:absolute;--t:0;--r:0;--w:84%;', varz_builder_lib_rings( 400, 'display:block;width:100%;height:auto;', .14 ), .15, 'scale(.92)' )
			. varz_builder_lib_in( 'div', '--pos:absolute;--l:0;--t:70px;--w:260px;' . $card,
				'<p style="--m:0 0 6px;--fs:13px;--c:' . varz_builder_lib_w( 60 ) . ';">' . esc_html( $c['kpi'][0] ) . '</p><p style="--m:0 0 16px;--fs:30px;--fw:700;--c:var(--vz-c-white);--lh:1;">' . esc_html( $c['kpi'][1] ) . ' <span style="--fs:14px;--fw:500;--c:var(--vz-c-accent);">' . esc_html( $c['kpi'][2] ) . '</span></p><div aria-hidden="true" style="--d:flex;--ai:flex-end;--g:6px;--h:70px;">' . $bars . '</div>', .35, 'translateY(30px)' )
			. varz_builder_lib_in( 'div', '--pos:absolute;--r:4%;--b:20px;--w:240px;--d-s:none;' . $card,
				'<div style="--d:flex;--ai:center;--g:12px;">' . varz_builder_lib_ibox( 'check', 'solid', 20, 10 ) . '<div><p style="--m:0;--fs:15px;--fw:600;--c:var(--vz-c-white);">' . esc_html( $c['badge'][0] ) . '</p><p style="--m:0;--fs:13px;--c:' . varz_builder_lib_w( 60 ) . ';">' . esc_html( $c['badge'][1] ) . '</p></div></div>', .55, 'translateY(30px)' )
			. '</div>';
		$checks = '';
		foreach ( $c['checks'] as $text ) {
			$checks .= varz_builder_lib_check( $text );
		}
		return varz_builder_lib_dark( '160px' )
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--pos:relative;--z:1;--d:grid;--gtc:1.1fr 1fr;--g:64px;--ai:center;--gtc-m:1fr;--g-m:48px;">'
			. '<div style="--d:flex;--fld:column;--g:24px;--ta:start;--miw:0;">'
			. '<p style="--m:0;--d:inline-flex;--as:flex-start;--ai:center;--g:10px;--p:6px 16px 6px 6px;--br:999px;--bgc:' . varz_builder_lib_w( 7 ) . ';--bw:1px;--bs:solid;--bc:' . varz_builder_lib_w( 14 ) . ';--fs:14px;--c:var(--vz-c-white);"><span style="--d:inline-block;--p:3px 10px;--br:999px;--bgc:var(--vz-c-accent);--fw:600;">' . esc_html( $c['pill_tag'] ) . '</span>' . esc_html( $c['pill'] ) . '</p>'
			. '<h1 style="--m:0;--fs:clamp(2.6rem, 6vw, 4.8rem);--lh:1.04;--ls:-.045em;--fw:700;--c:var(--vz-c-white);">' . varz_builder_lib_t( $c['title'] ) . '</h1>'
			. '<p style="--m:0;--maw:560px;--fs:1.2rem;--lh:1.65;">' . esc_html( $c['text'] ) . '</p>'
			. varz_builder_lib_in( 'div', '', varz_builder_lib_btns( $c['buttons'], '--mbs:6px;' ), .25 )
			. varz_builder_lib_in( 'ul', '--m:12px 0 0;--p:0;--lst:none;--d:flex;--flw:wrap;--g:10px 24px;--fs:15px;--c:' . varz_builder_lib_w( 80 ) . ';', $checks, .35 )
			. '</div>' . $visual . '</div></section>';
	},
];
