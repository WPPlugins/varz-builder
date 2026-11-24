<?php
/**
 * Starter sites: packages without ids. Export turns the site's ids and urls into placeholders, import turns them
 * back with the ids the new site gave each item (an old id -> new id map per kind):
 *
 *   {{url}}                home url, no trailing slash
 *   {{theme}}              url of the theme's folder ({{child-theme}}: the child theme's) - pattern images and other
 *                          theme files; outside {{url}} on multisite subfolder sites and custom wp-content setups
 *   {{post:ID}}            permalink of an exported post (page, product ...)
 *   {{term:ID}}            link of an exported term
 *   {{media:ID:full}}      file url of an attachment; {{media:ID:300x200}} one of its sizes
 *   {{post-id:ID}} {{term-id:ID}} {{media-id:ID}} {{menu-id:ID}}
 *                          the id itself - inside JSON "{{media-id:ID}}" (quoted) becomes the bare number
 *
 * Where ids live: block attributes (varz_builder_starter_block_ids()), image classes and gallery shortcodes in
 * markup, post meta (varz_builder_starter_meta_ids()), widgets (varz_builder_starter_widget_ids()), options
 * (varz_builder_starter_options()) and settings keys named like an image (custom_logo, footer_image ...) holding
 * an attachment id. Settings saved as JSON strings (the VARZ theme's elements) are decoded and walked too.
 */

defined( 'ABSPATH' ) || exit;

/**
 * Block attributes holding ids: block name => [ attribute => media | post | term ] (a list of ids works too).
 */
function varz_builder_starter_block_ids(): array {
	return apply_filters(
		'varz_builder_starter_block_ids',
		[
			'core/image'                     => [ 'id' => 'media' ],
			'core/cover'                     => [ 'id' => 'media' ],
			'core/media-text'                => [ 'mediaId' => 'media' ],
			'core/gallery'                   => [ 'ids' => 'media' ],
			'core/video'                     => [ 'id' => 'media' ],
			'core/audio'                     => [ 'id' => 'media' ],
			'core/file'                      => [ 'id' => 'media' ],
			'core/block'                     => [ 'ref' => 'post' ],
			'varz/image'                     => [ 'id' => 'media' ],
			'woocommerce/single-product'     => [ 'productId' => 'post' ],
			'woocommerce/featured-product'   => [ 'productId' => 'post', 'mediaId' => 'media' ],
			'woocommerce/featured-category'  => [ 'categoryId' => 'term', 'mediaId' => 'media' ],
			'woocommerce/handpicked-products' => [ 'products' => 'post' ],
			'woocommerce/product-category'   => [ 'categories' => 'term' ],
		]
	);
}

/**
 * Post meta holding ids: key => media | post | media-list (comma separated) | post-list (array).
 */
function varz_builder_starter_meta_ids(): array {
	return apply_filters(
		'varz_builder_starter_meta_ids',
		[
			'_thumbnail_id'          => 'media',
			'_product_image_gallery' => 'media-list',
			'_upsell_ids'            => 'post-list',
			'_crosssell_ids'         => 'post-list',
			'_children'              => 'post-list',
		]
	);
}

/**
 * Widget settings holding ids: widget base => [ setting => media | menu | media-list ].
 */
function varz_builder_starter_widget_ids(): array {
	return apply_filters(
		'varz_builder_starter_widget_ids',
		[
			'media_image'   => [ 'attachment_id' => 'media' ],
			'media_video'   => [ 'attachment_id' => 'media' ],
			'media_audio'   => [ 'attachment_id' => 'media' ],
			'media_gallery' => [ 'ids' => 'media-list' ],
			'nav_menu'      => [ 'nav_menu' => 'menu' ],
		]
	);
}

/**
 * Options a package carries: name => value | post (a page id) | media. Settings of the site's look and its
 * pages; never site identity, users or keys.
 */
function varz_builder_starter_options(): array {
	return apply_filters(
		'varz_builder_starter_options',
		[
			'show_on_front'                 => 'value',
			'page_on_front'                 => 'post',
			'page_for_posts'                => 'post',
			'posts_per_page'                => 'value',
			'site_icon'                     => 'media',
			// the logo set outside the Customizer (block themes, REST): WordPress reads custom_logo from it
			'site_logo'                     => 'media',
			'varz_builder_global'           => 'value',
			'varz_builder_menu_icons'       => 'value',
			'varz_builder_menu_icon_style'  => 'value',
			'varz_builder_custom_icons'     => 'value',
			'woocommerce_shop_page_id'      => 'post',
			'woocommerce_cart_page_id'      => 'post',
			'woocommerce_checkout_page_id'  => 'post',
			'woocommerce_myaccount_page_id' => 'post',
			'woocommerce_terms_page_id'     => 'post',
		]
	);
}

