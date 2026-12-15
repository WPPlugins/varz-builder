<?php
/**
 * Dynamic elements of the builder's library (Dynamic group) besides Posts: Table of contents, Breadcrumbs,
 * Share links and Follow (social icons). Builder markup keeps a placeholder with the settings as JSON:
 *
 *   <div data-varz-toc="{settings}" style="wrapper styles"></div>   (also data-varz-breadcrumbs, -share, -follow)
 *
 * On the front end the_content turns placeholders into markup (VARZ inline variables only); the builder
 * shows the same markup as a preview (POST varz-builder/v1/dynamic). No third-party scripts: share links are
 * plain links, "Copy link" is a link to the page that assets/js/share.js copies instead of opening.
 *
 * @package varz-builder
 */

defined( 'ABSPATH' ) || exit;

/**
 * Element types => default settings.
 */
function varz_builder_dynamic_defaults(): array {
	return [
		'toc'         => [ 'label' => __( 'Contents', 'varz-builder' ), 'levels' => 'h2-h3', 'numbered' => false, 'spy' => true ],
		'breadcrumbs' => [ 'home' => __( 'Home', 'varz-builder' ), 'separator' => '/', 'current' => true ],
		'share'       => [ 'label' => __( 'Share', 'varz-builder' ), 'networks' => [ 'x', 'facebook', 'linkedin', 'whatsapp', 'telegram', 'email', 'copy' ], 'text' => false ],
		'follow'      => [ 'links' => "https://x.com/\nhttps://www.facebook.com/\nhttps://www.instagram.com/\nhttps://www.youtube.com/", 'shape' => 'round', 'brand' => false ],
	];
}

/**
 * Settings of a placeholder: the defaults with the known keys of the saved JSON (same types).
 *
 * @param string $type     element type.
 * @param mixed  $settings saved settings.
 */
function varz_builder_dynamic_settings( string $type, $settings ): array {
	$out = varz_builder_dynamic_defaults()[ $type ];
	foreach ( (array) $settings as $key => $value ) {
		if ( array_key_exists( $key, $out ) && gettype( $value ) === gettype( $out[ $key ] ) ) {
			$out[ $key ] = $value;
		}
	}
	return $out;
}

/**
 * A style attribute: VARZ declarations only, in the site's form (prefixed sites: --vz-p).
 *
 * @param string $style declarations.
 */
function varz_builder_dynamic_attr( string $style ): string {
	require_once VARZ_BUILDER_DIR . 'includes/posts-block-render.php';
	return varz_builder_posts_attr( varz_builder_posts_style( $style ) );
}

/**
 * An inline SVG icon: a brand (filled path) or a builder icon (outline).
 *
 * @param string $name brand slug or icon name.
 * @param int    $size px.
 */
function varz_builder_dynamic_icon( string $name, int $size = 18 ): string {
	require_once VARZ_BUILDER_DIR . 'includes/brand-icons.php';
	$brands = varz_builder_brand_icons();
	$svg    = '<svg xmlns="http://www.w3.org/2000/svg" width="' . $size . '" height="' . $size . '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"';
	if ( isset( $brands[ $name ] ) ) {
		return $svg . ' fill="currentColor"><path d="' . esc_attr( $brands[ $name ][2] ) . '"/></svg>';
	}
	require_once VARZ_BUILDER_DIR . 'includes/icons.php';
	$shapes = varz_builder_icon_shapes();
	return $svg . ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' . ( $shapes[ $name ] ?? $shapes['link'] ?? '' ) . '</svg>';
}

/* ---------- table of contents ---------- */

/**
 * Headings of the content get ids (the TOC links to them) and the TOC placeholders their list.
 *
 * @param string $html content.
 * @param array  $tocs [ placeholder markup => settings ].
 */
