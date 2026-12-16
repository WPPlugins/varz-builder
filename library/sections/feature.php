<?php
/**
 * Library section: one service or feature in detail - text with checked items beside a dark progress panel.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Feature detail - text and panel', 'varz-builder' ),
	'category' => 'features',
	'keywords' => [ 'feature', 'service', 'detail', 'split', 'progress' ],
	'content'  => [
		'num'     => '01',
		'icon'    => 'layers',
		'eyebrow' => __( 'Service', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'One service, [[explained in detail]]', 'varz-builder' ),
		'text'    => __( 'Describe what is included, how it works and what the client gets at the end.', 'varz-builder' ),
		'items'   => [ [ __( 'First part', 'varz-builder' ), __( 'A short explanation.', 'varz-builder' ) ], [ __( 'Second part', 'varz-builder' ), __( 'A short explanation.', 'varz-builder' ) ], [ __( 'Third part', 'varz-builder' ), __( 'A short explanation.', 'varz-builder' ) ], [ __( 'Fourth part', 'varz-builder' ), __( 'A short explanation.', 'varz-builder' ) ] ],
		'button'  => [ __( 'Ask about it', 'varz-builder' ), '#' ],
		'panel'   => [ 'icon' => 'chart-column', 'label' => __( 'Overview', 'varz-builder' ), 'title' => __( 'Project progress', 'varz-builder' ), 'bars' => [ [ __( 'Research', 'varz-builder' ), 100 ], [ __( 'Design', 'varz-builder' ), 80 ], [ __( 'Launch', 'varz-builder' ), 55 ] ], 'note' => __( 'Updated every week', 'varz-builder' ) ],
		'tag'     => __( 'Most popular', 'varz-builder' ),
		'flip'    => false,
	],
	'render'   => function ( array $c ): string {
		$flip = ! empty( $c['flip'] );
		$li   = '';
		foreach ( $c['items'] as $i => $it ) {
			$li .= varz_builder_lib_in( 'li', '--d:flex;--fld:column;--g:6px;--p:18px 20px;--br:14px;--bgc:var(--vz-c-light);--bw:1px;--bs:solid;--bc:var(--vz-c-border);', '<span style="--d:inline-flex;--ai:center;--g:8px;--fw:600;--c:var(--vz-c-dark);">' . varz_builder_lib_icon( 'check', 18, '--c:var(--vz-c-accent);' ) . esc_html( $it[0] ) . '</span><span style="--fs:15px;--c:var(--vz-c-muted);">' . esc_html( $it[1] ) . '</span>', .1 + .08 * $i );
		}
		$text   = '<div style="--d:flex;--fld:column;--g:22px;--ta:start;--miw:0;">'
			. varz_builder_lib_in( 'div', '--d:flex;--fld:column;--g:18px;', '<div style="--d:flex;--ai:center;--g:14px;">' . varz_builder_lib_ibox( $c['icon'], 'solid', 26, 14 ) . '<span style="--fs:14px;--fw:700;--ls:.12em;--tt:uppercase;--c:var(--vz-c-muted);">' . esc_html( $c['num'] . ' / ' . $c['eyebrow'] ) . '</span></div>' . varz_builder_lib_h2( $c['title'] ) . '<p style="--m:0;--fs:1.125rem;--c:var(--vz-c-muted);">' . esc_html( $c['text'] ) . '</p>' )
			. '<ul style="--m:0;--p:0;--lst:none;--d:grid;--gtc:1fr 1fr;--g:14px;--gtc-s:1fr;">' . $li . '</ul>'
			. varz_builder_lib_in( 'div', '--mbs:6px;', varz_builder_lib_btns( [ $c['button'] ] ), .4 )
			. '</div>';
		$visual = varz_builder_lib_in( 'div', '--pos:relative;--miw:0;', varz_builder_lib_panel( $c['panel'] )
			. '<div style="--pos:absolute;' . ( $flip ? '--l:-18px;' : '--r:-18px;' ) . '--l-m:auto;--r-m:12px;--t:-20px;--p:12px 18px;--br:12px;--bgc:var(--vz-c-accent);--c:var(--vz-c-white);--fw:700;--bsh:0 20px 40px -16px var(--vz-c-accent);">' . esc_html( $c['tag'] ) . '</div>', 0, 'translateY(40px)' );
		return '<section style="--p:110px ' . VARZ_BUILDER_LIB_EDGE . ';--p-m:64px ' . VARZ_BUILDER_LIB_EDGE . ';--bgc:var(--vz-c-' . ( $flip ? 'bg' : 'light' ) . ');">'
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:grid;--gtc:' . ( $flip ? '1.15fr 1fr' : '1fr 1.15fr' ) . ';--g:72px;--ai:center;--gtc-m:1fr;--g-m:48px;">' . ( $flip ? $text . $visual : $visual . $text ) . '</div></section>';
	},
];
