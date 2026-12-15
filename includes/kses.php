<?php
/**
 * VARZ markup for users without the unfiltered_html capability (editors, authors on multisite, sites with
 * DISALLOW_UNFILTERED_HTML): core's style filter keeps custom properties (--p:20px, var(), calc(), repeat())
 * but drops declarations with color functions - rgba(), hsl(), color-mix() - and gradients.
 *
 * Re-allowed here: custom property declarations (--name:value) whose value only uses known CSS value
 * functions. Everything core rejects for other reasons stays rejected: url(), expression(), escapes,
 * quotes, javascript: - custom properties cannot run code, they only hold values.
 */

defined( 'ABSPATH' ) || exit;

function varz_builder_css_functions(): array {
	return (array) apply_filters( 'varz_builder_css_functions', [
		// colors
		'rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color', 'color-mix', 'light-dark',
		// math, references, grid
		'var', 'calc', 'min', 'max', 'clamp', 'minmax', 'repeat', 'fit-content',
		// gradients
		'linear-gradient', 'radial-gradient', 'conic-gradient', 'repeating-linear-gradient', 'repeating-radial-gradient',
		// transforms, timing, filters
		'translate', 'translatex', 'translatey', 'translate3d', 'rotate', 'rotatex', 'rotatey', 'rotatez', 'scale', 'scalex', 'scaley',
		'skew', 'skewx', 'skewy', 'matrix', 'perspective', 'cubic-bezier', 'steps',
		'blur', 'brightness', 'contrast', 'grayscale', 'saturate', 'sepia', 'opacity', 'drop-shadow', 'invert', 'hue-rotate',
	] );
}

/**
 * Is "--name:value" a custom property with a safe value?
 */
function varz_builder_is_safe_custom_property( string $declaration ): bool {
	if ( ! preg_match( '/^\s*--[a-zA-Z0-9_-]+\s*:\s*(.+?)\s*$/s', $declaration, $m ) ) {
		return false;
	}
	$value = $m[1];
	// characters of plain values, units, colors, math and lists only - no quotes, escapes, braces, url()
	if ( preg_match( '/[^a-zA-Z0-9\s.,%#()\/+*-]/', $value ) || preg_match( '/url\s*\(|expression|javascript/i', $value ) ) {
		return false;
	}
	// every function used must be a known value function
	preg_match_all( '/([a-zA-Z-]+)\s*\(/', $value, $fn );
	foreach ( $fn[1] as $name ) {
		if ( ! in_array( strtolower( $name ), varz_builder_css_functions(), true ) ) {
			return false;
		}
	}
	return substr_count( $value, '(' ) === substr_count( $value, ')' );
}

add_filter( 'safecss_filter_attr_allow_css', function ( $allow, $declaration ) {
	return $allow || varz_builder_is_safe_custom_property( (string) $declaration );
}, 10, 2 );

/**
 * VARZ tabs: the tab buttons keep aria-selected (core allows aria-controls / aria-expanded, not this one);
 * progress bars keep their aria-value* attributes;
 * VARZ slider and the Icon element: icon SVGs.
 */
add_filter( 'wp_kses_allowed_html', function ( $tags, $context ) {
	if ( 'post' === $context && isset( $tags['button'] ) ) {
		$tags['button']['aria-selected'] = true;
	}
	// progress bars (role="progressbar"): their value
	if ( 'post' === $context && isset( $tags['div'] ) ) {
		$tags['div'] += array_fill_keys( [ 'aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext' ], true );
	}
	// slider / lightbox / Icon element icons: inline SVG with shapes and presentation attributes only
	// (no scripts, links, events, references or text)
	if ( 'post' === $context ) {
		$paint = array_fill_keys( [ 'fill', 'fill-rule', 'fill-opacity', 'clip-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-opacity', 'opacity', 'transform' ], true );
		$tags['svg']      = $paint + [ 'aria-hidden' => true, 'width' => true, 'height' => true, 'viewbox' => true, 'style' => true, 'focusable' => true, 'xmlns' => true ];
		$tags['g']        = $paint;
		$tags['path']     = $paint + [ 'd' => true ];
		$tags['circle']   = $paint + [ 'cx' => true, 'cy' => true, 'r' => true ];
		$tags['ellipse']  = $paint + [ 'cx' => true, 'cy' => true, 'rx' => true, 'ry' => true ];
		$tags['rect']     = $paint + [ 'x' => true, 'y' => true, 'width' => true, 'height' => true, 'rx' => true, 'ry' => true ];
		$tags['line']     = $paint + [ 'x1' => true, 'y1' => true, 'x2' => true, 'y2' => true ];
		$tags['polyline'] = $paint + [ 'points' => true ];
		$tags['polygon']  = $paint + [ 'points' => true ];
	}
	return $tags;
}, 10, 2 );