function varz_builder_toc_apply( string $html, array $tocs ): string {
	$levels = [];
	foreach ( $tocs as $settings ) {
		$levels = array_merge( $levels, varz_builder_toc_levels( $settings ) );
	}
	$headings = varz_builder_toc_headings( $html, $levels );
	foreach ( $tocs as $placeholder => $settings ) {
		$html = str_replace( $placeholder, varz_builder_toc_render( $settings, $headings ), $html );
	}
	return $html;
}

/**
 * The headings of the content: [ level, text, id ] in page order; those without an id get one.
 *
 * @param string $html   content, updated.
 * @param array  $levels e.g. [ 'h2', 'h3' ].
 */
function varz_builder_toc_headings( string &$html, array $levels ): array {
	$used     = [];
	$headings = [];
	$html     = (string) preg_replace_callback(
		'/<(h[2-6])\b([^>]*)>(.*?)<\/\1>/is',
		function ( $m ) use ( $levels, &$used, &$headings ) {
			$level = strtolower( $m[1] );
			$text  = trim( (string) preg_replace( '/\s+/', ' ', html_entity_decode( wp_strip_all_tags( $m[3] ), ENT_QUOTES, 'UTF-8' ) ) );
			if ( ! in_array( $level, $levels, true ) || '' === $text ) {
				return $m[0];
			}
			$tag = new WP_HTML_Tag_Processor( '<' . $m[1] . $m[2] . '>' );
			$tag->next_tag();
			$id = (string) $tag->get_attribute( 'id' );
			if ( '' === $id ) {
				$base = sanitize_title( $text ) ?: 'section';
				$id   = $base;
				for ( $n = 2; isset( $used[ $id ] ); $n++ ) {
					$id = $base . '-' . $n;
				}
				$tag->set_attribute( 'id', $id );
			}
			$used[ $id ] = true;
			$headings[]  = [ 'level' => (int) $level[1], 'text' => $text, 'id' => $id ];
			return $tag->get_updated_html() . $m[3] . '</' . $m[1] . '>';
		},
		$html
	);
	return $headings;
}

/**
 * Heading levels of a TOC, e.g. [ 'h2', 'h3' ].
 *
 * @param array $s settings.
 */
function varz_builder_toc_levels( array $s ): array {
	$to = [ 'h2' => 2, 'h2-h3' => 3, 'h2-h4' => 4 ][ $s['levels'] ] ?? 3;
	return array_map( fn( $n ) => 'h' . $n, range( 2, $to ) );
}

/**
 * The TOC: a nav with its label and a nested list of links.
 *
 * @param array $s        settings (+ style: the wrapper styles).
 * @param array $headings [ level, text, id ] in page order.
 */
function varz_builder_toc_render( array $s, array $headings ): string {
	$levels   = array_map( fn( $l ) => (int) $l[1], varz_builder_toc_levels( $s ) );
	$headings = array_values( array_filter( $headings, fn( $h ) => in_array( $h['level'], $levels, true ) ) );
	if ( ! $headings ) {
		return '';
	}
	$list_tag = $s['numbered'] ? 'ol' : 'ul';
	$list     = fn( $depth ) => '<' . $list_tag . varz_builder_dynamic_attr( '--m:0;--p:0 0 0 ' . ( $depth ? '16px' : ( $s['numbered'] ? '20px' : '0' ) ) . ';--lst:' . ( $s['numbered'] ? 'decimal' : 'none' ) . ';--d:grid;--g:6px;' . ( $depth ? '--mbs:6px;' : '' ) ) . '>';
	$link     = '--c:var(--vz-c-font);--td:none;--hov-c:var(--vz-c-accent);--vz-c:var(--vz-c-accent);';
	$out      = $list( 0 );
	$top      = $headings[0]['level'];
	$depth    = 0;
	foreach ( $headings as $i => $h ) {
		$want = max( 0, $h['level'] - $top );
		if ( $i ) {
			if ( $want > $depth ) {
				// one level deeper at a time, inside the open item
				$out  .= $list( 1 );
				$depth = $depth + 1;
			} else {
				$out .= '</li>';
				for ( ; $depth > $want; $depth-- ) {
					$out .= '</' . $list_tag . '></li>';
				}
			}
		}
		$out .= '<li><a href="#' . esc_attr( $h['id'] ) . '"' . ( $s['spy'] ? ' aria-current="false"' : '' ) . varz_builder_dynamic_attr( $link ) . '>' . esc_html( $h['text'] ) . '</a>';
	}
	$out .= '</li>' . str_repeat( '</' . $list_tag . '></li>', $depth ) . '</' . $list_tag . '>';

	$label = trim( (string) $s['label'] );
	return '<nav class="varz-toc" aria-label="' . esc_attr( '' !== $label ? $label : __( 'Contents', 'varz-builder' ) ) . '"'
		. ( $s['spy'] ? ' data-vz-event="spy" data-vz-offset="120"' : '' )
		. varz_builder_dynamic_attr( '--p:20px 24px;--br:12px;--bgc:color-mix(in srgb, var(--vz-c-font) 5%, transparent);' . ( $s['style'] ?? '' ) ) . '>'
		. ( '' !== $label ? '<p' . varz_builder_dynamic_attr( '--m:0 0 12px;--fw:600;--c:var(--vz-c-dark);' ) . '>' . esc_html( $label ) . '</p>' : '' )
		. $out . '</nav>';
}

