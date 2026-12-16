<?php
/**
 * Library sections: shared pieces (library/sections/*.php build their markup with them).
 *
 * Plain VARZ markup (inline --variables), colors from the palette only - var(--vz-c-*) - so a section follows any
 * theme's colors and the dark scheme: light sections use light / bg / dark / font / muted / border (they swap in
 * dark mode), dark sections the fixed black / white pair. Icons are the builder's Icon element ([data-vz-icon]),
 * changeable in the Element panel. Entrances: data-vz-event="inview" (varz.js adds .vz when in view).
 */

defined( 'ABSPATH' ) || exit;

const VARZ_BUILDER_LIB_EASE = 'cubic-bezier(.2,.7,.2,1)';
const VARZ_BUILDER_LIB_WRAP = '--maw:var(--vz-container-maw, 1200px);--m:0 auto;';
// the sections' side padding - a plain length: the --vz-container-p token is a whole shorthand ("0 20px"), so it
// cannot be one side of another padding (150px <token> 110px became 150px 0 20px 110px).
const VARZ_BUILDER_LIB_EDGE = '20px';

/** White (on dark sections) at a strength, e.g. 70 -> 70% white over transparent. */
function varz_builder_lib_w( int $pct ): string {
	return 'color-mix(in srgb, var(--vz-c-white) ' . $pct . '%, transparent)';
}

/** The accent color at a strength. */
function varz_builder_lib_a( int $pct ): string {
	return 'color-mix(in srgb, var(--vz-c-accent) ' . $pct . '%, transparent)';
}

/** Text: escaped, [[words]] in the accent color. */
function varz_builder_lib_t( string $text ): string {
	return preg_replace( '/\[\[(.+?)\]\]/', '<span style="--c:var(--vz-c-accent);">$1</span>', esc_html( $text ) );
}

/** Entrance: [ attributes, declarations ] - hidden until in view, then fades / slides in. */
function varz_builder_lib_rv( float $delay = 0, string $from = 'translateY(28px)' ): array {
	return [
		' data-vz-event="inview" data-vz-once',
		'--o:0;--vz-o:1;--tf:' . $from . ';--vz-tf:none;--tr:opacity .8s ' . VARZ_BUILDER_LIB_EASE . ' ' . $delay . 's, transform .8s ' . VARZ_BUILDER_LIB_EASE . ' ' . $delay . 's;',
	];
}

/** An element with an entrance. */
function varz_builder_lib_in( string $tag, string $style, string $inner, float $delay = 0, string $from = 'translateY(28px)' ): string {
	list( $attr, $css ) = varz_builder_lib_rv( $delay, $from );
	return '<' . $tag . $attr . ' style="' . $css . $style . '">' . $inner . '</' . $tag . '>';
}

/** The builder's Icon element: size = font size, color = text color. */
function varz_builder_lib_icon( string $name, int $size = 24, string $style = '' ): string {
	require_once VARZ_BUILDER_DIR . 'includes/icons.php';
	return '<span data-vz-icon="' . esc_attr( $name ) . '" aria-hidden="true" style="--d:inline-flex;--ai:center;--jc:center;--fs:' . $size . 'px;--lh:1;' . $style . '">'
		. str_replace( 'width="1.15em" height="1.15em"', 'width="1em" height="1em"', varz_builder_icon_svg( $name ) ) . '</span>';
}

/** Decorative rings (dark sections, panels). */
function varz_builder_lib_rings( int $size, string $style = '', float $o = .08 ): string {
	$c = '';
	foreach ( [ 48, 36, 24 ] as $r ) {
		$c .= '<circle cx="50" cy="50" r="' . $r . '" fill="none" stroke="currentColor" stroke-opacity="' . $o . '" stroke-width=".6"/>';
	}
	$c .= '<circle cx="84" cy="27" r="2.6" style="fill:var(--vz-c-accent)"/>';
	return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' . $size . '" height="' . $size . '" aria-hidden="true" focusable="false" style="pointer-events:none;color:var(--vz-c-white);' . $style . '">' . $c . '</svg>';
}

