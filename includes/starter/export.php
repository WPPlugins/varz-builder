<?php
/**
 * Starter sites: export this site as a package - a zip with starter.json (no ids: see tokens.php) and the media
 * files it uses (media/). VARZ > Starter sites > Export; admin-post.php?action=varz_builder_starter_export.
 */

defined( 'ABSPATH' ) || exit;

const VARZ_BUILDER_STARTER_FORMAT = 1;

/**
 * Post types an export can include: public ones with an editor or a page, synced patterns; products bring
 * their variations.
 *
 * @return array<string, string> name => label
 */
function varz_builder_starter_post_types(): array {
	$types = [];
	foreach ( get_post_types( [ 'public' => true ], 'objects' ) as $type ) {
		if ( 'attachment' !== $type->name ) {
			$types[ $type->name ] = $type->labels->name;
		}
	}
	$types['wp_block'] = __( 'Patterns', 'varz-builder' );
	return apply_filters( 'varz_builder_starter_post_types', $types );
}

add_action( 'admin_post_varz_builder_starter_export', function () {
	if ( ! current_user_can( 'export' ) || ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'Sorry, you are not allowed to export this site.', 'varz-builder' ), 403 );
	}
	check_admin_referer( 'varz_builder_starter_export' );
	$args = [
		'title'       => sanitize_text_field( wp_unslash( $_POST['title'] ?? '' ) ),
		'description' => sanitize_textarea_field( wp_unslash( $_POST['description'] ?? '' ) ),
		'types'       => array_intersect( array_map( 'sanitize_key', (array) wp_unslash( $_POST['types'] ?? [] ) ), array_keys( varz_builder_starter_post_types() ) ),
		'parts'       => array_intersect( array_map( 'sanitize_key', (array) wp_unslash( $_POST['parts'] ?? [] ) ), [ 'menus', 'widgets', 'customizer', 'options' ] ),
	];
	$zip = varz_builder_starter_export_zip( $args );
	if ( is_wp_error( $zip ) ) {
		wp_die( esc_html( $zip->get_error_message() ) );
	}
	$name = sanitize_file_name( ( '' !== $args['title'] ? sanitize_title( $args['title'] ) : 'starter' ) . '.zip' );
	nocache_headers();
	header( 'Content-Type: application/zip' );
	header( 'Content-Disposition: attachment; filename="' . $name . '"' );
	header( 'Content-Length: ' . filesize( $zip ) );
	readfile( $zip ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_readfile -- streams the export download (WP_Filesystem has no streaming read)
	wp_delete_file( $zip );
	exit;
} );

/**
 * The package: starter.json data.
 *
 * @param array $args title, description, types (post types), parts (menus, widgets, customizer, options).
 * @return array{0: array, 1: Varz_Builder_Starter_Tokens}
 */
