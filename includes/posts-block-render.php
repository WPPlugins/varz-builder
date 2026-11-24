<?php
/**
 * VARZ posts block: its markup - the query, the grid / list / carousel and the cards. Loaded by
 * varz_builder_posts_render_block() only on pages that show the block (registration: posts-block.php).
 */

defined( 'ABSPATH' ) || exit;

/**
 * VARZ declarations only ("--name:value"), nothing that leaves the style attribute.
 */
function varz_builder_posts_style( string $style ): string {
	$out = [];
	foreach ( explode( ';', $style ) as $declaration ) {
		$declaration = trim( $declaration );
		if ( preg_match( '/^--[a-z0-9-]+:[^;{}<>"\\\\]+$/i', $declaration ) && ! preg_match( '/url\s*\(|expression|@import/i', $declaration ) ) {
			$out[] = $declaration;
		}
	}
	return $out ? implode( ';', $out ) . ';' : '';
}

/**
 * A style attribute in the site's form (prefixed sites: --vz-p).
 */
function varz_builder_posts_attr( string $style ): string {
	return '' === $style ? '' : ' style="' . esc_attr( varz_builder_site_style( $style ) ) . '"';
}

/**
 * The block's markup.
 *
 * @param array $a block attributes.
 */
function varz_builder_posts_render( $a ): string {
	static $depth = 0;
	// a listed item showing a posts block itself (excerpts never render it, but other filters might)
	if ( $depth > 1 ) {
		return '';
	}
	$a    = wp_parse_args( (array) $a, array_map( fn( $d ) => $d['default'], varz_builder_posts_attributes() ) );
	$type = post_type_exists( (string) $a['postType'] ) && is_post_type_viewable( (string) $a['postType'] ) ? (string) $a['postType'] : 'post';
	$args = [
		'post_type'           => $type,
		'post_status'         => 'publish',
		'posts_per_page'      => max( 1, min( 24, (int) $a['number'] ) ),
		'offset'              => max( 0, (int) $a['offset'] ),
		'orderby'             => in_array( $a['orderBy'], [ 'date', 'modified', 'title', 'rand', 'menu_order', 'comment_count' ], true ) ? $a['orderBy'] : 'date',
		'order'               => 'asc' === $a['order'] ? 'ASC' : 'DESC',
		'ignore_sticky_posts' => true,
		'no_found_rows'       => true,
	];
	// the current post: one more is fetched and it is left out below (no post__not_in - a slow query)
	$exclude = $a['excludeCurrent'] && is_singular() ? get_queried_object_id() : 0;
	if ( $exclude ) {
		++$args['posts_per_page'];
	}
	$terms = array_filter( array_map( 'absint', (array) $a['terms'] ) );
	if ( $a['taxonomy'] && $terms && is_object_in_taxonomy( $type, (string) $a['taxonomy'] ) ) {
		$args['tax_query'] = [ [ 'taxonomy' => (string) $a['taxonomy'], 'field' => 'term_id', 'terms' => $terms ] ]; // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- the element's term filter, chosen by the site owner
	}
	$query = new WP_Query( $args );
	if ( $query->posts ) {
		$query->posts      = array_slice( array_values( array_filter( $query->posts, fn( $p ) => $p->ID !== $exclude ) ), 0, $args['posts_per_page'] - ( $exclude ? 1 : 0 ) );
		$query->post_count = count( $query->posts );
	}
	if ( ! $query->have_posts() ) {
		return '' !== trim( (string) $a['emptyText'] ) ? '<p' . varz_builder_posts_attr( '--c:var(--vz-c-muted);' ) . '>' . esc_html( $a['emptyText'] ) . '</p>' : '';
	}

	++$depth;
	$layout = in_array( $a['layout'], [ 'grid', 'list', 'carousel' ], true ) ? $a['layout'] : 'grid';
	$cards  = [];
	while ( $query->have_posts() ) {
		$query->the_post();
		$cards[] = varz_builder_posts_card( get_post(), $a, $layout );
	}
	wp_reset_postdata();
	--$depth;

	$gap   = preg_match( '/^[0-9.]+(px|em|rem|%|vw)$/', (string) $a['gap'] ) ? $a['gap'] : '24px';
	$cols  = fn( $n ) => max( 1, min( 6, (int) $n ) );
	$style = varz_builder_posts_style( (string) $a['style'] );
	if ( 'carousel' === $layout ) {
		// a slide width per breakpoint: n cards per view with the gap between them
		$basis = fn( $n ) => 1 === $n ? '100%' : 'calc((100% - ' . ( $n - 1 ) . ' * ' . $gap . ') / ' . $n . ')';
		$slide = '--flb:' . $basis( $cols( $a['columns'] ) ) . ';--flb-m:' . $basis( $cols( $a['columnsTablet'] ) ) . ';--flb-s:' . $basis( $cols( $a['columnsPhone'] ) ) . ';--fls:0;--ssa:start;--d:flex;';
		$controls = array_keys( array_filter( [ 'arrows' => $a['arrows'], 'dots' => $a['dots'], 'play' => (int) $a['autoplay'] > 0 ] ) );
		return '<div class="varz-posts" data-varz-slider' . ( $controls ? ' data-vz-controls="' . esc_attr( implode( ',', $controls ) ) . '" data-vz-arrows="round bar" data-vz-dots="pill"' : '' )
			. ( (int) $a['autoplay'] > 0 ? ' data-vz-autoplay="' . absint( $a['autoplay'] * 1000 ) . '"' : '' ) . ( $a['loop'] ? ' data-vz-loop' : '' )
			. ' aria-label="' . esc_attr( get_post_type_object( $type )->labels->name ) . '"' . varz_builder_posts_attr( $style ) . '>'
			// room around the cards for their shadows - the track clips what overflows
			. '<div data-varz-track' . varz_builder_posts_attr( '--d:flex;--g:' . $gap . ';--ox:auto;--sst:x mandatory;--sbw:none;--osb:contain;--p:4px 4px 16px;--m:-4px -4px -16px;' ) . '>'
			. implode( '', array_map( fn( $card ) => '<div' . varz_builder_posts_attr( $slide ) . '>' . $card . '</div>', $cards ) )
			. '</div></div>';
	}
	$grid = 'list' === $layout
		? '--d:grid;--g:' . $gap . ';'
		: '--d:grid;--gtc:repeat(' . $cols( $a['columns'] ) . ',minmax(0,1fr));--gtc-m:repeat(' . $cols( $a['columnsTablet'] ) . ',minmax(0,1fr));--gtc-s:repeat(' . $cols( $a['columnsPhone'] ) . ',minmax(0,1fr));--g:' . $gap . ';';
	return '<div class="varz-posts"' . varz_builder_posts_attr( $grid . $style ) . '>' . implode( '', $cards ) . '</div>';
}

