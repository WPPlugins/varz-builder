<?php
/**
 * Menu item icons (VARZ > Settings > "Menu item icons"): an icon for each menu item, chosen in
 * Appearance > Menus, shown before the title in every menu - optionally the icon only (the title stays for
 * screen readers). Themes can use the icon in their own menus through the varz_menu_item_icon filter
 * (the VARZ theme's bottom bar does) or varz_builder_menu_item_icon( $item ).
 *
 * @package varz-builder
 */

defined( 'ABSPATH' ) || exit;

/**
 * Is the feature switched on?
 */
function varz_builder_menu_icons_enabled(): bool {
	return (bool) get_option( 'varz_builder_menu_icons', false );
}

/**
 * The icon name of a menu item ('' for none).
 *
 * @param WP_Post|object|int $item menu item or its ID.
 */
function varz_builder_menu_item_icon( $item ): string {
	if ( ! function_exists( 'varz_builder_icon_shapes' ) ) {
		return ''; // the feature is off (the icon set is not loaded)
	}
	$id   = is_object( $item ) ? (int) $item->ID : (int) $item;
	$name = (string) get_post_meta( $id, '_varz_menu_icon', true );
	return isset( varz_builder_icon_shapes()[ $name ] ) ? $name : '';
}

/**
 * Icon positions next to the menu item title.
 *
 * @return array<string, string>
 */
function varz_builder_menu_icon_positions(): array {
	return [
		'before' => __( 'Before the title', 'varz-builder' ),
		'after'  => __( 'After the title', 'varz-builder' ),
		'above'  => __( 'Above the title', 'varz-builder' ),
	];
}

/**
 * Icon colors: '' = the text color.
 *
 * @return array<string, string>
 */
function varz_builder_menu_icon_colors(): array {
	return [
		''        => __( 'Text color', 'varz-builder' ),
		'accent'  => __( 'Accent color', 'varz-builder' ),
		'accent2' => __( 'Second accent color', 'varz-builder' ),
		'muted'   => __( 'Muted text color', 'varz-builder' ),
	];
}

/**
 * Icon backgrounds: none, a soft tint, a solid badge, an outline.
 *
 * @return array<string, string>
 */
function varz_builder_menu_icon_badges(): array {
	return [
		''        => __( 'None', 'varz-builder' ),
		'soft'    => __( 'Soft background', 'varz-builder' ),
		'solid'   => __( 'Solid background', 'varz-builder' ),
		'outline' => __( 'Outline', 'varz-builder' ),
	];
}

/**
 * Hover colors (the menu item is hovered): '' = no change.
 *
 * @return array<string, string>
 */
function varz_builder_menu_icon_hovers(): array {
	return [
		''        => __( 'No change', 'varz-builder' ),
		'accent'  => __( 'Accent color', 'varz-builder' ),
		'accent2' => __( 'Second accent color', 'varz-builder' ),
		'dark'    => __( 'Headings color', 'varz-builder' ),
	];
}

/**
 * Badge shapes.
 *
 * @return array<string, string>
 */
function varz_builder_menu_icon_shapes(): array {
	return [
		'circle'  => __( 'Circle', 'varz-builder' ),
		'rounded' => __( 'Rounded square', 'varz-builder' ),
		'square'  => __( 'Square', 'varz-builder' ),
	];
}

/**
 * VARZ > Settings > "Icon look in menus" - known values only.
 *
 * @param mixed $value submitted value.
 * @return array{size: float, gap: float, position: string, color: string, badge: string, shape: string, pad: float, border: float, hover: string}
 */
function varz_builder_sanitize_menu_icon_style( $value ): array {
	$value = is_array( $value ) ? $value : [];
	$size  = isset( $value['size'] ) && is_numeric( $value['size'] ) ? (float) $value['size'] : 1.15;
	$gap   = isset( $value['gap'] ) && is_numeric( $value['gap'] ) ? (float) $value['gap'] : .45;
	$pos   = (string) ( $value['position'] ?? '' );
	$color = (string) ( $value['color'] ?? '' );
	$badge = (string) ( $value['badge'] ?? '' );
	$shape = (string) ( $value['shape'] ?? '' );
	$pad   = isset( $value['pad'] ) && is_numeric( $value['pad'] ) ? (float) $value['pad'] : .35;
	$bw    = isset( $value['border'] ) && is_numeric( $value['border'] ) ? (float) $value['border'] : 1.5;
	$hover = (string) ( $value['hover'] ?? '' );
	return [
		'size'     => round( max( .5, min( 4, $size ) ), 2 ),
		'gap'      => round( max( 0, min( 2, $gap ) ), 2 ),
		'position' => isset( varz_builder_menu_icon_positions()[ $pos ] ) ? $pos : 'before',
		'color'    => isset( varz_builder_menu_icon_colors()[ $color ] ) ? $color : '',
		'badge'    => isset( varz_builder_menu_icon_badges()[ $badge ] ) ? $badge : '',
		'shape'    => isset( varz_builder_menu_icon_shapes()[ $shape ] ) ? $shape : 'circle',
		'pad'      => round( max( 0, min( 1.5, $pad ) ), 2 ),
		'border'   => round( max( .5, min( 6, $bw ) ), 1 ),
		'hover'    => isset( varz_builder_menu_icon_hovers()[ $hover ] ) ? $hover : '',
	];
}