function varz_builder_starter_export_data( array $args ): array {
	$types = (array) $args['types'];
	if ( in_array( 'product', $types, true ) && post_type_exists( 'product_variation' ) ) {
		$types[] = 'product_variation';
	}
	$parts = (array) $args['parts'];

	// what is exported: posts, then the terms and menus pointing at them (their ids become placeholders).
	$post_ids = $types ? get_posts(
		[
			'post_type'      => $types,
			'post_status'    => [ 'publish', 'private', 'inherit' ],
			'posts_per_page' => -1,
			'orderby'        => 'ID',
			'order'          => 'ASC',
			'fields'         => 'ids',
		]
	) : [];
	// variations of exported products only
	$post_ids = array_values(
		array_filter(
			array_map( 'intval', $post_ids ),
			fn( $id ) => 'product_variation' !== get_post_type( $id ) || in_array( wp_get_post_parent_id( $id ), $post_ids, true )
		)
	);

	$term_ids = [];
	foreach ( $post_ids as $id ) {
		foreach ( get_object_taxonomies( get_post_type( $id ) ) as $taxonomy ) {
			foreach ( wp_get_object_terms( $id, $taxonomy, [ 'fields' => 'ids' ] ) as $term_id ) {
				$term_ids[ $term_id ] = true;
			}
		}
	}
	$menus = in_array( 'menus', $parts, true ) ? wp_get_nav_menus() : [];
	foreach ( $menus as $menu ) {
		foreach ( (array) wp_get_nav_menu_items( $menu->term_id ) as $item ) {
			if ( 'taxonomy' === $item->type && term_exists( (int) $item->object_id ) ) {
				$term_ids[ (int) $item->object_id ] = true;
			}
		}
	}
	// parents first
	foreach ( array_keys( $term_ids ) as $term_id ) {
		$term = get_term( $term_id );
		if ( $term instanceof WP_Term ) {
			foreach ( get_ancestors( $term_id, $term->taxonomy, 'taxonomy' ) as $parent ) {
				$term_ids[ $parent ] = true;
			}
		}
	}
	$term_ids = array_keys( $term_ids );
	$menu_ids = wp_list_pluck( $menus, 'term_id' );
	$tokens   = new Varz_Builder_Starter_Tokens( $post_ids, $term_ids, $menu_ids );

	$data = [
		'format'      => VARZ_BUILDER_STARTER_FORMAT,
		'title'       => $args['title'],
		'description' => $args['description'],
		'theme'       => get_stylesheet(),
		'theme_name'  => wp_get_theme()->get( 'Name' ),
		'generator'   => 'VARZ Builder ' . VARZ_BUILDER_VERSION,
		'created'     => gmdate( 'c' ),
		'plugins'     => [],
		'terms'       => [],
		'posts'       => [],
	];

	// terms: parents before children
	$terms = array_filter( array_map( 'get_term', $term_ids ), fn( $t ) => $t instanceof WP_Term );
	usort( $terms, fn( $a, $b ) => count( get_ancestors( $a->term_id, $a->taxonomy, 'taxonomy' ) ) <=> count( get_ancestors( $b->term_id, $b->taxonomy, 'taxonomy' ) ) );
	foreach ( $terms as $term ) {
		$meta = [];
		foreach ( get_term_meta( $term->term_id ) as $key => $values ) {
			$meta[ $key ] = array_map( fn( $v ) => $tokens->value( maybe_unserialize( $v ), $key ), $values );
		}
		$data['terms'][] = [
			'id'          => $term->term_id,
			'taxonomy'    => $term->taxonomy,
			'name'        => $term->name,
			'slug'        => $term->slug,
			'description' => $tokens->string( $term->description ),
			'parent'      => $term->parent,
			'meta'        => $meta,
		];
	}
	if ( function_exists( 'wc_get_attribute_taxonomies' ) && in_array( 'product', $types, true ) ) {
		$data['plugins'][]               = 'woocommerce';
		$data['woocommerce_attributes'] = array_values(
			array_map(
				fn( $a ) => [
					'name'    => $a->attribute_name,
					'label'   => $a->attribute_label,
					'type'    => $a->attribute_type,
					'orderby' => $a->attribute_orderby,
					'public'  => (int) $a->attribute_public,
				],
				wc_get_attribute_taxonomies()
			)
		);
	}

	// posts
	$meta_ids = varz_builder_starter_meta_ids();
	foreach ( $post_ids as $id ) {
		$post = get_post( $id );
		$meta = [];
		foreach ( get_post_meta( $id ) as $key => $values ) {
			if ( preg_match( '/^(_edit_lock|_edit_last|_wp_old_slug|_wp_old_date|_wp_trash_meta_\w+|_encloseme|_pingme|_wp_desired_post_slug|_oembed_\w+|_varz_starter)$/', $key ) ) {
				continue;
			}
			$kind         = $meta_ids[ $key ] ?? '';
			$meta[ $key ] = array_map(
				function ( $value ) use ( $tokens, $kind, $key ) {
					$value = maybe_unserialize( $value );
					switch ( $kind ) {
						case 'media':
						case 'post':
							return $tokens->id( $value, $kind );
						case 'media-list':
							return $tokens->ids( $value, 'media', true );
						case 'post-list':
							return $tokens->ids( $value, 'post' );
					}
					return $tokens->value( $value, $key );
				},
				$values
			);
		}
		$terms = [];
		foreach ( get_object_taxonomies( $post->post_type ) as $taxonomy ) {
			$ids = wp_get_object_terms( $id, $taxonomy, [ 'fields' => 'ids' ] );
			if ( $ids && ! is_wp_error( $ids ) ) {
				$terms[ $taxonomy ] = array_map( 'intval', $ids );
			}
		}
		$data['posts'][] = [
			'id'       => $id,
			'type'     => $post->post_type,
			'title'    => $post->post_title,
			'slug'     => $post->post_name,
			'status'   => $post->post_status,
			'date'     => $post->post_date,
			'content'  => $tokens->content( $post->post_content ),
			'excerpt'  => $tokens->string( $post->post_excerpt ),
			'parent'   => $post->post_parent,
			'order'    => $post->menu_order,
			'comments' => $post->comment_status,
			'meta'     => $meta,
			'terms'    => $terms,
		];
	}

	// menus: items to exported posts and terms keep their target, others become links
	if ( $menus ) {
		$data['menus'] = [];
		foreach ( $menus as $menu ) {
			$items = [];
			foreach ( (array) wp_get_nav_menu_items( $menu->term_id ) as $item ) {
				$type   = $item->type;
				$object = (int) $item->object_id;
				$linked = ( 'post_type' === $type && in_array( $object, $post_ids, true ) ) || ( 'taxonomy' === $type && in_array( $object, $term_ids, true ) );
				$meta   = [];
				foreach ( get_post_meta( $item->ID ) as $key => $values ) {
					if ( ! preg_match( '/^(_menu_item_|_edit_|_wp_old_)/', $key ) ) {
						$meta[ $key ] = array_map( fn( $v ) => $tokens->value( maybe_unserialize( $v ), $key ), $values );
					}
				}
				$items[] = [
					'id'          => $item->ID,
					'parent'      => (int) $item->menu_item_parent,
					'order'       => $item->menu_order,
					'title'       => get_post_field( 'post_title', $item->ID, 'raw' ),
					'type'        => $linked || 'custom' === $type ? $type : 'custom',
					'object'      => $linked ? $item->object : 'custom',
					'object_id'   => $linked ? $object : 0,
					'url'         => $tokens->string( $linked ? '' : (string) $item->url ),
					'target'      => $item->target,
					'attr_title'  => $item->attr_title,
					'description' => $item->description,
					'classes'     => implode( ' ', array_filter( (array) $item->classes ) ),
					'xfn'         => $item->xfn,
					'meta'        => $meta,
				];
				if ( ! $linked && 'custom' !== $type && '' === $items[ count( $items ) - 1 ]['title'] ) {
					$items[ count( $items ) - 1 ]['title'] = $item->title;
				}
			}
			$data['menus'][] = [
				'id'    => $menu->term_id,
				'name'  => $menu->name,
				'items' => $items,
			];
		}
		$data['menu_locations'] = array_filter( get_nav_menu_locations(), fn( $id ) => in_array( (int) $id, $menu_ids, true ) );
	}

	// widgets: each area's widgets with their settings
	if ( in_array( 'widgets', $parts, true ) ) {
		$data['widgets'] = [];
		$widget_ids      = varz_builder_starter_widget_ids();
		foreach ( (array) get_option( 'sidebars_widgets', [] ) as $sidebar => $widgets ) {
			if ( 'wp_inactive_widgets' === $sidebar || 'array_version' === $sidebar || ! is_array( $widgets ) ) {
				continue;
			}
			$data['widgets'][ $sidebar ] = [];
			foreach ( $widgets as $widget_id ) {
				if ( ! preg_match( '/^(.+)-(\d+)$/', $widget_id, $m ) ) {
					continue;
				}
				$instances = get_option( 'widget_' . $m[1] );
				$settings  = is_array( $instances ) && isset( $instances[ (int) $m[2] ] ) ? $instances[ (int) $m[2] ] : [];
				foreach ( $settings as $key => $value ) {
					$kind = $widget_ids[ $m[1] ][ $key ] ?? '';
					if ( 'block' === $m[1] && 'content' === $key ) {
						$settings[ $key ] = $tokens->content( (string) $value );
					} elseif ( 'media-list' === $kind ) {
						$settings[ $key ] = $tokens->ids( $value, 'media', ! is_array( $value ) );
					} elseif ( $kind ) {
						$settings[ $key ] = $tokens->id( $value, $kind );
					} else {
						$settings[ $key ] = $tokens->value( $value, $key );
					}
				}
				$data['widgets'][ $sidebar ][] = [
					'base'     => $m[1],
					'settings' => $settings,
				];
			}
		}
	}

	// Customizer: the theme's settings (menu locations and widget areas are above) and Additional CSS
	if ( in_array( 'customizer', $parts, true ) ) {
		$mods = get_theme_mods();
		unset( $mods['nav_menu_locations'], $mods['sidebars_widgets'], $mods['custom_css_post_id'] );
		// caches the theme rebuilds (the VARZ theme's local web fonts)
		foreach ( apply_filters( 'varz_builder_starter_skip_theme_mods', [ 'webfonts_cache' ] ) as $key ) {
			unset( $mods[ $key ] );
		}
		$data['theme_mods'] = [];
		foreach ( (array) $mods as $key => $value ) {
			$data['theme_mods'][ $key ] = $tokens->value( $value, (string) $key );
		}
		$data['custom_css'] = $tokens->string( wp_get_custom_css() );
	}

	// options: front page, pages of the shop, the builder's global design and icons
	if ( in_array( 'options', $parts, true ) ) {
		$data['options'] = [];
		foreach ( varz_builder_starter_options() as $name => $kind ) {
			$value = get_option( $name, null );
			if ( null === $value ) {
				continue;
			}
			$data['options'][ $name ] = 'value' === $kind ? $tokens->value( $value, $name ) : $tokens->id( $value, $kind );
		}
	}

	// media last: everything above added the attachments it uses
	$data['media'] = [];
	foreach ( array_keys( $tokens->media ) as $id ) {
		$file = function_exists( 'wp_get_original_image_path' ) ? wp_get_original_image_path( $id ) : false;
		$file = $file && file_exists( $file ) ? $file : get_attached_file( $id );
		if ( ! $file || ! file_exists( $file ) ) {
			continue;
		}
		$post            = get_post( $id );
		$data['media'][] = [
			'id'          => $id,
			'file'        => 'media/' . $id . '-' . wp_basename( $file ),
			'path'        => $file,
			'title'       => $post->post_title,
			'alt'         => (string) get_post_meta( $id, '_wp_attachment_image_alt', true ),
			'caption'     => $post->post_excerpt,
			'description' => $post->post_content,
		];
	}
	$data['plugins'] = array_values( array_unique( $data['plugins'] ) );
	return [ $data, $tokens ];
}

/**
 * The package as a zip in the temp folder.
 *
 * @param array $args see varz_builder_starter_export_data().
 * @return string|WP_Error zip path.
 */
function varz_builder_starter_export_zip( array $args ) {
	if ( ! class_exists( 'ZipArchive' ) ) {
		return new WP_Error( 'varz_starter_zip', __( 'This server cannot make zip files (the PHP zip extension is missing).', 'varz-builder' ) );
	}
	require_once ABSPATH . 'wp-admin/includes/file.php';
	[ $data ] = varz_builder_starter_export_data( $args );
	$path     = wp_tempnam( 'varz-starter.zip' );
	$zip      = new ZipArchive();
	if ( true !== $zip->open( $path, ZipArchive::OVERWRITE ) ) {
		return new WP_Error( 'varz_starter_zip', __( 'Could not create the zip file.', 'varz-builder' ) );
	}
	foreach ( $data['media'] as &$media ) {
		$zip->addFile( $media['path'], $media['file'] );
		unset( $media['path'] );
	}
	unset( $media );
	$zip->addFromString( 'starter.json', (string) wp_json_encode( $data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) );
	$zip->close();
	return $path;
}
