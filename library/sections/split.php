<?php
/**
 * Library section: text with icon rows and a button beside a dark progress panel with a badge.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Split - text and progress panel', 'varz-builder' ),
	'category' => 'features',
	'keywords' => [ 'split', 'features', 'how it works', 'panel', 'progress' ],
	'content'  => [
		'eyebrow' => __( 'How we work', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'A simple process with [[clear results]]', 'varz-builder' ),
		'text'    => __( 'Explain your approach in one or two sentences.', 'varz-builder' ),
		'rows'    => [ [ 'search', __( 'Listen', 'varz-builder' ), __( 'We learn what you need and why.', 'varz-builder' ) ], [ 'pencil', __( 'Plan', 'varz-builder' ), __( 'We agree on the steps and the timeline.', 'varz-builder' ) ], [ 'rocket', __( 'Deliver', 'varz-builder' ), __( 'We do the work and keep you updated.', 'varz-builder' ) ] ],
		'button'  => [ __( 'See how it works', 'varz-builder' ), '#' ],
		'panel'   => [ 'icon' => 'chart-column', 'label' => __( 'Overview', 'varz-builder' ), 'title' => __( 'This quarter', 'varz-builder' ), 'bars' => [ [ __( 'Goals reached', 'varz-builder' ), 92 ], [ __( 'On time', 'varz-builder' ), 86 ], [ __( 'Returning clients', 'varz-builder' ), 74 ] ], 'note' => __( 'Measured every month', 'varz-builder' ) ],
		'badge'   => [ __( 'Rated 4.9 / 5', 'varz-builder' ), __( 'by our clients', 'varz-builder' ) ],
		'flip'    => false,
	],
	'render'   => function ( array $c ): string {
		$flip = ! empty( $c['flip'] );
		$rows = '';
		foreach ( $c['rows'] as $i => $r ) {
			$rows .= varz_builder_lib_in( 'div', '', varz_builder_lib_row( $r, false, 'dark' ), .15 + .1 * $i );
		}
		$visual = varz_builder_lib_in( 'div', '--pos:relative;--miw:0;',
			varz_builder_lib_panel( $c['panel'] )
			. '<div style="--pos:absolute;--r:-18px;--r-m:12px;--b:-26px;--pos-s:relative;--r-s:auto;--b-s:auto;--w-s:fit-content;--mbs-s:-20px;--mis-s:auto;--mie-s:16px;--d:flex;--ai:center;--g:12px;--p:16px 22px;--br:16px;--bgc:var(--vz-c-accent);--c:var(--vz-c-white);--bsh:0 24px 50px -20px var(--vz-c-accent);">' . varz_builder_lib_icon( 'star', 26 ) . '<div><p style="--m:0;--fw:700;">' . esc_html( $c['badge'][0] ) . '</p><p style="--m:0;--fs:14px;--c:' . varz_builder_lib_w( 80 ) . ';">' . esc_html( $c['badge'][1] ) . '</p></div></div>', 0, 'translateY(40px)' );
		$text   = '<div style="--d:flex;--fld:column;--g:26px;--ta:start;--miw:0;">'
			. varz_builder_lib_head( $c, false, false, .1 )
			. $rows
			. ( empty( $c['button'] ) ? '' : varz_builder_lib_in( 'div', '--mbs:6px;', varz_builder_lib_btns( [ [ $c['button'][0], $c['button'][1], 'outline' ] ] ), .5 ) )
			. '</div>';
		return varz_builder_lib_light()
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:grid;--gtc:1fr 1fr;--g:80px;--ai:center;--gtc-m:1fr;--g-m:64px;">' . ( $flip ? $text . $visual : $visual . $text )
			. '</div></section>';
	},
];