/* ---------- breadcrumbs ---------- */

/**
 * The trail to the current page: [ [ name, url ], ... ], the last item is the current page.
 *
 * @param int $post_id the post to show it for (the builder's preview), 0: the current request.
 */
function varz_builder_breadcrumbs_trail( int $post_id = 0 ): array {
	$trail = [];
	$posts = (int) get_option( 'page_for_posts' );
	$terms = function ( $term ) use ( &$trail ) {
		foreach ( array_reverse( get_ancestors( $term->term_id, $term->taxonomy, 'taxonomy' ) ) as $parent ) {
			$parent  = get_term( $parent, $term->taxonomy );
			$trail[] = [ $parent->name, get_term_link( $parent ) ];
		}
	};
	$post = $post_id ? get_post( $post_id ) : ( is_singular() ? get_queried_object() : null );

	if ( $post instanceof WP_Post ) {
		if ( (int) get_option( 'page_on_front' ) === $post->ID ) {
			return [];
		}
		$type = get_post_type_object( $post->post_type );
		if ( 'post' === $post->post_type ) {
			if ( $posts && 'page' === get_option( 'show_on_front' ) ) {
				$trail[] = [ get_the_title( $posts ), get_permalink( $posts ) ];
			}
			$cats = get_the_category( $post->ID );
			if ( $cats ) {
				$terms( $cats[0] );
				$trail[] = [ $cats[0]->name, get_term_link( $cats[0] ) ];
			}
		} elseif ( $type && $type->has_archive ) {
			$trail[] = [ $type->labels->name, get_post_type_archive_link( $post->post_type ) ];
		}
		foreach ( array_reverse( get_post_ancestors( $post ) ) as $parent ) {
			$trail[] = [ get_the_title( $parent ), get_permalink( $parent ) ];
		}
		$trail[] = [ get_the_title( $post ), get_permalink( $post ) ];
		return $trail;
	}
	if ( is_front_page() ) {
		return [];
	}
	if ( is_home() ) {
		return [ [ $posts ? get_the_title( $posts ) : __( 'Blog', 'varz-builder' ), $posts ? get_permalink( $posts ) : home_url( '/' ) ] ];
	}
	if ( is_category() || is_tag() || is_tax() ) {
		$term  = get_queried_object();
		$terms( $term );
		$trail[] = [ $term->name, get_term_link( $term ) ];
	} elseif ( is_post_type_archive() ) {
		$trail[] = [ post_type_archive_title( '', false ), get_post_type_archive_link( (string) get_query_var( 'post_type' ) ) ];
	} elseif ( is_author() ) {
		$trail[] = [ get_the_author_meta( 'display_name', (int) get_query_var( 'author' ) ), get_author_posts_url( (int) get_query_var( 'author' ) ) ];
	} elseif ( is_date() ) {
		$trail[] = [ wp_strip_all_tags( get_the_archive_title() ), '' ];
	} elseif ( is_search() ) {
		/* translators: %s: search terms */
		$trail[] = [ sprintf( __( 'Search: %s', 'varz-builder' ), get_search_query() ), '' ];
	} elseif ( is_404() ) {
		$trail[] = [ __( 'Page not found', 'varz-builder' ), '' ];
	}
	return $trail;
}

