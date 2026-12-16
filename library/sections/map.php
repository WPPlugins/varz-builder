<?php
/**
 * Library section: a wide map (the builder's Map element - click to load, nothing from the map site before).
 */

defined( 'ABSPATH' ) || exit;

return [
	'title'    => __( 'Map - wide', 'varz-builder' ),
	'category' => 'contact',
	'keywords' => [ 'map', 'location', 'address', 'directions', 'openstreetmap' ],
	'content'  => [
		'lat'     => 48.8584,
		'lon'     => 2.2945,
		'zoom'    => 15,
		'address' => __( 'Champ de Mars, 75007 Paris', 'varz-builder' ),
	],
	'render'   => function ( array $c ): string {
		$lat  = (float) $c['lat'];
		$lon  = (float) $c['lon'];
		$zoom = (int) $c['zoom'];
		// the area an 800 x 450 frame shows at this zoom (assets/js/components.js: map.embedUrl)
		$dx    = 562.5 / pow( 2, $zoom );
		$dy    = $dx * .5625 * cos( deg2rad( $lat ) );
		$embed = 'https://www.openstreetmap.org/export/embed.html?bbox=' . implode( '%2C', [ round( $lon - $dx, 6 ), round( $lat - $dy, 6 ), round( $lon + $dx, 6 ), round( $lat + $dy, 6 ) ] ) . '&layer=mapnik&marker=' . $lat . '%2C' . $lon;
		$open  = 'https://www.openstreetmap.org/?mlat=' . $lat . '&mlon=' . $lon . '#map=' . $zoom . '/' . $lat . '/' . $lon;
		return varz_builder_lib_light( true, '96px', '56px' ) . '<div style="' . VARZ_BUILDER_LIB_WRAP . '">'
			. varz_builder_lib_in( 'div', '', '<div data-vz-map="osm" data-vz-lat="' . $lat . '" data-vz-lon="' . $lon . '" data-vz-zoom="' . $zoom . '" data-vz-address="' . esc_attr( $c['address'] ) . '" style="--pos:relative;--d:flex;--ai:center;--jc:center;--ar:21/9;--ar-m:4/3;--ar-s:1/1;--p:16px;--br:22px;--of:hidden;--bgc:var(--vz-c-light);--c:var(--vz-c-font);--bw:1px;--bs:solid;--bc:var(--vz-c-border);--bsh:0 40px 80px -40px rgba(0,0,0,.45)">'
				. '<img src="' . esc_url( VARZ_BUILDER_URL . 'assets/img/library/map.svg' ) . '" alt="" loading="lazy" style="--pos:absolute;--t:0;--l:0;--w:100%;--h:100%;--obf:cover">'
				. '<div style="--pos:relative;--d:flex;--fld:column;--ai:center;--g:8px;--maw:100%;--p:20px 28px;--br:16px;--bgc:var(--vz-c-bg);--c:var(--vz-c-font);--ta:center;--bsh:0 20px 40px -16px rgba(0,0,0,.35)">'
				. '<p style="--m:0;--fw:600">' . esc_html( $c['address'] ) . '</p>'
				. '<button type="button" data-varz-map="' . esc_attr( $embed ) . '" style="--d:inline-flex;--ai:center;--g:6px;--p:8px 18px;--fs:15px;--fw:600;--br:8px;--bw:0;--bgc:var(--vz-c-accent);--c:var(--vz-c-white);--cur:pointer;--foc-ol:3px solid var(--vz-c-accent);--foc-olo:3px">'
				. varz_builder_lib_icon( 'map', 18 ) . '<span>' . esc_html__( 'Show map', 'varz-builder' ) . '</span></button>'
				. '<a href="' . esc_url( $open ) . '" target="_blank" rel="noopener" style="--fs:14px">' . esc_html__( 'Open in OpenStreetMap', 'varz-builder' ) . '</a>'
				. '</div></div>', .1, 'translateY(40px)' )
			. '</div></section>';
	},
];