/**
 * A settings key whose number is an attachment id (custom_logo, custom_logo_inverse, site_icon, footer_image,
 * image_id ...): an image-like word at its end, maybe with a variant (_inverse, _dark ...) - not logo_width.
 * Only numbers of existing attachments count (Varz_Builder_Starter_Tokens::value()).
 */
function varz_builder_starter_is_media_key( $key ): bool {
	return is_string( $key ) && (bool) preg_match( '/(^|[_-])(image|logo|img|photo|attachment|media|thumbnail|icon)([_-]?(id|inverse|dark|light|mobile|retina))?$/i', $key );
}

/* ---------- export ---------- */

/**
 * Turns one site's ids and urls into placeholders; collects the attachments the package needs ($media).
 */
final class Varz_Builder_Starter_Tokens {

	/** @var array<int, true> attachments to include */
	public array $media = [];

	/** @var string[] urls that point at files outside the Media Library (kept as they are) */
	public array $unknown = [];

	/** @var array<int, true> */
	private array $posts;

	/** @var array<int, true> */
	private array $terms;

	/** @var array<int, true> */
	private array $menus;

	/** @var array<string, string> url => placeholder, for strtr() (longest match first) */
	private array $urls = [];

	private string $uploads;

	/** @var array<string, string> uploads path => placeholder */
	private array $files = [];

	/**
	 * @param int[] $posts exported posts.
	 * @param int[] $terms exported terms.
	 * @param int[] $menus exported menus.
	 */
	public function __construct( array $posts, array $terms, array $menus ) {
		$this->posts = array_fill_keys( $posts, true );
		$this->terms = array_fill_keys( $terms, true );
		$this->menus = array_fill_keys( $menus, true );
		$home = trailingslashit( home_url() );
		foreach ( $posts as $id ) {
			$link = get_permalink( $id );
			// the front page's link is the home url: {{url}}/
			if ( $link && $link !== $home ) {
				$this->urls[ $link ] = '{{post:' . $id . '}}';
			}
		}
		foreach ( $terms as $id ) {
			$link = get_term_link( (int) $id );
			if ( is_string( $link ) ) {
				$this->urls[ $link ] = '{{term:' . $id . '}}';
			}
		}
		// theme files before the site url (strtr() takes the longest match: a theme url starts with the site url)
		$themes = [ get_template_directory_uri() => '{{theme}}' ];
		if ( get_stylesheet() !== get_template() ) {
			$themes[ get_stylesheet_directory_uri() ] = '{{child-theme}}';
		}
		foreach ( $themes as $base => $token ) {
			$base = untrailingslashit( $base );
			foreach ( [ set_url_scheme( $base, 'http' ), set_url_scheme( $base, 'https' ) ] as $url ) {
				$this->urls[ $url ]                            = $token;
				$this->urls[ str_replace( '/', '\\/', $url ) ] = $token;
			}
		}
		foreach ( [ home_url(), site_url() ] as $base ) {
			$base = untrailingslashit( $base );
			foreach ( [ set_url_scheme( $base, 'http' ), set_url_scheme( $base, 'https' ) ] as $url ) {
				$this->urls[ $url ]                         = '{{url}}';
				$this->urls[ str_replace( '/', '\\/', $url ) ] = '{{url}}';
			}
		}
		$this->uploads = (string) preg_replace( '#^https?:#', '', untrailingslashit( wp_get_upload_dir()['baseurl'] ) );
	}

	/**
	 * An id as a placeholder - posts and terms only when exported (other ids stay numbers), attachments always
	 * (they join the package).
	 */
	public function id( $id, string $kind ) {
		$id = (int) $id;
		if ( $id <= 0 ) {
			return $id;
		}
		if ( 'media' === $kind ) {
			if ( 'attachment' !== get_post_type( $id ) ) {
				return $id;
			}
			$this->media[ $id ] = true;
		} elseif ( ! isset( $this->{$kind . 's'}[ $id ] ) ) {
			return $id;
		}
		return '{{' . $kind . '-id:' . $id . '}}';
	}

	/**
	 * Ids in a list: an array, or a comma separated string ($comma).
	 */
	public function ids( $list, string $kind, bool $comma = false ) {
		$items = $comma ? array_filter( array_map( 'trim', explode( ',', (string) $list ) ), 'strlen' ) : (array) $list;
		$out   = array_map( fn( $id ) => is_numeric( $id ) ? $this->id( $id, $kind ) : $id, $items );
		return $comma ? implode( ',', $out ) : array_values( $out );
	}