/** A placeholder logo: a simple shape and a name, in the text color. */
function varz_builder_lib_logo( string $name, string $shape = 'circle' ): string {
	$s = [
		'circle' => '<circle cx="22" cy="22" r="16" fill="none" stroke="currentColor" stroke-width="5"/>',
		'square' => '<rect x="7" y="7" width="30" height="30" rx="8" fill="currentColor"/>',
		'peak'   => '<path d="M4 38 18 10l8 14 5-8 9 22z" fill="currentColor"/>',
		'wave'   => '<path d="M4 26c6-10 12-10 18 0s12 10 18 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M4 16c6-10 12-10 18 0s12 10 18 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".5"/>',
		'spark'  => '<path d="M22 4v36M4 22h36M9 9l26 26M35 9 9 35" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
	];
	$w = 60 + (int) round( mb_strlen( $name ) * 18 );
	return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' . $w . ' 44" role="img" aria-label="' . esc_attr( $name ) . '" style="display:block;width:100%;max-width:' . round( $w * 1.2 ) . 'px;height:auto;">' . ( $s[ $shape ] ?? $s['circle'] )
		. '<text x="54" y="31" fill="currentColor" font-family="inherit" font-size="30" font-weight="700">' . esc_html( $name ) . '</text></svg>';
}

/**
 * A button: [ text, url, look ] - primary, outline (on light), ghost and light (on dark). Full width on phones.
 */
function varz_builder_lib_btn( array $b ): string {
	$look  = $b[2] ?? 'primary';
	$base  = '--d:inline-flex;--ai:center;--jc:center;--g:10px;--p:14px 26px;--fw:600;--lh:1.25;--td:none;--br:var(--vz-btn-br, 10px);--bw:2px;--bs:solid;--tr:all .25s ease;--cur:pointer;--w-s:100%;';
	$looks = [
		'primary' => '--bc:var(--vz-c-accent);--bgc:var(--vz-c-accent);--c:var(--vz-c-white);--hov-bgc:var(--vz-c-accent2);--hov-bc:var(--vz-c-accent2);--hov-c:var(--vz-c-white);--hov-tf:translateY(-2px);',
		'outline' => '--bc:var(--vz-c-dark);--bgc:transparent;--c:var(--vz-c-dark);--hov-bgc:var(--vz-c-dark);--hov-c:var(--vz-c-light);',
		'ghost'   => '--bc:' . varz_builder_lib_w( 26 ) . ';--bgc:transparent;--c:var(--vz-c-white);--hov-bc:var(--vz-c-white);--hov-bgc:' . varz_builder_lib_w( 8 ) . ';--hov-c:var(--vz-c-white);',
		'light'   => '--bc:var(--vz-c-white);--bgc:var(--vz-c-white);--c:var(--vz-c-black);--hov-bgc:transparent;--hov-c:var(--vz-c-white);',
	];
	$arrow = 'primary' === $look ? varz_builder_lib_icon( 'arrow-right', 18, '--tr:transform .25s ease;--p-hov-tf:translateX(4px);' ) : '';
	return '<a href="' . esc_url( $b[1] ?? '#' ) . '" style="' . $base . ( $looks[ $look ] ?? $looks['primary'] ) . '">' . esc_html( $b[0] ) . $arrow . '</a>';
}

function varz_builder_lib_btns( array $list, string $style = '' ): string {
	return '<div style="--d:flex;--flw:wrap;--g:12px;' . $style . '">' . implode( '', array_map( 'varz_builder_lib_btn', $list ) ) . '</div>';
}

/** Eyebrow: a small pill with an accent dot. */
function varz_builder_lib_eyebrow( string $text, bool $dark = false, bool $center = false ): string {
	$bg = $dark ? varz_builder_lib_w( 8 ) : varz_builder_lib_a( 10 );
	$c  = $dark ? 'var(--vz-c-white)' : 'var(--vz-c-dark)';
	return '<p style="--m:0;--d:inline-flex;--as:' . ( $center ? 'center' : 'flex-start' ) . ';--ai:center;--g:8px;--p:6px 14px 6px 10px;--br:999px;--bgc:' . $bg . ';--fs:12px;--fw:700;--ls:.12em;--tt:uppercase;--lh:1.3;--c:' . $c . ';"><span aria-hidden="true" style="--d:block;--w:7px;--h:7px;--br:50%;--bgc:var(--vz-c-accent);"></span>' . esc_html( $text ) . '</p>';
}