/**
 * One item: image, term, title, excerpt, meta, read more.
 *
 * @param WP_Post $post   item.
 * @param array   $a      block attributes.
 * @param string  $layout grid | list | carousel.
 */
function varz_builder_posts_card( WP_Post $post, array $a, string $layout ): string {
	$link  = get_permalink( $post );
	$list  = 'list' === $layout;
	$ratio = in_array( $a['imageRatio'], [ '1', '4/3', '3/2', '16/9', '3/4', 'auto' ], true ) ? $a['imageRatio'] : '3/2';

	$image = '';
	if ( $a['showImage'] && has_post_thumbnail( $post ) ) {
		$cols  = max( 1, (int) $a['columns'] );
		$image = '<a href="' . esc_url( $link ) . '" tabindex="-1" aria-hidden="true"' . varz_builder_posts_attr( '--d:block;--of:hidden;' . ( $list ? '--h:100%;' : '' ) ) . '>'
			. wp_get_attachment_image(
				get_post_thumbnail_id( $post ),
				$cols > 2 || $list ? 'medium_large' : 'large',
				false,
				[
					'class'   => '',
					'alt'     => '',
					'sizes'   => $list ? '(max-width: 575px) 100vw, 40vw' : '(max-width: 575px) 100vw, (max-width: 991px) 50vw, ' . round( 100 / $cols ) . 'vw',
					'loading' => 'lazy',
					'style'   => varz_builder_site_style( '--d:block;--w:100%;--h:' . ( $list ? '100%' : 'auto' ) . ';' . ( 'auto' === $ratio ? '' : '--ar:' . $ratio . ';' ) . '--obf:cover;--tr:transform .4s;--p-hov-tf:scale(1.04);' ),
				]
			)
			. '</a>';
	}

	$parts = [];
	if ( $a['showTerm'] ) {
		$term = varz_builder_posts_term( $post );
		if ( $term ) {
			$parts[] = '<a href="' . esc_url( get_term_link( $term ) ) . '"' . varz_builder_posts_attr( '--as:flex-start;--fs:12px;--fw:600;--tt:uppercase;--ls:.04em;--lh:1;--p:6px 10px;--br:999px;--c:var(--vz-c-accent);--bgc:color-mix(in srgb, var(--vz-c-accent) 12%, transparent);--td:none;--hov-bgc:color-mix(in srgb, var(--vz-c-accent) 20%, transparent);' ) . '>' . esc_html( $term->name ) . '</a>';
		}
	}
	if ( $a['showTitle'] ) {
		$tag     = in_array( $a['titleTag'], [ 'h2', 'h3', 'h4', 'p' ], true ) ? $a['titleTag'] : 'h3';
		$parts[] = '<' . $tag . varz_builder_posts_attr( '--m:0;--fs:20px;--lh:1.3;--fw:600;' . varz_builder_posts_style( (string) $a['titleStyle'] ) ) . '><a href="' . esc_url( $link ) . '"' . varz_builder_posts_attr( '--c:var(--vz-c-dark);--td:none;--hov-c:var(--vz-c-accent);' ) . '>' . esc_html( get_the_title( $post ) ) . '</a></' . $tag . '>';
	}
	if ( $a['showExcerpt'] ) {
		$excerpt = varz_builder_posts_excerpt( $post, max( 5, (int) $a['excerptWords'] ) );
		if ( '' !== $excerpt ) {
			$parts[] = '<p' . varz_builder_posts_attr( '--m:0;--c:var(--vz-c-font);' ) . '>' . esc_html( $excerpt ) . '</p>';
		}
	}
	$meta = [];
	if ( $a['showDate'] ) {
		$meta[] = '<time datetime="' . esc_attr( get_the_date( 'c', $post ) ) . '">' . esc_html( get_the_date( '', $post ) ) . '</time>';
	}
	if ( $a['showAuthor'] ) {
		$meta[] = '<span>' . esc_html( get_the_author_meta( 'display_name', $post->post_author ) ) . '</span>';
	}
	if ( $a['showReading'] ) {
		$minutes = max( 1, (int) ceil( str_word_count( wp_strip_all_tags( $post->post_content ) ) / 200 ) );
		/* translators: %d: minutes */
		$meta[] = '<span>' . esc_html( sprintf( _n( '%d min read', '%d min read', $minutes, 'varz-builder' ), $minutes ) ) . '</span>';
	}
	if ( $meta ) {
		$parts[] = '<div' . varz_builder_posts_attr( '--d:flex;--flw:wrap;--ai:center;--g:4px 12px;--fs:14px;--c:var(--vz-c-muted);--mbs:auto;' ) . '>' . implode( '<span aria-hidden="true">&middot;</span>', $meta ) . '</div>';
	}
	if ( '' !== trim( (string) $a['readMore'] ) ) {
		$parts[] = '<a href="' . esc_url( $link ) . '"' . varz_builder_posts_attr( '--as:flex-start;--d:inline-flex;--ai:center;--g:6px;--fw:600;--c:var(--vz-c-accent);--td:none;' ) . '>' . esc_html( $a['readMore'] ) . ' <span aria-hidden="true"' . varz_builder_posts_attr( '--d:inline-block;--tr:transform .2s;--p-hov-tf:translateX(4px);' ) . '>&rarr;</span><span class="screen-reader-text">: ' . esc_html( get_the_title( $post ) ) . '</span></a>';
	}

	$card = ( $list
		? '--d:grid;--gtc:minmax(0,2fr) minmax(0,3fr);--gtc-s:1fr;'
		: '--d:flex;--fld:column;' . ( 'carousel' === $layout ? '--w:100%;' : '' ) )
		. '--bgc:var(--vz-c-light);--c:var(--vz-c-font);--br:16px;--of:hidden;--bw:1px;--bs:solid;--bc:var(--vz-c-border);--bsh:var(--vz-shadow-1);--hov-bs:var(--vz-shadow-3);--tr:box-shadow .25s;'
		. varz_builder_posts_style( (string) $a['cardStyle'] );
	return '<article' . varz_builder_posts_attr( $card ) . '>' . $image
		. '<div' . varz_builder_posts_attr( '--d:flex;--fld:column;--g:12px;--p:24px;--fl:1;' ) . '>' . implode( '', $parts ) . '</div></article>';
}

