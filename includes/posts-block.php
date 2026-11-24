<?php
/**
 * VARZ posts block (varz/posts): the latest items of any public post type as a grid, a list or a carousel
 * (varz-slider.js) - rendered on the server with VARZ inline variables only: no WordPress block classes,
 * no generated CSS. Which items (type, number, order, terms), which parts (image, term, title, excerpt, meta,
 * read more) and the styles of the wrapper, cards and titles come from the block's attributes; the editor
 * (assets/js/blocks.js) previews this same markup.
 */

defined( 'ABSPATH' ) || exit;

/**
 * Attributes: name => [ type, default ].
 */
function varz_builder_posts_attributes(): array {
	$out = [];
	foreach ( [
		'postType'       => [ 'string', 'post' ],
		'number'         => [ 'number', 3 ],
		'orderBy'        => [ 'string', 'date' ],
		'order'          => [ 'string', 'desc' ],
		'offset'         => [ 'number', 0 ],
		'taxonomy'       => [ 'string', '' ],
		'terms'          => [ 'array', [] ],
		'excludeCurrent' => [ 'boolean', true ],
		'layout'         => [ 'string', 'grid' ],
		'columns'        => [ 'number', 3 ],
		'columnsTablet'  => [ 'number', 2 ],
		'columnsPhone'   => [ 'number', 1 ],
		'gap'            => [ 'string', '24px' ],
		'showImage'      => [ 'boolean', true ],
		'imageRatio'     => [ 'string', '3/2' ],
		'showTerm'       => [ 'boolean', true ],
		'showTitle'      => [ 'boolean', true ],
		'titleTag'       => [ 'string', 'h3' ],
		'showExcerpt'    => [ 'boolean', true ],
		'excerptWords'   => [ 'number', 20 ],
		'showDate'       => [ 'boolean', true ],
		'showAuthor'     => [ 'boolean', false ],
		'showReading'    => [ 'boolean', true ],
		'readMore'       => [ 'string', '' ],
		'arrows'         => [ 'boolean', true ],
		'dots'           => [ 'boolean', true ],
		'autoplay'       => [ 'number', 0 ],
		'loop'           => [ 'boolean', false ],
		'emptyText'      => [ 'string', '' ],
		'style'          => [ 'string', '' ],
		'cardStyle'      => [ 'string', '' ],
		'titleStyle'     => [ 'string', '' ],
	] as $name => [ $type, $default ] ) {
		$out[ $name ] = [ 'type' => $type, 'default' => $default ];
		if ( 'array' === $type ) {
			$out[ $name ]['items'] = [ 'type' => 'number' ];
		}
	}
	return $out;
}

/**
 * Renders the block: the rendering code (posts-block-render.php) loads only on pages that show the block.
 *
 * @param array $a block attributes.
 */
function varz_builder_posts_render_block( $a ): string {
	require_once VARZ_BUILDER_DIR . 'includes/posts-block-render.php';
	return varz_builder_posts_render( $a );
}

add_action( 'init', function () {
	register_block_type( 'varz/posts', [
		'api_version'     => 3,
		'editor_script'   => 'varz-builder-blocks',
		'editor_style'    => [ 'varz-builder-style-editor', 'varz-builder-block-editor' ],
		'attributes'      => varz_builder_posts_attributes(),
		'render_callback' => 'varz_builder_posts_render_block',
	] );
}, 11 );

/**
 * The editor: post types and their taxonomies for the block's controls.
 */
function varz_builder_posts_editor_data(): array {
	$types = [];
	foreach ( get_post_types( [ 'public' => true ], 'objects' ) as $type ) {
		if ( 'attachment' === $type->name ) {
			continue;
		}
		$taxonomies = [];
		foreach ( get_object_taxonomies( $type->name, 'objects' ) as $taxonomy ) {
			if ( $taxonomy->public && $taxonomy->show_ui ) {
				$taxonomies[] = [ 'slug' => $taxonomy->name, 'label' => $taxonomy->labels->singular_name, 'rest' => $taxonomy->rest_base ?: $taxonomy->name, 'restOk' => (bool) $taxonomy->show_in_rest ];
			}
		}
		$types[] = [ 'slug' => $type->name, 'label' => $type->labels->name, 'taxonomies' => $taxonomies ];
	}
	// the attributes in the script too: VARZ Builder has no server block definitions, it would drop them on save
	$attributes = varz_builder_posts_attributes();
	return [ 'types' => $types, 'attributes' => $attributes, 'defaults' => array_map( fn( $d ) => $d['default'], $attributes ) ];
}

/* ---------- builder markup: <div data-varz-posts="{settings}" style="wrapper styles"></div> ---------- */

/**
 * The placeholder of a posts block (builder markup): its settings as JSON, its wrapper styles on the element.
 *
 * @param array $attrs block attributes.
 */
function varz_builder_posts_placeholder( array $attrs ): string {
	$style = (string) ( $attrs['style'] ?? '' );
	$show  = $attrs['varzShow'] ?? null;
	unset( $attrs['style'], $attrs['varzShow'] );
	return '<div data-varz-posts="' . esc_attr( wp_json_encode( (object) $attrs ) ) . '"'
		. ( $show ? ' data-varz-show="' . esc_attr( wp_json_encode( $show ) ) . '"' : '' )
		. ( '' !== $style ? ' style="' . esc_attr( $style ) . '"' : '' ) . '></div>';
}

/**
 * Custom HTML mode: placeholders in the content become the posts markup.
 */
function varz_builder_posts_html( $html ) {
	if ( false === strpos( (string) $html, 'data-varz-posts' ) || ( function_exists( 'varz_builder_canvas_post_id' ) && varz_builder_canvas_post_id() ) ) {
		return $html;
	}
	return (string) preg_replace_callback(
		'/<div\b[^>]*\bdata-varz-posts=[^>]*>.*?<\/div>/s',
		function ( $m ) {
			$tag = new WP_HTML_Tag_Processor( $m[0] );
			if ( ! $tag->next_tag() ) {
				return $m[0];
			}
			$attrs          = json_decode( (string) $tag->get_attribute( 'data-varz-posts' ), true );
			$attrs          = is_array( $attrs ) ? $attrs : [];
			$attrs['style'] = (string) $tag->get_attribute( 'style' );
			return varz_builder_posts_render_block( $attrs );
		},
		(string) $html
	);
}
add_filter( 'the_content', 'varz_builder_posts_html', 97 );
add_filter( 'widget_block_content', 'varz_builder_posts_html', 97 );