	/**
	 * Post content: block attributes holding ids, then the markup.
	 */
	public function content( string $content ): string {
		if ( has_blocks( $content ) ) {
			$changed = false;
			$blocks  = $this->blocks( parse_blocks( $content ), $changed );
			if ( $changed ) {
				$content = serialize_blocks( $blocks );
			}
		}
		return $this->string( $content );
	}

	private function blocks( array $blocks, bool &$changed ): array {
		$registry = varz_builder_starter_block_ids();
		foreach ( $blocks as &$block ) {
			foreach ( $registry[ $block['blockName'] ?? '' ] ?? [] as $attr => $kind ) {
				if ( ! isset( $block['attrs'][ $attr ] ) ) {
					continue;
				}
				$value                    = $block['attrs'][ $attr ];
				$block['attrs'][ $attr ] = is_array( $value ) ? $this->ids( $value, $kind ) : $this->id( $value, $kind );
				$changed                  = true;
			}
			if ( ! empty( $block['innerBlocks'] ) ) {
				$block['innerBlocks'] = $this->blocks( $block['innerBlocks'], $changed );
			}
		}
		return $blocks;
	}

	/**
	 * Any text: uploaded file urls, links to exported posts and terms, the site url, image ids in markup.
	 */
	public function string( string $s ): string {
		if ( '' === $s ) {
			return $s;
		}
		// files: "//site/wp-content/uploads/2026/10/a-300x200.jpg" -> {{media:ID:300x200}}
		// (& ends it: uploaded file names never have one, quotes in style attributes are &#039; / &quot;)
		$s = (string) preg_replace_callback(
			'#(?:https?:)?' . preg_quote( $this->uploads, '#' ) . '(/[^\s"\'<>()&\\\\]+)#',
			fn( $m ) => $this->file( $m[1], $m[0] ),
			$s
		);
		$s = strtr( $s, $this->urls );
		if ( false !== strpos( $s, 'wp-image-' ) ) {
			$s = (string) preg_replace_callback( '/\bwp-image-(\d+)\b/', fn( $m ) => 'wp-image-' . $this->id( $m[1], 'media' ), $s );
		}
		if ( false !== strpos( $s, 'data-id="' ) ) {
			$s = (string) preg_replace_callback( '/(<img\b[^>]*?\bdata-id=")(\d+)"/', fn( $m ) => $m[1] . $this->id( $m[2], 'media' ) . '"', $s );
		}
		if ( false !== strpos( $s, '[gallery' ) ) {
			$s = (string) preg_replace_callback( '/(\[gallery\b[^\]]*?\bids=["\'])([\d,\s]+)/', fn( $m ) => $m[1] . $this->ids( $m[2], 'media', true ), $s );
		}
		return $s;
	}

	/**
	 * An uploaded file by its path below the uploads folder: its attachment and size, or the url unchanged.
	 */
	private function file( string $path, string $url ): string {
		if ( isset( $this->files[ $path ] ) ) {
			return $this->files[ $path ];
		}
		$base       = wp_get_upload_dir()['baseurl'];
		$size       = 'full';
		$candidates = [ $path ];
		if ( preg_match( '/^(.+)-(\d+)x(\d+)(\.\w+)$/', $path, $m ) ) {
			$size         = $m[2] . 'x' . $m[3];
			$candidates[] = $m[1] . $m[4];
			$candidates[] = $m[1] . '-scaled' . $m[4];
		}
		if ( preg_match( '/^(.+)(\.\w+)$/', $path, $m ) && ! str_ends_with( $m[1], '-scaled' ) ) {
			$candidates[] = $m[1] . '-scaled' . $m[2];
		}
		foreach ( $candidates as $i => $candidate ) {
			$id = attachment_url_to_postid( $base . $candidate );
			if ( $id ) {
				$this->media[ $id ] = true;
				// the file itself (not a size) is "full", also the original of a "-scaled" image
				return $this->files[ $path ] = '{{media:' . $id . ':' . ( 0 === $i ? 'full' : $size ) . '}}';
			}
		}
		$this->unknown[ $url ] = true;
		return $this->files[ $path ] = $url;
	}

