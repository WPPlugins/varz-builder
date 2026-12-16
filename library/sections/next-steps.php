<?php
/**
 * Library section: numbered next steps in a row (what happens after someone gets in touch).
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Next steps - numbered row', 'varz-builder' ),
	'category' => 'process',
	'keywords' => [ 'next steps', 'process', 'numbers', 'what happens next' ],
	'content'  => [
		'eyebrow' => __( 'What happens next', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'After you [[get in touch]]', 'varz-builder' ),
		'text'    => '',
		'steps'   => [
			[ __( 'We reply within a day', 'varz-builder' ), __( 'You get a personal answer, not an automatic one.', 'varz-builder' ) ],
			[ __( 'A short call', 'varz-builder' ), __( 'We talk about your goals and answer your questions.', 'varz-builder' ) ],
			[ __( 'A clear offer', 'varz-builder' ), __( 'You receive a proposal with costs and a timeline.', 'varz-builder' ) ],
		],
		'bg'      => 'light',
	],
	'render'   => function ( array $c ): string {
		$out = '';
		foreach ( $c['steps'] as $i => $s ) {
			$out .= varz_builder_lib_in( 'div', '--d:flex;--g:18px;--ai:flex-start;--ta:start;', '<span style="--d:inline-flex;--fls:0;--ai:center;--jc:center;--w:46px;--h:46px;--br:14px;--bgc:var(--vz-c-accent);--c:var(--vz-c-white);--fw:700;">' . ( $i + 1 ) . '</span><div><h3 style="--m:0 0 4px;--fs:1.125rem;--fw:600;--c:var(--vz-c-dark);">' . esc_html( $s[0] ) . '</h3><p style="--m:0;--c:var(--vz-c-muted);">' . esc_html( $s[1] ) . '</p></div>', .1 * $i );
		}
		return varz_builder_lib_light( 'bg' === $c['bg'], '96px', '64px' ) . '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:flex;--fld:column;--g:44px;">'
			. varz_builder_lib_head( $c )
			. '<div style="--d:grid;--gtc:repeat(' . count( $c['steps'] ) . ',minmax(0,1fr));--g:32px;--gtc-x:1fr;">' . $out . '</div></div></section>';
	},
];