function varz_builder_lib_h2( string $text, bool $dark = false, bool $center = false ): string {
	return '<h2 style="--m:0;--fs:clamp(2rem, 4vw, 3rem);--lh:1.1;--ls:-.03em;--fw:700;--c:' . ( $dark ? 'var(--vz-c-white)' : 'var(--vz-c-dark)' ) . ';' . ( $center ? '--maw:760px;--m:0 auto;' : '' ) . '">' . varz_builder_lib_t( $text ) . '</h2>';
}

/** A section title block: eyebrow, title, optional text. */
function varz_builder_lib_head( array $c, bool $dark = false, bool $center = false, float $delay = 0 ): string {
	$text = empty( $c['text'] ) ? '' : '<p style="--m:0;--fs:1.125rem;--c:' . ( $dark ? varz_builder_lib_w( 72 ) : 'var(--vz-c-muted)' ) . ';' . ( $center ? '--maw:640px;--m:0 auto;' : '' ) . '">' . esc_html( $c['text'] ) . '</p>';
	return varz_builder_lib_in( 'div', '--d:flex;--fld:column;--g:18px;--ta:' . ( $center ? 'center' : 'start' ) . ';', varz_builder_lib_eyebrow( $c['eyebrow'], $dark, $center ) . varz_builder_lib_h2( $c['title'], $dark, $center ) . $text, $delay );
}

/** Opening tag of a dark section: accent glows, a fine dot pattern. */
function varz_builder_lib_dark( string $pad = '120px', string $extra = '', bool $dots = true ): string {
	$bgi = 'radial-gradient(720px 440px at 86% 0%, ' . varz_builder_lib_a( 36 ) . ', transparent 70%), radial-gradient(560px 380px at 0% 100%, ' . varz_builder_lib_a( 18 ) . ', transparent 70%)';
	return '<section style="--pos:relative;--of:hidden;--p:' . $pad . ' ' . VARZ_BUILDER_LIB_EDGE . ' 110px;--p-m:96px ' . VARZ_BUILDER_LIB_EDGE . ' 72px;--bgc:var(--vz-c-black);--c:' . varz_builder_lib_w( 72 ) . ';'
		. '--bgi:' . $bgi . ( $dots ? ', radial-gradient(' . varz_builder_lib_w( 7 ) . ' 1px, transparent 1.6px);--bgs:auto, auto, 26px 26px;' : ';' ) . $extra . '">';
}

/** Opening tag of a light section: the light color, or the bg color ($bg). */
function varz_builder_lib_light( bool $bg = false, string $pad = '120px', string $pad_m = '72px' ): string {
	return '<section style="--p:' . $pad . ' ' . VARZ_BUILDER_LIB_EDGE . ';--p-m:' . $pad_m . ' ' . VARZ_BUILDER_LIB_EDGE . ';--bgc:var(--vz-c-' . ( $bg ? 'bg' : 'light' ) . ');">';
}

/** An icon in a rounded box: solid (accent), soft (tinted), dark. */
function varz_builder_lib_ibox( string $icon, string $look = 'solid', int $size = 22, int $pad = 12 ): string {
	$looks = [
		'solid' => '--bgc:var(--vz-c-accent);--c:var(--vz-c-white);',
		'soft'  => '--bgc:' . varz_builder_lib_a( 12 ) . ';--c:var(--vz-c-accent);',
		'dark'  => '--bgc:var(--vz-c-dark);--c:var(--vz-c-light);',
	];
	return '<span style="--d:inline-flex;--fls:0;--as:flex-start;--p:' . $pad . 'px;--br:' . ( $pad + 2 ) . 'px;' . $looks[ $look ] . '">' . varz_builder_lib_icon( $icon, $size ) . '</span>';
}