/**
 * The breadcrumbs: a nav with an ordered list, schema.org BreadcrumbList as microdata.
 *
 * @param array $s       settings (+ style).
 * @param int   $post_id see varz_builder_breadcrumbs_trail().
 */
function varz_builder_breadcrumbs_render( array $s, int $post_id = 0 ): string {
	$trail = varz_builder_breadcrumbs_trail( $post_id );
	if ( ! $trail ) {
		return '';
	}
	array_unshift( $trail, [ '' !== trim( (string) $s['home'] ) ? $s['home'] : __( 'Home', 'varz-builder' ), home_url( '/' ) ] );
	if ( ! $s['current'] ) {
		array_pop( $trail );
	}
	$sep   = in_array( $s['separator'], [ '/', '›', '»', '→', '·', '|' ], true ) ? $s['separator'] : '/';
	$last  = count( $trail ) - 1;
	$items = '';
	foreach ( $trail as $i => [ $name, $url ] ) {
		$url    = is_wp_error( $url ) ? '' : (string) $url;
		$name   = '<span itemprop="name">' . esc_html( wp_strip_all_tags( (string) $name ) ) . '</span>';
		$here   = $i === $last && $s['current'];
		$items .= '<li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"' . varz_builder_dynamic_attr( '--d:inline-flex;--ai:center;--g:8px;' ) . '>'
			. ( $i ? '<span aria-hidden="true"' . varz_builder_dynamic_attr( '--c:var(--vz-c-muted);' ) . '>' . esc_html( $sep ) . '</span>' : '' )
			. ( $here || '' === $url
				? '<span' . ( $here ? ' aria-current="page"' : '' ) . varz_builder_dynamic_attr( '--c:var(--vz-c-dark);' ) . '>' . $name . '</span>' . ( '' !== $url ? '<meta itemprop="item" content="' . esc_url( $url ) . '">' : '' )
				: '<a itemprop="item" href="' . esc_url( $url ) . '"' . varz_builder_dynamic_attr( '--c:var(--vz-c-muted);--td:none;--hov-c:var(--vz-c-accent);' ) . '>' . $name . '</a>' )
			. '<meta itemprop="position" content="' . ( $i + 1 ) . '"></li>';
	}
	return '<nav class="varz-breadcrumbs" aria-label="' . esc_attr__( 'Breadcrumbs', 'varz-builder' ) . '"' . varz_builder_dynamic_attr( '--fs:14px;' . ( $s['style'] ?? '' ) ) . '>'
		. '<ol itemscope itemtype="https://schema.org/BreadcrumbList"' . varz_builder_dynamic_attr( '--d:flex;--flw:wrap;--ai:center;--g:8px;--m:0;--p:0;--lst:none;' ) . '>' . $items . '</ol></nav>';
}

/* ---------- share links, follow ---------- */

/**
 * Share networks: slug => [ name, URL with {url} / {title} ].
 */
function varz_builder_share_networks(): array {
	return [
		'x'        => [ 'X', 'https://x.com/intent/post?url={url}&text={title}' ],
		'facebook' => [ 'Facebook', 'https://www.facebook.com/sharer/sharer.php?u={url}' ],
		'linkedin' => [ 'LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url={url}' ],
		'whatsapp' => [ 'WhatsApp', 'https://wa.me/?text={title}%20{url}' ],
		'telegram' => [ 'Telegram', 'https://t.me/share/url?url={url}&text={title}' ],
		'reddit'   => [ 'Reddit', 'https://www.reddit.com/submit?url={url}&title={title}' ],
		'email'    => [ __( 'Email', 'varz-builder' ), 'mailto:?subject={title}&body={url}' ],
		'copy'     => [ __( 'Copy link', 'varz-builder' ), '{raw}' ],
	];
}

