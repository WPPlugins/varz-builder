<?php
/**
 * Library section: a story - title, paragraphs and three numbers beside a dark visual.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Story with numbers', 'varz-builder' ),
	'category' => 'about',
	'keywords' => [ 'about', 'story', 'history', 'numbers', 'company' ],
	'content'  => [
		'eyebrow' => __( 'Our story', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'From a small idea to [[a trusted team]]', 'varz-builder' ),
		'paras'   => [ __( 'Tell how it started: who, when and why. One short paragraph is enough.', 'varz-builder' ), __( 'Then say where you are today and what drives you.', 'varz-builder' ) ],
		'numbers' => [ [ '2010', __( 'Founded', 'varz-builder' ) ], [ '40+', __( 'People', 'varz-builder' ) ], [ '500+', __( 'Projects', 'varz-builder' ) ] ],
	],
	'render'   => function ( array $c ): string {
		$nums = '';
		foreach ( $c['numbers'] as $n ) {
			$nums .= '<div style="--d:flex;--fld:column;--g:4px;"><span style="--fs:2.5rem;--fs-s:2rem;--fw:700;--lh:1;--ls:-.03em;--c:var(--vz-c-dark);">' . esc_html( $n[0] ) . '</span><span style="--fs:15px;--c:var(--vz-c-muted);">' . esc_html( $n[1] ) . '</span></div>';
		}
		$paras = '';
		foreach ( $c['paras'] as $i => $p ) {
			$paras .= varz_builder_lib_in( 'p', '--m:0;--fs:1.125rem;--c:var(--vz-c-muted);', esc_html( $p ), .1 * ( $i + 1 ) );
		}
		return varz_builder_lib_light()
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:grid;--gtc:1.1fr 1fr;--g:80px;--ai:center;--gtc-m:1fr;--g-m:56px;">'
			. '<div style="--d:flex;--fld:column;--g:22px;--ta:start;--miw:0;">'
			. varz_builder_lib_in( 'div', '--d:flex;--fld:column;--g:18px;', varz_builder_lib_eyebrow( $c['eyebrow'] ) . varz_builder_lib_h2( $c['title'] ) )
			. $paras
			. varz_builder_lib_in( 'div', '--d:grid;--gtc:repeat(3,minmax(0,1fr));--g:24px;--mbs:10px;--pbs:28px;--bw:1px 0 0;--bs:solid;--bc:var(--vz-c-border);', $nums, .35 )
			. '</div>'
			. varz_builder_lib_in( 'div', '--pos:relative;--d:flex;--jc:center;--ai:center;--ar:1;--br:26px;--bgc:var(--vz-c-black);--of:hidden;--bgi:radial-gradient(400px 300px at 80% 10%, ' . varz_builder_lib_a( 48 ) . ', transparent 70%), radial-gradient(' . varz_builder_lib_w( 7 ) . ' 1px, transparent 1.6px);--bgs:auto, 24px 24px;', varz_builder_lib_rings( 300, 'display:block;width:70%;height:auto;', .22 ), .15, 'translateY(40px) scale(.96)' )
			. '</div></section>';
	},
];