/**
 * The saved icon look (defaults: 1.15em, .45em, before the title, the text color, no background).
 *
 * @return array{size: float, gap: float, position: string, color: string, badge: string, shape: string, pad: float, border: float, hover: string}
 */
function varz_builder_menu_icon_style(): array {
	return varz_builder_sanitize_menu_icon_style( get_option( 'varz_builder_menu_icon_style', [] ) );
}

if ( ! varz_builder_menu_icons_enabled() ) {
	return;
}

// the icon set (icons.php) is loaded only while the feature is on; Appearance > Menus: menu-icons-admin.php
require_once VARZ_BUILDER_DIR . 'includes/icons.php';
if ( is_admin() ) {
	require VARZ_BUILDER_DIR . 'includes/menu-icons-admin.php';
}

/* ---------- front end ---------- */

/**
 * The icon with the chosen look - VARZ variables (the framework loads on every page while menu icons are on),
 * in the site's form (prefixed sites: --vz-). Hover: while the menu item's label (or an icon-only link) is
 * hovered - the parent hover state (--p-hov-*).
 *
 * @param string $icon icon name.
 * @param array  $look varz_builder_menu_icon_style().
 * @return string markup.
 */
function varz_builder_menu_icon_markup( string $icon, array $look ): string {
	$color = $look['color'] ? 'var(--vz-c-' . $look['color'] . ')' : '';
	$hover = $look['hover'] ? 'var(--vz-c-' . $look['hover'] . ')' : '';
	// centered by the label while the label's text keeps the line's baseline (an icon has none of its own)
	$css   = $look['badge'] ? '' : '--as:center;' . ( $color ? '--c:' . $color . ';' : '' ) . ( $hover ? '--p-hov-c:' . $hover . ';--tr:color .2s;' : '' );
	$svg   = str_replace( 'width="1.15em" height="1.15em"', 'width="' . $look['size'] . 'em" height="' . $look['size'] . 'em"', varz_builder_icon_svg( $icon, 0, varz_builder_site_style( $css ) ) );
	if ( ! $look['badge'] ) {
		return $svg;
	}
	$radius = [ 'circle' => '50%', 'rounded' => '.3em', 'square' => '0' ][ $look['shape'] ];
	$css    = '--d:inline-flex;--ai:center;--as:center;--jc:center;--fls:0;--lh:1;--p:' . $look['pad'] . 'em;--br:' . $radius . ';--tr:color .2s, background-color .2s, border-color .2s;';
	if ( 'soft' === $look['badge'] ) {
		$css .= ( $color ? '--c:' . $color . ';' : '' ) . '--bgc:color-mix(in srgb, currentColor 14%, transparent);' . ( $hover ? '--p-hov-c:' . $hover . ';' : '' );
	} elseif ( 'solid' === $look['badge'] ) {
		// the icon in the page color on the chosen color (the accent for "text color"); hover: the hover color behind it
		$css .= '--bgc:' . ( $color ? $color : 'var(--vz-c-accent)' ) . ';--c:var(--vz-c-bg);' . ( $hover ? '--p-hov-bgc:' . $hover . ';' : '' );
	} else {
		$css .= ( $color ? '--c:' . $color . ';' : '' ) . '--bw:' . $look['border'] . 'px;--bs:solid;--bc:currentColor;' . ( $hover ? '--p-hov-c:' . $hover . ';' : '' );
	}
	return '<span class="varz-menu-icon" aria-hidden="true" style="' . esc_attr( varz_builder_site_style( $css ) ) . '">' . $svg . '</span>';
}

// every menu printed with wp_nav_menu(): the icon before the title
add_filter(
	'nav_menu_item_title',
	function ( $title, $item ) {
		$icon = varz_builder_menu_item_icon( $item );
		if ( ! $icon ) {
			return $title;
		}
		$look = varz_builder_menu_icon_style();
		$svg  = varz_builder_menu_icon_markup( $icon, $look );
		if ( get_post_meta( $item->ID, '_varz_menu_icon_only', true ) ) {
			return $svg . '<span class="screen-reader-text">' . $title . '</span>';
		}
		$above = 'above' === $look['position'];
		$label = '<span>' . $title . '</span>';
		$style = varz_builder_site_style( '--d:inline-flex;--g:' . $look['gap'] . 'em;' . ( $above ? '--fld:column;--ai:center;--ta:center;' : '--ai:baseline;' ) );
		return '<span class="varz-menu-label" style="' . esc_attr( $style ) . '">' . ( 'after' === $look['position'] ? $label . $svg : $svg . $label ) . '</span>';
	},
	10,
	2
);

// themes that render menu items themselves (the VARZ theme's bottom bar) ask for the icon here
add_filter(
	'varz_menu_item_icon',
	function ( $markup, $item, $style = '' ) {
		$icon = varz_builder_menu_item_icon( $item );
		if ( ! $icon ) {
			return $markup;
		}
		$svg = str_replace( 'width="1.15em" height="1.15em"', 'width="1em" height="1em"', varz_builder_icon_svg( $icon ) );
		return '<span class="varz-icon varz-icon-' . esc_attr( $icon ) . '" aria-hidden="true" style="' . esc_attr( '--d:inline-flex;--ai:center;--jc:center;--fls:0;--lh:1;' . $style ) . '">' . $svg . '</span>';
	},
	10,
	3
);