/**
 * Icon links: round / square buttons or plain icons, brand colors on hover or always.
 *
 * @param string $shape round | square | plain.
 * @param bool   $text  with the name next to the icon.
 */
function varz_builder_dynamic_link_style( string $shape, bool $text = false ): string {
	return '--d:inline-flex;--ai:center;--jc:center;--g:8px;--td:none;--lh:1;--tr:color .2s,background-color .2s;--c:var(--vz-c-dark);--hov-c:var(--vz-c-accent);'
		. ( 'plain' === $shape ? '--p:4px;' : ( $text ? '--p:0 14px;--h:40px;' : '--w:40px;--h:40px;' ) . '--br:' . ( 'square' === $shape ? '8px' : '999px' ) . ';--bgc:color-mix(in srgb, var(--vz-c-font) 8%, transparent);--hov-bgc:color-mix(in srgb, var(--vz-c-accent) 14%, transparent);' );
}

/**
 * The share links of the current page.
 *
 * @param array $s       settings (+ style).
 * @param int   $post_id the post to share (the builder's preview), 0: the current request.
 */
function varz_builder_share_render( array $s, int $post_id = 0 ): string {
	if ( $post_id || is_singular() ) {
		$url   = get_permalink( $post_id ?: get_queried_object_id() );
		$title = get_the_title( $post_id ?: get_queried_object_id() );
	} else {
		global $wp;
		$url   = home_url( user_trailingslashit( (string) $wp->request ) );
		$title = wp_get_document_title();
	}
	$title    = html_entity_decode( wp_strip_all_tags( (string) $title ), ENT_QUOTES, 'UTF-8' );
	$networks = varz_builder_share_networks();
	$links    = '';
	$copy     = false;
	foreach ( array_unique( (array) $s['networks'] ) as $slug ) {
		if ( ! is_string( $slug ) || ! isset( $networks[ $slug ] ) ) {
			continue;
		}
		[ $name, $pattern ] = $networks[ $slug ];
		$href   = strtr( $pattern, [ '{url}' => rawurlencode( (string) $url ), '{title}' => rawurlencode( $title ), '{raw}' => (string) $url ] );
		$icon   = varz_builder_dynamic_icon( [ 'email' => 'mail', 'copy' => 'link' ][ $slug ] ?? $slug, 18 );
		$copy   = $copy || 'copy' === $slug;
		$extra  = 'copy' === $slug ? ' data-varz-copy' : ( 'email' === $slug ? '' : ' target="_blank" rel="noopener nofollow"' );
		$links .= '<a href="' . esc_url( $href, [ 'http', 'https', 'mailto' ] ) . '"' . $extra . ( $s['text'] ? '' : ' aria-label="' . esc_attr( $name ) . '" title="' . esc_attr( $name ) . '"' )
			. varz_builder_dynamic_attr( varz_builder_dynamic_link_style( 'round', (bool) $s['text'] ) . ( 'copy' === $slug ? '--vz-c:var(--vz-c-accent);' : '' ) ) . '>' . $icon . ( $s['text'] ? '<span' . varz_builder_dynamic_attr( '--fs:14px;--fw:500;' ) . '>' . esc_html( $name ) . '</span>' : '' ) . '</a>';
	}
	if ( '' === $links ) {
		return '';
	}
	if ( $copy && ! varz_builder_in_canvas() ) {
		wp_enqueue_script( 'varz-builder-share', VARZ_BUILDER_URL . 'assets/js/share.js', [], VARZ_BUILDER_VERSION, [ 'in_footer' => true ] );
		wp_add_inline_script( 'varz-builder-share', 'var varzBuilderShare=' . wp_json_encode( [ 'copied' => __( 'Link copied', 'varz-builder' ) ] ) . ';', 'before' );
	}
	$label = trim( (string) $s['label'] );
	return '<div class="varz-share" role="group" aria-label="' . esc_attr( '' !== $label ? $label : __( 'Share', 'varz-builder' ) ) . '"' . varz_builder_dynamic_attr( '--d:flex;--flw:wrap;--ai:center;--g:8px;' . ( $s['style'] ?? '' ) ) . '>'
		. ( '' !== $label ? '<span' . varz_builder_dynamic_attr( '--fw:600;--c:var(--vz-c-dark);--mie:4px;' ) . '>' . esc_html( $label ) . '</span>' : '' )
		. $links . '</div>';
}