/**
 * The item's first term: its post type's first public category-like taxonomy (posts: categories).
 */
function varz_builder_posts_term( WP_Post $post ): ?WP_Term {
	$taxonomies = array_filter( get_object_taxonomies( $post->post_type, 'objects' ), fn( $t ) => $t->public && $t->show_ui );
	usort( $taxonomies, fn( $x, $y ) => (int) $y->hierarchical <=> (int) $x->hierarchical );
	foreach ( $taxonomies as $taxonomy ) {
		$terms = get_the_terms( $post, $taxonomy->name );
		if ( $terms && ! is_wp_error( $terms ) ) {
			return $terms[0];
		}
	}
	return null;
}

/**
 * The excerpt without content filters: the written excerpt, or the first words of the text.
 */
function varz_builder_posts_excerpt( WP_Post $post, int $words ): string {
	$text = '' !== trim( $post->post_excerpt ) ? $post->post_excerpt : wp_strip_all_tags( strip_shortcodes( excerpt_remove_blocks( $post->post_content ) ) );
	$text    = trim( preg_replace( '/\s+/', ' ', html_entity_decode( $text, ENT_QUOTES ) ) );
	$trimmed = wp_trim_words( $text, $words, '' );
	// cut short: an ellipsis instead of the last word's punctuation ("anything…", not "anything….")
	return $trimmed === $text ? $text : rtrim( $trimmed, " .,;:-–—" ) . '…';
}
