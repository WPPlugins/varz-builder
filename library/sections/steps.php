<?php
/**
 * Library section: numbered process - four steps on a dashed line under a centered heading.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Process - numbered steps', 'varz-builder' ),
	'category' => 'process',
	'keywords' => [ 'process', 'steps', 'how it works', 'timeline', 'workflow' ],
	'content'  => [
		'eyebrow' => __( 'How it works', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'Four steps to [[your result]]', 'varz-builder' ),
		'text'    => __( 'A clear path from the first conversation to the finished work.', 'varz-builder' ),
		'label'   => __( 'Step', 'varz-builder' ),
		'steps'   => [
			[ 'message-circle', __( 'Talk', 'varz-builder' ), __( 'Tell us what you need - we listen and ask questions.', 'varz-builder' ) ],
			[ 'pencil', __( 'Plan', 'varz-builder' ), __( 'We suggest a plan with costs and a timeline.', 'varz-builder' ) ],
			[ 'wrench', __( 'Build', 'varz-builder' ), __( 'We do the work and show you progress.', 'varz-builder' ) ],
			[ 'rocket', __( 'Launch', 'varz-builder' ), __( 'You get the result and our support after it.', 'varz-builder' ) ],
		],
	],
	'render'   => function ( array $c ): string {
		$out = '';
		foreach ( $c['steps'] as $i => $s ) {
			$out .= varz_builder_lib_in( 'div', '--pos:relative;--d:flex;--fld:column;--g:12px;--ta:start;',
				'<div style="--d:flex;--ai:center;--g:14px;"><span style="--d:inline-flex;--ai:center;--jc:center;--w:60px;--h:60px;--br:18px;--bgc:var(--vz-c-light);--bw:1px;--bs:solid;--bc:var(--vz-c-border);--c:var(--vz-c-accent);--bsh:0 0 0 8px var(--vz-c-bg);">' . varz_builder_lib_icon( $s[0], 26 ) . '</span>'
				. '<span style="--fs:13px;--fw:700;--ls:.12em;--tt:uppercase;--c:var(--vz-c-muted);">' . esc_html( $c['label'] ) . ' 0' . ( $i + 1 ) . '</span></div>'
				. '<h3 style="--m:10px 0 0;--fs:1.375rem;--fw:700;--c:var(--vz-c-dark);">' . esc_html( $s[1] ) . '</h3><p style="--m:0;--c:var(--vz-c-muted);">' . esc_html( $s[2] ) . '</p>', .12 * $i );
		}
		return varz_builder_lib_light( true )
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:flex;--fld:column;--g:60px;">'
			. varz_builder_lib_head( $c, false, true )
			. '<div style="--pos:relative;--d:grid;--gtc:repeat(' . count( $c['steps'] ) . ',minmax(0,1fr));--g:40px;--gtc-x:repeat(2,minmax(0,1fr));--gtc-s:1fr;">'
			. '<span aria-hidden="true" style="--pos:absolute;--t:30px;--l:30px;--r:10%;--h:0;--bw:2px 0 0;--bs:dashed;--bc:' . varz_builder_lib_a( 45 ) . ';--d-x:none;"></span>'
			. $out . '</div></div></section>';
	},
];