/** A row: icon box, title, text. */
function varz_builder_lib_row( array $r, bool $dark = false, string $look = 'solid' ): string {
	return '<div style="--d:flex;--g:16px;--ai:flex-start;--ta:start;">' . varz_builder_lib_ibox( $r[0], $look )
		. '<div><h3 style="--m:0 0 4px;--fs:1.125rem;--fw:600;--c:' . ( $dark ? 'var(--vz-c-white)' : 'var(--vz-c-dark)' ) . ';">' . esc_html( $r[1] ) . '</h3>'
		. '<p style="--m:0;--c:' . ( $dark ? varz_builder_lib_w( 70 ) : 'var(--vz-c-muted)' ) . ';">' . esc_html( $r[2] ) . '</p></div></div>';
}

/** A check list item: accent check + text. */
function varz_builder_lib_check( string $text, string $style = '' ): string {
	return '<li style="--d:flex;--ai:center;--g:10px;' . $style . '">' . varz_builder_lib_icon( 'check', 16, '--c:var(--vz-c-accent);--fls:0;' ) . esc_html( $text ) . '</li>';
}

/** A dark panel with progress bars that fill when in view: icon, label, title, bars [[label, %]], note. */
function varz_builder_lib_panel( array $p ): string {
	$bars = '';
	foreach ( $p['bars'] as $i => $b ) {
		$bars .= '<div style="--d:flex;--fld:column;--g:8px;"><div style="--d:flex;--jc:space-between;--fs:14px;"><span style="--c:var(--vz-c-white);">' . esc_html( $b[0] ) . '</span><span>' . (int) $b[1] . '%</span></div>'
			. '<div style="--h:8px;--br:99px;--bgc:' . varz_builder_lib_w( 10 ) . ';--of:hidden;"><div data-vz-event="inview" data-vz-once style="--h:100%;--br:99px;--w:0;--vz-w:' . (int) $b[1] . '%;--bgi:linear-gradient(90deg, var(--vz-c-accent2), var(--vz-c-accent));--tr:width 1.4s ' . VARZ_BUILDER_LIB_EASE . ' ' . ( .3 + .15 * $i ) . 's;"></div></div></div>';
	}
	return '<div style="--pos:relative;--of:hidden;--d:flex;--fld:column;--g:24px;--ta:start;--p:40px;--p-s:26px;--br:22px;--bgc:var(--vz-c-black);--c:' . varz_builder_lib_w( 60 ) . ';--mih:400px;--mih-s:0;--jc:center;--bgi:radial-gradient(420px 320px at 100% 0%, ' . varz_builder_lib_a( 42 ) . ', transparent 70%), radial-gradient(' . varz_builder_lib_w( 6 ) . ' 1px, transparent 1.6px);--bgs:auto, 22px 22px;">'
		. '<div style="--d:flex;--ai:center;--g:14px;">' . varz_builder_lib_ibox( $p['icon'] ) . '<div><p style="--m:0;--fs:12px;--ls:.12em;--tt:uppercase;">' . esc_html( $p['label'] ) . '</p><p style="--m:0;--fs:1.25rem;--fw:600;--c:var(--vz-c-white);">' . esc_html( $p['title'] ) . '</p></div></div>'
		. $bars
		. '<p style="--m:0;--d:flex;--ai:center;--g:10px;--fs:14px;--pbs:20px;--bw:1px 0 0;--bs:solid;--bc:' . varz_builder_lib_w( 10 ) . ';">' . varz_builder_lib_icon( 'check', 16, '--c:var(--vz-c-accent);' ) . esc_html( $p['note'] ) . '</p>'
		. varz_builder_lib_rings( 200, 'position:absolute;right:-60px;bottom:-60px;' )
		. '</div>';
}

/** A round avatar with initials (no photos to ship or replace). */
function varz_builder_lib_avatar( string $name, int $size = 48 ): string {
	$initials = '';
	foreach ( array_slice( preg_split( '/\s+/u', trim( $name ) ), 0, 2 ) as $word ) {
		$initials .= mb_substr( $word, 0, 1 );
	}
	return '<span aria-hidden="true" style="--d:inline-flex;--fls:0;--ai:center;--jc:center;--w:' . $size . 'px;--h:' . $size . 'px;--br:50%;--bgc:' . varz_builder_lib_a( 14 ) . ';--c:var(--vz-c-accent);--fw:700;--fs:' . round( $size * .36 ) . 'px;">' . esc_html( mb_strtoupper( $initials ) ) . '</span>';
}
