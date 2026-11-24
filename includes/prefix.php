<?php
/**
 * Plain (--p) <-> prefixed (--vz-p) VARZ variable names.
 *
 * The names come from the framework itself: every [style*="--name:"] selector of the bundled varz.css (all
 * breakpoints, states, hovers ...), so the converter knows exactly the framework's names and nothing else.
 * Only declaration names in style attributes change - values (var(--vz-c-accent)), design tokens, other
 * custom properties and the rest of the markup stay as they are.
 *
 * The "vz-" state (an active element: --vz-bgc) makes some names exist in both forms, so the direction of a
 * conversion always comes from the content: plain content has names without "vz-" (--d, --p ...), prefixed
 * content has only "vz-" names.
 */

defined( 'ABSPATH' ) || exit;

/**
 * VARZ variable names (plain form, without "--"), as a set: name => true.
 *
 * @return array<string, true>
 */
function varz_builder_varz_names(): array {
	static $names = null;
	if ( null === $names ) {
		// the property names of the bundled varz.css (assets/vendor/css/varz-names.json, made with the build)
		$list  = wp_json_file_decode( VARZ_BUILDER_DIR . 'assets/vendor/css/varz-names.json', [ 'associative' => true ] );
		$names = array_fill_keys( is_array( $list ) ? $list : [], true );
	}
	return $names;
}

/**
 * The form of a style attribute / a piece of content: 'plain', 'prefixed' or '' (no VARZ names / can't tell).
 *
 * @param string $text style attribute value(s) or markup.
 */
function varz_builder_varz_form( string $text ): string {
	$names = varz_builder_varz_names();
	if ( ! preg_match_all( '/(?:^|[;"\'\s])--([a-z0-9-]+)\s*:/', $text, $m ) ) {
		return '';
	}
	$prefixed = false;
	foreach ( $m[1] as $name ) {
		// a VARZ name without "vz-": only plain content has those
		if ( isset( $names[ $name ] ) && 0 !== strpos( $name, 'vz-' ) ) {
			return 'plain';
		}
		if ( 0 === strpos( $name, 'vz-' ) && isset( $names[ substr( $name, 3 ) ] ) ) {
			$prefixed = true;
		}
	}
	return $prefixed ? 'prefixed' : '';
}

/**
 * Converts the VARZ declaration names of one style attribute value.
 *
 * @param string $style       style attribute value.
 * @param bool   $to_prefixed true: --p -> --vz-p, false: --vz-p -> --p.
 * @param int    $count       number of changed declarations (added to).
 * @return string
 */
function varz_builder_convert_style( string $style, bool $to_prefixed, int &$count = 0 ): string {
	$names = varz_builder_varz_names();
	return (string) preg_replace_callback(
		'/(^|;)(\s*)--([a-z0-9-]+)(\s*):/',
		function ( $m ) use ( $names, $to_prefixed, &$count ) {
			$name = $m[3];
			if ( $to_prefixed && isset( $names[ $name ] ) ) {
				$name = 'vz-' . $name;
			} elseif ( ! $to_prefixed && 0 === strpos( $name, 'vz-' ) && isset( $names[ substr( $name, 3 ) ] ) ) {
				$name = substr( $name, 3 );
			} else {
				return $m[0];
			}
			++$count;
			return $m[1] . $m[2] . '--' . $name . $m[4] . ':';
		},
		$style
	);
}

/**
 * Converts every style attribute of some markup (block comments and everything else stay untouched).
 *
 * @param string $html        markup.
 * @param bool   $to_prefixed direction.
 * @param int    $count       number of changed declarations (added to).
 * @param bool   $mixed       markup that may mix both forms (a page with not yet converted content): to plain,
 *                            style attributes that are plain already are left alone (their "vz-" state names
 *                            would be taken for prefixed ones).
 * @return string
 */
function varz_builder_convert_html( string $html, bool $to_prefixed, int &$count = 0, bool $mixed = false ): string {
	if ( false === strpos( $html, '--' ) ) {
		return $html;
	}
	$tags = new WP_HTML_Tag_Processor( $html );
	while ( $tags->next_tag() ) {
		$style = $tags->get_attribute( 'style' );
		if ( ! is_string( $style ) || false === strpos( $style, '--' ) ) {
			continue;
		}
		if ( $mixed && ! $to_prefixed && 'plain' === varz_builder_varz_form( $style ) ) {
			continue;
		}
		$before    = $count;
		$converted = varz_builder_convert_style( $style, $to_prefixed, $count );
		if ( $count !== $before ) {
			$tags->set_attribute( 'style', $converted );
		}
	}
	return $tags->get_updated_html();
}

/**
 * Markup in the form the site uses (VARZ > Settings > Framework): plain markup made by the plugin
 * (patterns, menu icons ...) gets prefixed names on prefixed sites.
 *
 * @param string $html plain markup.
 * @return string
 */
function varz_builder_site_html( string $html ): string {
	return varz_builder_prefixed() ? varz_builder_convert_html( $html, true ) : $html;
}

/**
 * A plain style attribute value in the site's form.
 *
 * @param string $style plain declarations.
 * @return string
 */
function varz_builder_site_style( string $style ): string {
	return varz_builder_prefixed() ? varz_builder_convert_style( $style, true ) : $style;
}

/**
 * For VZB.vars (assets/js/style-attr.js): the site's prefix and - on prefixed sites - the VARZ names.
 *
 * @return array{prefix: string, names: string[]}
 */
function varz_builder_vars_data(): array {
	$prefixed = varz_builder_prefixed();
	return [
		'prefix' => $prefixed ? 'vz-' : '',
		'names'  => $prefixed ? array_keys( varz_builder_varz_names() ) : [],
	];
}
