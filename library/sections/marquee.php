<?php
/**
 * Library section: an accent band of scrolling words (the Logo strip's CSS marquee: paused on hover and with the
 * checkbox, a still row to scroll with reduced motion).
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Scrolling words band', 'varz-builder' ),
	'category' => 'banners',
	'keywords' => [ 'marquee', 'band', 'ticker', 'scrolling', 'words' ],
	'content'  => [
		'words' => [ __( 'Strategy', 'varz-builder' ), __( 'Design', 'varz-builder' ), __( 'Development', 'varz-builder' ), __( 'Marketing', 'varz-builder' ), __( 'Support', 'varz-builder' ), __( 'Growth', 'varz-builder' ) ],
	],
	'render'   => function ( array $c ): string {
		$items = '';
		foreach ( $c['words'] as $word ) {
			$items .= '<span style="--d:inline-flex;--ai:center;--g:40px;--g-s:24px;--ws:nowrap;">' . esc_html( $word ) . '<span aria-hidden="true" style="--d:block;--w:12px;--h:12px;--br:50%;--bw:3px;--bs:solid;--bc:' . varz_builder_lib_w( 60 ) . ';"></span></span>';
		}
		$row = '<div style="--d:flex;--ai:center;--g:40px;">' . $items . '</div>';
		return '<section aria-label="' . esc_attr( implode( ', ', array_slice( $c['words'], 0, 3 ) ) ) . '" style="--p:28px 0;--bgc:var(--vz-c-accent);--c:var(--vz-c-white);--fs:clamp(1.3rem, 2.4vw, 1.9rem);--fw:700;--ls:-.01em;">'
			. '<div class="varz-marquee" style="--of:hidden;"><div class="varz-marquee-track">' . $row . str_replace( '<div style="--d:flex;', '<div aria-hidden="true" style="--d:flex;', $row )
			. '</div><label class="varz-marquee-pause"><input type="checkbox"> ' . esc_html__( 'Pause animation', 'varz-builder' ) . '</label></div></section>';
	},
];
