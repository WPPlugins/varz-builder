<?php
/**
 * Library section: FAQ - heading beside an accordion (one answer open at a time; varz.js).
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'FAQ - accordion', 'varz-builder' ),
	'category' => 'faq',
	'keywords' => [ 'faq', 'questions', 'answers', 'accordion', 'help' ],
	'content'  => [
		'eyebrow' => __( 'FAQ', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'Questions [[people ask]]', 'varz-builder' ),
		'text'    => __( 'Cannot find your answer? Write to us - we are happy to help.', 'varz-builder' ),
		'items'   => [
			[ __( 'How long does a project take?', 'varz-builder' ), __( 'Most projects take two to six weeks, depending on their size.', 'varz-builder' ) ],
			[ __( 'What does it cost?', 'varz-builder' ), __( 'You get a fixed price before we start, so there are no surprises.', 'varz-builder' ) ],
			[ __( 'Do you offer support afterwards?', 'varz-builder' ), __( 'Yes - every project includes support, and you can extend it.', 'varz-builder' ) ],
			[ __( 'Can we meet in person?', 'varz-builder' ), __( 'Of course. We meet in our office or online, whatever suits you.', 'varz-builder' ) ],
		],
	],
	'render'   => function ( array $c ): string {
		$trigger = 'data-varz data-vz-activate="parent" data-vz-deactivate="parentSiblings" data-vz-self-deactivation="true"';
		$items   = '';
		foreach ( $c['items'] as $i => $it ) {
			$open   = 0 === $i;
			$items .= '<div' . ( $open ? ' class="vz"' : '' ) . ' style="--bw:1px;--bs:solid;--bc:var(--vz-c-border);--br:14px;--bgc:var(--vz-c-light);--of:hidden;">'
				. '<button type="button" aria-expanded="' . ( $open ? 'true' : 'false' ) . '" ' . $trigger . ' style="--d:flex;--jc:space-between;--ai:center;--g:16px;--w:100%;--p:18px 22px;--bgc:transparent;--bw:0;--c:var(--vz-c-dark);--fs:1.05rem;--fw:600;--ta:left;--cur:pointer;">'
				. '<span>' . esc_html( $it[0] ) . '</span><span aria-hidden="true" style="--d:inline-flex;--fls:0;--ai:center;--jc:center;--w:30px;--h:30px;--br:50%;--bgc:' . varz_builder_lib_a( 12 ) . ';--c:var(--vz-c-accent);--fs:20px;--lh:1;--tr:transform .2s;--a-vz-tf:rotate(45deg);">+</span></button>'
				. '<div style="--d:none;--p-vz-d:block;--p:0 22px 20px;"><p style="--m:0;--c:var(--vz-c-muted);">' . esc_html( $it[1] ) . '</p></div></div>';
		}
		return varz_builder_lib_light( false, '110px', '64px' )
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:grid;--gtc:1fr 1.4fr;--g:64px;--ai:start;--gtc-m:1fr;--g-m:40px;">'
			. varz_builder_lib_head( $c )
			. varz_builder_lib_in( 'div', '--d:flex;--fld:column;--g:12px;', $items, .15 )
			. '</div></section>';
	},
];