	/**
	 * Settings of any shape: strings, arrays, JSON strings; numbers under image-like keys are attachment ids,
	 * "id:N" strings (a VARZ theme menu element's menu) menu ids.
	 *
	 * @param mixed  $value value.
	 * @param string $key   its key.
	 */
	public function value( $value, $key = '' ) {
		if ( is_array( $value ) ) {
			foreach ( $value as $k => $v ) {
				$value[ $k ] = $this->value( $v, is_string( $k ) ? $k : $key );
			}
			return $value;
		}
		if ( ( is_int( $value ) || ( is_string( $value ) && ctype_digit( $value ) ) ) && varz_builder_starter_is_media_key( $key ) ) {
			$token = $this->id( $value, 'media' );
			return is_string( $token ) ? $token : $value;
		}
		if ( ! is_string( $value ) ) {
			return $value;
		}
		if ( preg_match( '/^id:(\d+)$/', $value, $m ) && isset( $this->menus[ (int) $m[1] ] ) ) {
			return 'id:' . $this->id( $m[1], 'menu' );
		}
		$first = substr( ltrim( $value ), 0, 1 );
		if ( ( '{' === $first || '[' === $first ) && is_array( $decoded = json_decode( $value, true ) ) ) {
			return wp_json_encode( $this->value( $decoded, $key ), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		}
		return $this->string( $value );
	}
}

/* ---------- import ---------- */

/**
 * Turns placeholders into the new site's ids and urls.
 */
final class Varz_Builder_Starter_Resolver {

	/** @var array<string, array<int, int>> kind => old id => new id */
	private array $map;

	private string $home;

	public function __construct( array $map ) {
		$this->map  = $map;
		$this->home = untrailingslashit( home_url() );
	}

	public function id( string $kind, int $old ): int {
		return (int) ( $this->map[ $kind ][ $old ] ?? 0 );
	}

	public function string( string $s ): string {
		if ( false === strpos( $s, '{{' ) ) {
			return $s;
		}
		// ids: quoted in JSON -> bare numbers, elsewhere the number
		$s = (string) preg_replace_callback( '/"\{\{(media|post|term|menu)-id:(\d+)\}\}"/', fn( $m ) => (string) $this->id( $m[1], (int) $m[2] ), $s );
		$s = (string) preg_replace_callback( '/\{\{(media|post|term|menu)-id:(\d+)\}\}/', fn( $m ) => (string) $this->id( $m[1], (int) $m[2] ), $s );
		$s = (string) preg_replace_callback( '/\{\{media:(\d+):(full|\d+x\d+)\}\}/', fn( $m ) => $this->media_url( (int) $m[1], $m[2] ), $s );
		$s = (string) preg_replace_callback(
			'/\{\{post:(\d+)\}\}/',
			function ( $m ) {
				$id   = $this->id( 'post', (int) $m[1] );
				$link = $id ? get_permalink( $id ) : '';
				return $link ? $link : $this->home . '/';
			},
			$s
		);
		$s = (string) preg_replace_callback(
			'/\{\{term:(\d+)\}\}/',
			function ( $m ) {
				$id   = $this->id( 'term', (int) $m[1] );
				$link = $id ? get_term_link( $id ) : '';
				return is_string( $link ) && $link ? $link : $this->home . '/';
			},
			$s
		);
		return str_replace(
			[ '{{theme}}', '{{child-theme}}', '{{url}}' ],
			[ untrailingslashit( get_template_directory_uri() ), untrailingslashit( get_stylesheet_directory_uri() ), $this->home ],
			$s
		);
	}

	/**
	 * An attachment's url: the file, or the size with these dimensions (the closest one when the site has no
	 * such size).
	 */
	private function media_url( int $old, string $size ): string {
		$id = $this->id( 'media', $old );
		if ( ! $id ) {
			return '';
		}
		$full = (string) wp_get_attachment_url( $id );
		if ( 'full' === $size ) {
			return $full;
		}
		[ $w, $h ] = array_map( 'intval', explode( 'x', $size ) );
		$meta      = wp_get_attachment_metadata( $id );
		foreach ( (array) ( $meta['sizes'] ?? [] ) as $data ) {
			if ( (int) $data['width'] === $w && (int) $data['height'] === $h ) {
				return path_join( dirname( $full ), $data['file'] );
			}
		}
		$src = wp_get_attachment_image_src( $id, [ $w, $h ] );
		return $src ? $src[0] : $full;
	}

	/**
	 * Settings of any shape: a string that is only an id placeholder becomes a number.
	 *
	 * @param mixed $value value.
	 * @return mixed
	 */
	public function value( $value ) {
		if ( is_array( $value ) ) {
			return array_map( [ $this, 'value' ], $value );
		}
		if ( ! is_string( $value ) ) {
			return $value;
		}
		if ( preg_match( '/^\{\{(media|post|term|menu)-id:(\d+)\}\}$/', $value, $m ) ) {
			return $this->id( $m[1], (int) $m[2] );
		}
		return $this->string( $value );
	}
}
