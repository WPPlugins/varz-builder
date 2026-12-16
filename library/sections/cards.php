<?php
/**
 * Library section: three service cards (the middle one dark) under a two-column heading.
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Services - three cards', 'varz-builder' ),
	'category' => 'features',
	'keywords' => [ 'services', 'cards', 'features', 'offer', 'columns' ],
	'content'  => [
		'eyebrow' => __( 'What we do', 'varz-builder' ),
		/* translators: [[ ]] marks words shown in the accent color - keep the brackets */
		'title'   => __( 'Services built around [[your goals]]', 'varz-builder' ),
		'text'    => __( 'A short paragraph about how you work and what clients can expect from each service.', 'varz-builder' ),
		'cards'   => [
			[ 'lightbulb', __( 'Consulting', 'varz-builder' ), __( 'A sentence that explains this service and the result it brings.', 'varz-builder' ), [ __( 'First detail', 'varz-builder' ), __( 'Second detail', 'varz-builder' ), __( 'Third detail', 'varz-builder' ) ], __( 'Learn more', 'varz-builder' ), '#' ],
			[ 'rocket', __( 'Implementation', 'varz-builder' ), __( 'A sentence that explains this service and the result it brings.', 'varz-builder' ), [ __( 'First detail', 'varz-builder' ), __( 'Second detail', 'varz-builder' ), __( 'Third detail', 'varz-builder' ) ], __( 'Learn more', 'varz-builder' ), '#' ],
			[ 'shield-check', __( 'Support', 'varz-builder' ), __( 'A sentence that explains this service and the result it brings.', 'varz-builder' ), [ __( 'First detail', 'varz-builder' ), __( 'Second detail', 'varz-builder' ), __( 'Third detail', 'varz-builder' ) ], __( 'Learn more', 'varz-builder' ), '#' ],
		],
	],
	'render'   => function ( array $c ): string {
		$cards = '';
		foreach ( $c['cards'] as $i => $s ) {
			$dark  = 1 === $i;
			$head  = $dark ? 'var(--vz-c-white)' : 'var(--vz-c-dark)';
			$items = '';
			foreach ( $s[3] as $li ) {
				$items .= varz_builder_lib_check( $li );
			}
			$inner = '<div style="--d:flex;--jc:space-between;--ai:flex-start;">' . varz_builder_lib_ibox( $s[0], $dark ? 'solid' : 'soft', 26, 14 )
				. '<span style="--fs:15px;--fw:700;--ls:.1em;--c:' . ( $dark ? varz_builder_lib_w( 40 ) : 'var(--vz-c-muted)' ) . ';">0' . ( $i + 1 ) . '</span></div>'
				. '<h3 style="--m:12px 0 0;--fs:1.5rem;--fw:700;--ls:-.02em;--c:' . $head . ';">' . esc_html( $s[1] ) . '</h3>'
				. '<p style="--m:0;--c:' . ( $dark ? varz_builder_lib_w( 70 ) : 'var(--vz-c-muted)' ) . ';">' . esc_html( $s[2] ) . '</p>'
				. '<ul style="--m:6px 0 0;--p:18px 0 0;--lst:none;--d:flex;--fld:column;--g:10px;--bw:1px 0 0;--bs:solid;--bc:' . ( $dark ? varz_builder_lib_w( 12 ) : 'var(--vz-c-border)' ) . ';--fs:15px;--c:' . ( $dark ? varz_builder_lib_w( 85 ) : 'var(--vz-c-font)' ) . ';">' . $items . '</ul>'
				. '<a href="' . esc_url( $s[5] ) . '" style="--mbs:auto;--pbs:14px;--d:inline-flex;--ai:center;--g:8px;--fw:600;--td:none;--c:' . $head . ';--hov-c:var(--vz-c-accent);">' . esc_html( $s[4] ) . varz_builder_lib_icon( 'arrow-right', 18, '--tr:transform .25s ease;--p-hov-tf:translateX(4px);' ) . '</a>';
			$card   = '<div style="--pos:relative;--of:hidden;--h:100%;--d:flex;--fld:column;--g:14px;--ta:start;--p:34px;--p-s:26px;--br:22px;--bgc:' . ( $dark ? 'var(--vz-c-black)' : 'var(--vz-c-light)' ) . ';--bw:1px;--bs:solid;--bc:' . ( $dark ? 'var(--vz-c-black)' : 'var(--vz-c-border)' ) . ';--tr:transform .35s ease, box-shadow .35s ease;--hov-tf:translateY(-8px);--hov-bsh:0 30px 60px -30px rgba(0,0,0,.35);">' . $inner . ( $dark ? varz_builder_lib_rings( 180, 'position:absolute;right:-70px;top:-70px;' ) : '' ) . '</div>';
			$cards .= varz_builder_lib_in( 'div', '--miw:0;', $card, .12 * $i );
		}
		return varz_builder_lib_light()
			. '<div style="' . VARZ_BUILDER_LIB_WRAP . '--d:flex;--fld:column;--g:56px;">'
			. '<div style="--d:grid;--gtc:1fr 1fr;--g:24px 64px;--ai:end;--ta:start;--gtc-m:1fr;">'
			. varz_builder_lib_in( 'div', '--d:flex;--fld:column;--g:18px;', varz_builder_lib_eyebrow( $c['eyebrow'] ) . varz_builder_lib_h2( $c['title'] ) )
			. varz_builder_lib_in( 'p', '--m:0;--fs:1.125rem;--c:var(--vz-c-muted);', esc_html( $c['text'] ), .15 )
			. '</div>'
			. '<div style="--d:grid;--gtc:repeat(3,minmax(0,1fr));--g:24px;--gtc-x:1fr;">' . $cards . '</div>'
			. '</div></section>';
	},
];