/**
 * Follow: icon links to the site's profiles, the icon from the address (one address per line).
 *
 * @param array $s settings (+ style).
 */
function varz_builder_follow_render( array $s ): string {
	require_once VARZ_BUILDER_DIR . 'includes/brand-icons.php';
	$brands = varz_builder_brand_icons();
	$shape  = in_array( $s['shape'], [ 'round', 'square', 'plain' ], true ) ? $s['shape'] : 'round';
	$links  = '';
	foreach ( preg_split( '/\s+/', trim( (string) $s['links'] ) ) as $url ) {
		$url = esc_url( $url, [ 'http', 'https', 'mailto', 'tel' ] );
		if ( '' === $url ) {
			continue;
		}
		$where = strtolower( (string) wp_parse_url( $url, PHP_URL_HOST ) . (string) wp_parse_url( $url, PHP_URL_PATH ) );
		$slug  = 0 === strpos( $url, 'mailto:' ) ? 'mail' : ( 0 === strpos( $url, 'tel:' ) ? 'phone' : 'globe' );
		$name  = 'mail' === $slug ? __( 'Email', 'varz-builder' ) : ( 'phone' === $slug ? __( 'Phone', 'varz-builder' ) : (string) wp_parse_url( $url, PHP_URL_HOST ) );
		foreach ( $brands as $brand => [ $brand_name, $patterns ] ) {
			foreach ( explode( '|', $patterns ) as $pattern ) {
				if ( 'globe' === $slug && false !== strpos( $where, $pattern ) ) {
					$slug = $brand;
					$name = $brand_name;
				}
			}
		}
		$color  = $s['brand'] && isset( $brands[ $slug ] ) && 'var(--vz-c-dark)' !== varz_builder_follow_color( $slug ) ? '--c:' . varz_builder_follow_color( $slug ) . ';' : '';
		$links .= '<a href="' . $url . '"' . ( 0 === strpos( $url, 'http' ) ? ' target="_blank" rel="noopener me"' : '' ) . ' aria-label="' . esc_attr( $name ) . '" title="' . esc_attr( $name ) . '"'
			. varz_builder_dynamic_attr( varz_builder_dynamic_link_style( $shape ) . $color ) . '>' . varz_builder_dynamic_icon( $slug, 'plain' === $shape ? 22 : 18 ) . '</a>';
	}
	if ( '' === $links ) {
		return '';
	}
	return '<div class="varz-follow" role="group" aria-label="' . esc_attr__( 'Follow us', 'varz-builder' ) . '"' . varz_builder_dynamic_attr( '--d:flex;--flw:wrap;--ai:center;--g:8px;' . ( $s['style'] ?? '' ) ) . '>' . $links . '</div>';
}

/**
 * Brand colors (black brands: the headings color - it turns light in the dark scheme).
 *
 * @param string $slug brand.
 */
function varz_builder_follow_color( string $slug ): string {
	return [
		'facebook'  => '#0866ff',
		'instagram' => '#e4405f',
		'youtube'   => '#ff0000',
		'linkedin'  => '#0a66c2',
		'pinterest' => '#bd081c',
		'mastodon'  => '#6364ff',
		'bluesky'   => '#1185fe',
		'telegram'  => '#26a5e4',
		'whatsapp'  => '#25d366',
		'discord'   => '#5865f2',
		'reddit'    => '#ff4500',
		'vimeo'     => '#1ab7ea',
		'dribbble'  => '#ea4c89',
		'behance'   => '#1769ff',
	][ $slug ] ?? 'var(--vz-c-dark)';
}

/* ---------- rendering ---------- */

/**
 * One element's markup.
 *
 * @param string $type     toc (needs the headings: varz_builder_toc_apply()) | breadcrumbs | share | follow.
 * @param array  $settings settings (+ style).
 * @param int    $post_id  the post shown (the builder's preview), 0: the current request.
 */
function varz_builder_dynamic_render( string $type, array $settings, int $post_id = 0 ): string {
	switch ( $type ) {
		case 'breadcrumbs':
			return varz_builder_breadcrumbs_render( $settings, $post_id );
		case 'share':
			return varz_builder_share_render( $settings, $post_id );
		case 'follow':
			return varz_builder_follow_render( $settings );
	}
	return '';
}

/**
 * Placeholders in the content -> markup (before the posts render at 97: their titles are no TOC headings).
 *
 * @param string $html content.
 */
function varz_builder_dynamic_html( $html ) {
	if ( ! preg_match( '/data-varz-(?:toc|breadcrumbs|share|follow)=/', (string) $html ) || varz_builder_in_canvas() ) {
		return $html;
	}
	// automatic excerpts run the content filters too: no navigation in them
	$excerpt = doing_filter( 'get_the_excerpt' );
	$tocs    = [];
	$html    = (string) preg_replace_callback(
		'/<div\b[^>]*\bdata-varz-(toc|breadcrumbs|share|follow)=[^>]*>.*?<\/div>/s',
		function ( $m ) use ( $excerpt, &$tocs ) {
			$tag = new WP_HTML_Tag_Processor( $m[0] );
			if ( $excerpt || ! $tag->next_tag() ) {
				return '';
			}
			$settings          = varz_builder_dynamic_settings( $m[1], json_decode( (string) $tag->get_attribute( 'data-varz-' . $m[1] ), true ) );
			$settings['style'] = (string) $tag->get_attribute( 'style' );
			if ( 'toc' === $m[1] ) {
				// the headings are known once the whole content is read
				$key          = '<!--varz-toc:' . count( $tocs ) . '-->';
				$tocs[ $key ] = $settings;
				return $key;
			}
			return varz_builder_dynamic_render( $m[1], $settings );
		},
		(string) $html
	);
	return $tocs ? varz_builder_toc_apply( $html, $tocs ) : $html;
}
add_filter( 'the_content', 'varz_builder_dynamic_html', 96 );
add_filter( 'widget_block_content', 'varz_builder_dynamic_html', 96 );

/**
 * The builder's preview: POST varz-builder/v1/dynamic { type, settings, post, content (the TOC: the page) }.
 */
add_action( 'rest_api_init', function () {
	register_rest_route( 'varz-builder/v1', '/dynamic', [
		'methods'             => 'POST',
		'permission_callback' => fn( $request ) => current_user_can( 'edit_post', (int) $request['post'] ),
		'args'                => [
			'type'     => [ 'type' => 'string', 'enum' => [ 'toc', 'breadcrumbs', 'share', 'follow' ], 'required' => true ],
			'settings' => [ 'type' => 'object', 'default' => [] ],
			'post'     => [ 'type' => 'integer', 'required' => true ],
			'content'  => [ 'type' => 'string', 'default' => '' ],
		],
		'callback'            => function ( WP_REST_Request $request ) {
			$type     = (string) $request['type'];
			$settings = varz_builder_dynamic_settings( $type, $request['settings'] );
			if ( 'toc' === $type ) {
				$html = (string) $request['content'];
				return [ 'rendered' => varz_builder_toc_render( $settings, varz_builder_toc_headings( $html, varz_builder_toc_levels( $settings ) ) ) ];
			}
			return [ 'rendered' => varz_builder_dynamic_render( $type, $settings, (int) $request['post'] ) ];
		},
	] );
} );
