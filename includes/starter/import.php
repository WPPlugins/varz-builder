<?php
/**
 * Starter sites: import a package (export.php) step by step - each REST request does one batch, the wizard
 * (assets/js/starter-sites.js) repeats it until the import is done:
 *
 *   media -> terms -> posts -> parents -> resolve (content, meta, links) -> menus -> widgets -> customizer
 *   -> options -> finish
 *
 * Every new item gets an id, the old -> new map turns the package's placeholders into them (tokens.php). The
 * import adds content next to the site's own; what it replaces (Customizer settings, widgets, menu locations,
 * options) is saved first, so "undo" removes what the import added and restores the rest.
 *
 * State: option varz_builder_starter_import (not autoloaded). Package files: uploads/varz-starter/{run}/ until
 * the import is done.
 */

defined( 'ABSPATH' ) || exit;

const VARZ_BUILDER_STARTER_STATE = 'varz_builder_starter_import';

// the import before the one being prepared - removed first (undo) or released (kept as the site's own content)
const VARZ_BUILDER_STARTER_PREVIOUS = 'varz_builder_starter_previous';

/**
 * Who may import, export and undo: administrators who may post unfiltered HTML (packages carry markup).
 */
function varz_builder_starter_can(): bool {
	return current_user_can( 'manage_options' ) && current_user_can( 'unfiltered_html' );
}

function varz_builder_starter_state(): array {
	$state = get_option( VARZ_BUILDER_STARTER_STATE );
	return is_array( $state ) ? $state : [];
}

function varz_builder_starter_save_state( array $state ): void {
	update_option( VARZ_BUILDER_STARTER_STATE, $state, false );
}

/**
 * The starter sites listed on cdn.varz.dev/demos: index.json { starters: [ { slug, title, description, screenshot,
 * package (zip url), preview, plugins, tags, variants? } ] }, cached for an hour. variants: the same demo built
 * differently - [ { label ("WordPress blocks", "VARZ Builder"), package, preview } ]; the card offers a switch.
 */
function varz_builder_starter_index(): array {
	$cached = get_transient( 'varz_builder_starter_index' );
	if ( is_array( $cached ) ) {
		return $cached;
	}
	$response = wp_safe_remote_get( apply_filters( 'varz_builder_starter_index_url', 'https://cdn.varz.dev/demos/index.json' ), [ 'timeout' => 10 ] );
	$data     = json_decode( (string) wp_remote_retrieve_body( $response ), true );
	$list     = [];
	foreach ( (array) ( $data['starters'] ?? [] ) as $item ) {
		$variants = [];
		foreach ( (array) ( $item['variants'] ?? [] ) as $variant ) {
			if ( is_array( $variant ) && ! empty( $variant['package'] ) && wp_http_validate_url( $variant['package'] ) ) {
				$variants[] = [
					'label'   => sanitize_text_field( $variant['label'] ?? '' ),
					'package' => esc_url_raw( $variant['package'] ),
					'preview' => esc_url_raw( $variant['preview'] ?? '' ),
				];
			}
		}
		if ( ! is_array( $item ) || empty( $item['slug'] ) || ( ! $variants && ( empty( $item['package'] ) || ! wp_http_validate_url( $item['package'] ) ) ) ) {
			continue;
		}
		$item['package'] = $variants ? $variants[0]['package'] : $item['package'];
		$list[] = [
			'slug'        => sanitize_key( $item['slug'] ),
			'title'       => sanitize_text_field( $item['title'] ?? $item['slug'] ),
			'description' => sanitize_text_field( $item['description'] ?? '' ),
			'screenshot'  => esc_url_raw( $item['screenshot'] ?? '' ),
			'preview'     => esc_url_raw( $item['preview'] ?? '' ),
			'package'     => esc_url_raw( $item['package'] ),
			'plugins'     => array_map( 'sanitize_key', (array) ( $item['plugins'] ?? [] ) ),
			'tags'        => array_map( 'sanitize_text_field', (array) ( $item['tags'] ?? [] ) ),
			'variants'    => $variants,
		];
	}
	set_transient( 'varz_builder_starter_index', $list, is_wp_error( $response ) ? 5 * MINUTE_IN_SECONDS : HOUR_IN_SECONDS );
	return $list;
}

/**
 * Plugins a package needs: slug => [ name, file, status (active | installed | missing) ]. Found by their
 * folder (the wordpress.org slug).
 */
function varz_builder_starter_plugins( array $slugs ): array {
	if ( ! function_exists( 'get_plugins' ) ) {
		require_once ABSPATH . 'wp-admin/includes/plugin.php';
	}
	$installed = get_plugins();
	$out       = [];
	foreach ( $slugs as $slug ) {
		$file = '';
		foreach ( array_keys( $installed ) as $candidate ) {
			if ( str_starts_with( $candidate, $slug . '/' ) ) {
				$file = $candidate;
				// the main file is usually named like the folder
				if ( $slug . '/' . $slug . '.php' === $candidate ) {
					break;
				}
			}
		}
		$out[ $slug ] = [
			'name'   => $file ? $installed[ $file ]['Name'] : ( 'woocommerce' === $slug ? 'WooCommerce' : ucwords( str_replace( '-', ' ', $slug ) ) ),
			'file'   => $file,
			'status' => $file ? ( is_plugin_active( $file ) ? 'active' : 'installed' ) : 'missing',
		];
	}
	return $out;
}

/**
 * Installs (from wordpress.org) and activates a plugin the waiting package needs - only those, only from the
 * plugin directory, with the user's own install / activate rights.
 *
 * @return array|WP_Error the package's plugins with their new status.
 */
function varz_builder_starter_install_plugin( string $slug ) {
	$state = varz_builder_starter_state();
	if ( 'ready' !== ( $state['status'] ?? '' ) || ! in_array( $slug, (array) ( $state['plugins'] ?? [] ), true ) ) {
		return new WP_Error( 'varz_starter_plugin', __( 'This plugin is not needed by the starter site being imported.', 'varz-builder' ), [ 'status' => 400 ] );
	}
	$plugin = varz_builder_starter_plugins( [ $slug ] )[ $slug ];
	if ( 'missing' === $plugin['status'] ) {
		if ( ! current_user_can( 'install_plugins' ) ) {
			return new WP_Error( 'varz_starter_plugin', __( 'Sorry, you are not allowed to install plugins on this site.', 'varz-builder' ), [ 'status' => 403 ] );
		}
		require_once ABSPATH . 'wp-admin/includes/plugin-install.php';
		require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/misc.php';
		$api = plugins_api( 'plugin_information', [ 'slug' => $slug, 'fields' => [ 'sections' => false ] ] );
		if ( is_wp_error( $api ) ) {
			return $api;
		}
		$skin     = new WP_Ajax_Upgrader_Skin();
		$upgrader = new Plugin_Upgrader( $skin );
		$result   = $upgrader->install( $api->download_link );
		if ( is_wp_error( $result ) ) {
			return $result;
		}
		if ( is_wp_error( $skin->result ) ) {
			return $skin->result;
		}
		if ( ! $result ) {
			$errors = $skin->get_errors();
			return $errors->has_errors() ? $errors : new WP_Error( 'varz_starter_plugin', __( 'The plugin could not be installed.', 'varz-builder' ) );
		}
		wp_clean_plugins_cache();
		$plugin = varz_builder_starter_plugins( [ $slug ] )[ $slug ];
	}
	if ( 'installed' === $plugin['status'] ) {
		if ( ! current_user_can( 'activate_plugin', $plugin['file'] ) ) {
			return new WP_Error( 'varz_starter_plugin', __( 'Sorry, you are not allowed to activate plugins on this site.', 'varz-builder' ), [ 'status' => 403 ] );
		}
		// this site only (on a multisite too)
		$activated = activate_plugin( $plugin['file'] );
		if ( is_wp_error( $activated ) ) {
			return $activated;
		}
		// the wizard goes on: no redirect to WooCommerce's own setup on the next admin page
		delete_transient( '_wc_activation_redirect' );
	}
	return varz_builder_starter_plugins( (array) $state['plugins'] );
}

/* ---------- prepare: the package into the uploads folder ---------- */

/**
 * Unzips a package (an uploaded zip, or one from the index) and starts a new import state.
 *
 * @param string $zip zip file path.
 * @return array|WP_Error summary for the wizard.
 */
function varz_builder_starter_prepare( string $zip ) {
	$state = varz_builder_starter_state();
	if ( $state ) {
		varz_builder_starter_cleanup( $state );
		// an import (done, unfinished or half undone) waits for the choice on the Choose step; a package that was
		// only waiting goes
		if ( 'ready' !== ( $state['status'] ?? '' ) ) {
			unset( $state['dir'] );
			update_option( VARZ_BUILDER_STARTER_PREVIOUS, $state, false );
		}
		delete_option( VARZ_BUILDER_STARTER_STATE );
	}
	require_once ABSPATH . 'wp-admin/includes/file.php';
	if ( ! WP_Filesystem() ) {
		return new WP_Error( 'varz_starter_fs', __( 'WordPress cannot write files on this server.', 'varz-builder' ) );
	}
	$run = gmdate( 'Ymd-His' ) . '-' . wp_generate_password( 6, false );
	$dir = trailingslashit( wp_get_upload_dir()['basedir'] ) . 'varz-starter/' . $run;
	wp_mkdir_p( $dir );
	// no listing of the folder while it exists
	global $wp_filesystem;
	$wp_filesystem->put_contents( dirname( $dir ) . '/index.php', "<?php\n// Silence is golden.\n", FS_CHMOD_FILE );
	// unpacked outside the uploads folder first: only starter.json and media types the site accepts reach it
	$tmp      = trailingslashit( get_temp_dir() ) . 'varz-starter/' . $run;
	$unzipped = unzip_file( $zip, $tmp );
	if ( ! is_wp_error( $unzipped ) ) {
		varz_builder_starter_keep_allowed( $tmp, $dir );
	}
	varz_builder_starter_rmdir( $tmp );
	if ( is_wp_error( $unzipped ) ) {
		varz_builder_starter_rmdir( $dir );
		return $unzipped;
	}
	$data = wp_json_file_decode( $dir . '/starter.json', [ 'associative' => true ] );
	if ( ! is_array( $data ) || (int) ( $data['format'] ?? 0 ) < 1 ) {
		varz_builder_starter_rmdir( $dir );
		return new WP_Error( 'varz_starter_package', __( 'This is not a starter site package (starter.json is missing or broken).', 'varz-builder' ) );
	}
	if ( (int) $data['format'] > VARZ_BUILDER_STARTER_FORMAT ) {
		varz_builder_starter_rmdir( $dir );
		return new WP_Error( 'varz_starter_format', __( 'This package needs a newer VARZ Builder - update the plugin first.', 'varz-builder' ) );
	}
	$state = [
		'status'  => 'ready',
		'run'     => $run,
		'dir'     => $dir,
		'title'   => sanitize_text_field( $data['title'] ?? '' ),
		'started' => time(),
		'parts'   => [],
		'step'    => 'media',
		'offset'  => 0,
		'map'     => [ 'media' => [], 'post' => [], 'term' => [], 'menu' => [], 'item' => [] ],
		'created' => [ 'media' => [], 'posts' => [], 'terms' => [], 'menus' => [] ],
		'backup'  => [],
		'log'     => [],
		'plugins' => array_map( 'sanitize_key', (array) ( $data['plugins'] ?? [] ) ),
	];
	varz_builder_starter_save_state( $state );
	$types = array_count_values( array_column( (array) ( $data['posts'] ?? [] ), 'type' ) );
	return [
		'title'       => $state['title'],
		'description' => sanitize_text_field( $data['description'] ?? '' ),
		'theme'       => sanitize_key( $data['theme'] ?? '' ),
		// its name for the wizard: as exported, else the installed theme's, else the folder
		'theme_name'  => sanitize_text_field( $data['theme_name'] ?? ( wp_get_theme( sanitize_key( $data['theme'] ?? '' ) )->exists() ? wp_get_theme( sanitize_key( $data['theme'] ) )->get( 'Name' ) : ( $data['theme'] ?? '' ) ) ),
		'theme_match' => ( $data['theme'] ?? '' ) === get_template() || ( $data['theme'] ?? '' ) === get_stylesheet(),
		'plugins'     => varz_builder_starter_plugins( $state['plugins'] ),
		'previous'    => varz_builder_starter_previous_summary(),
		// starter designs of the active theme (the VARZ theme: Customizer > Starter designs) - only for its own demos
		'designs'     => ( $data['theme'] ?? '' ) === get_template() ? array_map(
			fn( $d ) => array_intersect_key( $d, array_flip( [ 'id', 'name', 'description', 'colors', 'font' ] ) ),
			varz_builder_starter_designs()
		) : [],
		'counts'      => [
			'pages'    => $types['page'] ?? 0,
			'posts'    => $types['post'] ?? 0,
			'products' => $types['product'] ?? 0,
			'media'    => count( (array) ( $data['media'] ?? [] ) ),
			'menus'    => count( (array) ( $data['menus'] ?? [] ) ),
			'widgets'  => array_sum( array_map( 'count', (array) ( $data['widgets'] ?? [] ) ) ),
		],
		'parts'       => [
			'content'    => ! empty( $data['posts'] ),
			'menus'      => ! empty( $data['menus'] ),
			'widgets'    => ! empty( $data['widgets'] ),
			'customizer' => ! empty( $data['theme_mods'] ) || ! empty( $data['options'] ),
		],
	];
}

/**
 * Starter designs offered by the active theme (filter varz_builder_starter_designs): { id, name, description,
 * colors, font, values } - values are settings (theme mods) applied after the demo's.
 */
function varz_builder_starter_designs(): array {
	return array_values( array_filter( (array) apply_filters( 'varz_builder_starter_designs', [] ), fn( $d ) => is_array( $d ) && ! empty( $d['id'] ) && isset( $d['values'] ) && is_array( $d['values'] ) ) );
}

/**
 * The import before the one being prepared: { title, date }, or null.
 */
function varz_builder_starter_previous_summary(): ?array {
	$previous = get_option( VARZ_BUILDER_STARTER_PREVIOUS );
	if ( ! is_array( $previous ) ) {
		return null;
	}
	return [
		'title' => (string) ( $previous['title'] ?? '' ),
		'date'  => wp_date( get_option( 'date_format' ), (int) ( $previous['finished'] ?? $previous['started'] ?? time() ) ),
	];
}

/**
 * A package from the starter sites index, downloaded and prepared.
 *
 * @return array|WP_Error
 */
function varz_builder_starter_prepare_remote( string $slug, int $variant = 0 ) {
	$item = current( wp_list_filter( varz_builder_starter_index(), [ 'slug' => $slug ] ) );
	if ( ! $item ) {
		return new WP_Error( 'varz_starter_unknown', __( 'This starter site is not in the list.', 'varz-builder' ) );
	}
	// a variant of the demo (by its place in the list - the address comes from the index, never the request)
	$package = $item['variants'][ $variant ]['package'] ?? $item['package'];
	require_once ABSPATH . 'wp-admin/includes/file.php';
	$zip = download_url( $package, 120 );
	if ( is_wp_error( $zip ) ) {
		return $zip;
	}
	$result = varz_builder_starter_prepare( $zip );
	wp_delete_file( $zip );
	return $result;
}

function varz_builder_starter_rmdir( string $dir ): void {
	global $wp_filesystem;
	require_once ABSPATH . 'wp-admin/includes/file.php';
	if ( ( $wp_filesystem || WP_Filesystem() ) && str_contains( $dir, '/varz-starter/' ) ) {
		$wp_filesystem->delete( $dir, true );
	}
}

/**
 * Moves a package's starter.json and its media/ files of allowed types (as for uploads) from $from to $to.
 */
function varz_builder_starter_keep_allowed( string $from, string $to ): void {
	global $wp_filesystem;
	$from  = realpath( $from );
	$types = get_allowed_mime_types();
	if ( ! $from ) {
		return;
	}
	$files = new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $from, FilesystemIterator::SKIP_DOTS ) );
	foreach ( $files as $file ) {
		if ( ! $file->isFile() || $file->isLink() ) {
			continue;
		}
		$rel = str_replace( DIRECTORY_SEPARATOR, '/', substr( $file->getPathname(), strlen( $from ) + 1 ) );
		$ok  = 'starter.json' === $rel
			|| ( str_starts_with( $rel, 'media/' ) && ! str_contains( $rel, '..' ) && wp_check_filetype( $file->getFilename(), $types )['ext'] );
		if ( $ok ) {
			wp_mkdir_p( dirname( $to . '/' . $rel ) );
			$wp_filesystem->move( $file->getPathname(), $to . '/' . $rel, true );
		}
	}
}

/**
 * A run that never finished: its files go; what it already added stays listed for undo.
 */
function varz_builder_starter_cleanup( array $state ): void {
	if ( ! empty( $state['dir'] ) ) {
		varz_builder_starter_rmdir( $state['dir'] );
	}
}

function varz_builder_starter_package( array $state ): array {
	static $cache = [];
	if ( ! isset( $cache[ $state['run'] ] ) ) {
		$cache[ $state['run'] ] = (array) wp_json_file_decode( $state['dir'] . '/starter.json', [ 'associative' => true ] );
	}
	return $cache[ $state['run'] ];
}

/* ---------- run: one batch per request ---------- */

/**
 * Runs the next batch of the import.
 *
 * @param array $parts chosen on the first request: content, menus, widgets, customizer.
 * @return array|WP_Error { step, done, progress (0-100), log }
 */
function varz_builder_starter_run( array $parts = [], string $design = '' ) {
	$state = varz_builder_starter_state();
	if ( ! in_array( $state['status'] ?? '', [ 'ready', 'running' ], true ) || ! is_dir( $state['dir'] ?? '' ) ) {
		return new WP_Error( 'varz_starter_state', __( 'No import is waiting - choose a starter site again.', 'varz-builder' ) );
	}
	if ( 'ready' === $state['status'] ) {
		// the previous import was not removed: its items stay as the site's own content, no longer undoable
		delete_option( VARZ_BUILDER_STARTER_PREVIOUS );
		$state['parts']  = array_values( array_intersect( $parts, [ 'content', 'menus', 'widgets', 'customizer' ] ) );
		$state['design'] = in_array( $design, array_column( varz_builder_starter_designs(), 'id' ), true ) ? $design : '';
		$state['status'] = 'running';
		// menus point at the imported pages
		if ( ! in_array( 'content', $state['parts'], true ) ) {
			$state['parts'] = array_diff( $state['parts'], [ 'menus' ] );
		}
	}
	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/media.php';
	require_once ABSPATH . 'wp-admin/includes/image.php';
	wp_raise_memory_limit( 'admin' );
	// no notification e-mails, no pings while posts are created
	add_filter( 'pre_option_default_pingback_flag', '__return_zero' );
	wp_defer_term_counting( true );

	$steps   = [ 'media', 'terms', 'posts', 'parents', 'resolve', 'menus', 'widgets', 'customizer', 'options', 'finish' ];
	$package = varz_builder_starter_package( $state );
	$step    = $state['step'];
	$done    = call_user_func_array( 'varz_builder_starter_step_' . $step, [ &$state, $package ] );
	if ( $done ) {
		$next            = array_search( $step, $steps, true ) + 1;
		$state['step']   = $steps[ $next ] ?? 'finish';
		$state['offset'] = 0;
	}
	wp_defer_term_counting( false );
	if ( 'finish' === $step && $done ) {
		$state['status']   = 'done';
		$state['finished'] = time();
		varz_builder_starter_cleanup( $state );
		unset( $state['dir'] );
	}
	varz_builder_starter_save_state( $state );
	// progress: the steps done plus the part done of a step with batches; media weighs most (sizes are made)
	$weights = [ 'media' => 8, 'posts' => 2, 'resolve' => 2 ];
	$lists   = [ 'media' => 'media', 'posts' => 'posts', 'resolve' => 'posts' ];
	$total   = 0;
	$done_w  = 0;
	foreach ( $steps as $name ) {
		$weight = $weights[ $name ] ?? 1;
		if ( $name === $state['step'] && isset( $lists[ $name ] ) ) {
			$done_w += $weight * $state['offset'] / max( 1, count( (array) ( $package[ $lists[ $name ] ] ?? [] ) ) );
		} elseif ( array_search( $name, $steps, true ) < array_search( $state['step'], $steps, true ) ) {
			$done_w += $weight;
		}
		$total += $weight;
	}
	return [
		'step'     => $state['step'],
		'done'     => 'done' === $state['status'],
		'progress' => 'done' === $state['status'] ? 100 : (int) round( 100 * $done_w / $total ),
		'log'      => $state['log'],
	];
}

function varz_builder_starter_has( array $state, string $part ): bool {
	return in_array( $part, $state['parts'], true );
}

function varz_builder_starter_log( array &$state, string $message ): void {
	$state['log'][] = $message;
}

/**
 * Media: each file into the Media Library (sizes made by this site).
 */
function varz_builder_starter_step_media( array &$state, array $package ): bool {
	$items = (array) ( $package['media'] ?? [] );
	$batch = array_slice( $items, $state['offset'], 3 );
	foreach ( $batch as $item ) {
		$file = realpath( $state['dir'] . '/' . $item['file'] );
		if ( ! $file || ! str_starts_with( $file, realpath( $state['dir'] ) . DIRECTORY_SEPARATOR ) ) {
			continue;
		}
		$tmp = wp_tempnam( $file );
		copy( $file, $tmp );
		$name = preg_replace( '/^\d+-/', '', wp_basename( $item['file'] ) );
		$id   = media_handle_sideload(
			[
				'name'     => $name,
				'tmp_name' => $tmp,
			],
			0,
			null,
			[
				'post_title'   => $item['title'] ?? '',
				'post_excerpt' => $item['caption'] ?? '',
				'post_content' => $item['description'] ?? '',
			]
		);
		if ( is_wp_error( $id ) ) {
			wp_delete_file( $tmp );
			/* translators: 1: file name, 2: error */
			varz_builder_starter_log( $state, sprintf( __( 'Skipped %1$s: %2$s', 'varz-builder' ), $name, $id->get_error_message() ) );
			continue;
		}
		if ( ! empty( $item['alt'] ) ) {
			update_post_meta( $id, '_wp_attachment_image_alt', sanitize_text_field( $item['alt'] ) );
		}
		update_post_meta( $id, '_varz_starter', $state['run'] );
		$state['map']['media'][ (int) $item['id'] ] = $id;
		$state['created']['media'][]                = $id;
	}
	$state['offset'] += count( $batch );
	return $state['offset'] >= count( $items );
}

/**
 * Terms: product attributes first, then each term (one with the same slug is used as it is).
 */
function varz_builder_starter_step_terms( array &$state, array $package ): bool {
	if ( ! varz_builder_starter_has( $state, 'content' ) ) {
		return true;
	}
	if ( function_exists( 'wc_create_attribute' ) ) {
		foreach ( (array) ( $package['woocommerce_attributes'] ?? [] ) as $attribute ) {
			$taxonomy = wc_attribute_taxonomy_name( $attribute['name'] );
			if ( ! taxonomy_exists( $taxonomy ) ) {
				$created = wc_create_attribute(
					[
						'name'         => $attribute['label'],
						'slug'         => $attribute['name'],
						'type'         => $attribute['type'],
						'order_by'     => $attribute['orderby'],
						'has_archives' => (bool) $attribute['public'],
					]
				);
				if ( ! is_wp_error( $created ) ) {
					// usable in this request (WooCommerce registers attribute taxonomies on init)
					register_taxonomy( $taxonomy, [ 'product' ], [ 'hierarchical' => false, 'show_ui' => false, 'query_var' => true, 'rewrite' => false ] );
				}
			}
		}
	}
	$resolver = new Varz_Builder_Starter_Resolver( $state['map'] );
	foreach ( (array) ( $package['terms'] ?? [] ) as $term ) {
		if ( ! taxonomy_exists( $term['taxonomy'] ) ) {
			continue;
		}
		$existing = term_exists( $term['slug'], $term['taxonomy'] );
		if ( $existing ) {
			$state['map']['term'][ (int) $term['id'] ] = (int) $existing['term_id'];
			continue;
		}
		$parent = (int) ( $state['map']['term'][ (int) $term['parent'] ] ?? 0 );
		$new    = wp_insert_term(
			$term['name'],
			$term['taxonomy'],
			[
				'slug'        => $term['slug'],
				'description' => $resolver->string( (string) $term['description'] ),
				'parent'      => $parent,
			]
		);
		if ( is_wp_error( $new ) ) {
			continue;
		}
		$id                                        = (int) $new['term_id'];
		$state['map']['term'][ (int) $term['id'] ] = $id;
		$state['created']['terms'][]               = [ $id, $term['taxonomy'] ];
		foreach ( (array) ( $term['meta'] ?? [] ) as $key => $values ) {
			foreach ( (array) $values as $value ) {
				add_term_meta( $id, $key, $resolver->value( $value ) );
			}
		}
	}
	return true;
}

/**
 * Posts: created with the package's content as it is - placeholders are resolved once every post has its id.
 */
function varz_builder_starter_step_posts( array &$state, array $package ): bool {
	if ( ! varz_builder_starter_has( $state, 'content' ) ) {
		return true;
	}
	$items   = (array) ( $package['posts'] ?? [] );
	$batch   = array_slice( $items, $state['offset'], 20 );
	$skipped = [];
	foreach ( $batch as $post ) {
		if ( ! post_type_exists( $post['type'] ) ) {
			$skipped[ $post['type'] ] = true;
			continue;
		}
		$id = wp_insert_post(
			wp_slash(
				[
					'post_type'      => $post['type'],
					'post_title'     => $post['title'],
					'post_name'      => $post['slug'],
					'post_status'    => in_array( $post['status'], [ 'publish', 'private' ], true ) ? $post['status'] : 'publish',
					'post_date'      => $post['date'],
					'post_content'   => '',
					'post_excerpt'   => '',
					'menu_order'     => (int) $post['order'],
					'comment_status' => $post['comments'],
					'meta_input'     => [ '_varz_starter' => $state['run'] ],
				]
			),
			true
		);
		if ( is_wp_error( $id ) ) {
			continue;
		}
		$state['map']['post'][ (int) $post['id'] ] = $id;
		$state['created']['posts'][]               = $id;
		foreach ( (array) ( $post['terms'] ?? [] ) as $taxonomy => $ids ) {
			$new = array_values( array_filter( array_map( fn( $old ) => (int) ( $state['map']['term'][ (int) $old ] ?? 0 ), (array) $ids ) ) );
			if ( $new && taxonomy_exists( $taxonomy ) ) {
				wp_set_object_terms( $id, $new, $taxonomy );
			}
		}
	}
	foreach ( array_keys( $skipped ) as $type ) {
		/* translators: %s: post type */
		varz_builder_starter_log( $state, sprintf( __( 'Skipped content of type "%s" - its plugin is not active.', 'varz-builder' ), $type ) );
	}
	$state['offset'] += count( $batch );
	return $state['offset'] >= count( $items );
}

/**
 * Parents (pages, product variations) - every post has its new id now.
 */
function varz_builder_starter_step_parents( array &$state, array $package ): bool {
	if ( ! varz_builder_starter_has( $state, 'content' ) ) {
		return true;
	}
	foreach ( (array) ( $package['posts'] ?? [] ) as $post ) {
		$id     = (int) ( $state['map']['post'][ (int) $post['id'] ] ?? 0 );
		$parent = (int) ( $state['map']['post'][ (int) $post['parent'] ] ?? 0 );
		if ( $id && $parent ) {
			wp_update_post( [ 'ID' => $id, 'post_parent' => $parent ] );
		}
	}
	return true;
}

/**
 * Content, excerpt and meta with the placeholders resolved (links use the final permalinks).
 */
function varz_builder_starter_step_resolve( array &$state, array $package ): bool {
	if ( ! varz_builder_starter_has( $state, 'content' ) ) {
		return true;
	}
	$items    = (array) ( $package['posts'] ?? [] );
	$batch    = array_slice( $items, $state['offset'], 15 );
	$resolver = new Varz_Builder_Starter_Resolver( $state['map'] );
	foreach ( $batch as $post ) {
		$id = (int) ( $state['map']['post'][ (int) $post['id'] ] ?? 0 );
		if ( ! $id ) {
			continue;
		}
		foreach ( (array) ( $post['meta'] ?? [] ) as $key => $values ) {
			delete_post_meta( $id, $key );
			foreach ( (array) $values as $value ) {
				add_post_meta( $id, wp_slash( $key ), wp_slash( $resolver->value( $value ) ) );
			}
		}
		wp_update_post(
			wp_slash(
				[
					'ID'           => $id,
					'post_content' => $resolver->string( (string) $post['content'] ),
					'post_excerpt' => $resolver->string( (string) $post['excerpt'] ),
				]
			)
		);
		// WooCommerce: prices of variable products (save), then the product lookup table (on sale, prices, stock -
		// "On sale" lists and price filters read it): save() alone updates it only for props changed in that save,
		// and the meta came in directly
		if ( in_array( $post['type'], [ 'product', 'product_variation' ], true ) && function_exists( 'wc_get_product' ) ) {
			$product = wc_get_product( $id );
			if ( $product ) {
				$product->save();
				$store = WC_Data_Store::load( 'product' );
				if ( is_callable( [ $store, 'refresh_product_lookup_table' ] ) ) {
					$store->refresh_product_lookup_table( $id );
				} else {
					$state['lookup'] = true;
				}
			}
		}
	}
	$state['offset'] += count( $batch );
	return $state['offset'] >= count( $items );
}

/**
 * Menus with their items (new names when the site has a menu with the same name), then the menu locations.
 */
function varz_builder_starter_step_menus( array &$state, array $package ): bool {
	if ( ! varz_builder_starter_has( $state, 'menus' ) || empty( $package['menus'] ) ) {
		return true;
	}
	$resolver = new Varz_Builder_Starter_Resolver( $state['map'] );
	foreach ( (array) $package['menus'] as $menu ) {
		$name = $menu['name'];
		for ( $i = 2; wp_get_nav_menu_object( $name ); $i++ ) {
			$name = $menu['name'] . ' ' . $i;
		}
		$menu_id = wp_create_nav_menu( $name );
		if ( is_wp_error( $menu_id ) ) {
			continue;
		}
		$state['map']['menu'][ (int) $menu['id'] ] = $menu_id;
		$state['created']['menus'][]               = $menu_id;
		foreach ( (array) $menu['items'] as $item ) {
			$type      = $item['type'];
			$object_id = 'post_type' === $type ? $resolver->id( 'post', (int) $item['object_id'] ) : ( 'taxonomy' === $type ? $resolver->id( 'term', (int) $item['object_id'] ) : 0 );
			if ( 'custom' !== $type && ! $object_id ) {
				continue;
			}
			$new = wp_update_nav_menu_item(
				$menu_id,
				0,
				wp_slash(
					[
						'menu-item-title'       => $item['title'],
						'menu-item-type'        => $type,
						'menu-item-object'      => $item['object'],
						'menu-item-object-id'   => $object_id,
						'menu-item-url'         => $resolver->string( (string) $item['url'] ),
						'menu-item-parent-id'   => (int) ( $state['map']['item'][ (int) $item['parent'] ] ?? 0 ),
						'menu-item-position'    => (int) $item['order'],
						'menu-item-target'      => $item['target'],
						'menu-item-attr-title'  => $item['attr_title'],
						'menu-item-description' => $item['description'],
						'menu-item-classes'     => $item['classes'],
						'menu-item-xfn'         => $item['xfn'],
						'menu-item-status'      => 'publish',
					]
				)
			);
			if ( is_wp_error( $new ) ) {
				continue;
			}
			$state['map']['item'][ (int) $item['id'] ] = $new;
			foreach ( (array) ( $item['meta'] ?? [] ) as $key => $values ) {
				foreach ( (array) $values as $value ) {
					add_post_meta( $new, wp_slash( $key ), wp_slash( $resolver->value( $value ) ) );
				}
			}
		}
	}
	$locations                               = get_nav_menu_locations();
	$state['backup']['nav_menu_locations'] = $locations;
	foreach ( (array) ( $package['menu_locations'] ?? [] ) as $location => $old ) {
		if ( isset( $state['map']['menu'][ (int) $old ] ) ) {
			$locations[ $location ] = $state['map']['menu'][ (int) $old ];
		}
	}
	set_theme_mod( 'nav_menu_locations', $locations );
	return true;
}

/**
 * Widgets: the package's widget areas get its widgets, their own widgets move to Inactive widgets.
 */
function varz_builder_starter_step_widgets( array &$state, array $package ): bool {
	if ( ! varz_builder_starter_has( $state, 'widgets' ) || empty( $package['widgets'] ) ) {
		return true;
	}
	$resolver = new Varz_Builder_Starter_Resolver( $state['map'] );
	$sidebars = (array) get_option( 'sidebars_widgets', [] );
	$backup   = [ 'sidebars_widgets' => get_option( 'sidebars_widgets' ) ];
	$options  = [];
	foreach ( (array) $package['widgets'] as $sidebar => $widgets ) {
		$ids = [];
		foreach ( (array) $widgets as $widget ) {
			$base = sanitize_key( $widget['base'] );
			if ( ! isset( $options[ $base ] ) ) {
				$current                         = get_option( 'widget_' . $base, [] );
				$options[ $base ]                = is_array( $current ) ? $current : [];
				$backup[ 'widget_' . $base ]     = $current;
			}
			$numbers                      = array_filter( array_keys( $options[ $base ] ), 'is_int' );
			$number                       = $numbers ? max( $numbers ) + 1 : 2;
			$options[ $base ][ $number ] = $resolver->value( (array) $widget['settings'] );
			$ids[]                        = $base . '-' . $number;
		}
		$sidebars['wp_inactive_widgets'] = array_merge( (array) ( $sidebars['wp_inactive_widgets'] ?? [] ), (array) ( $sidebars[ $sidebar ] ?? [] ) );
		$sidebars[ $sidebar ]            = $ids;
	}
	foreach ( $options as $base => $instances ) {
		$instances['_multiwidget'] = 1;
		update_option( 'widget_' . $base, $instances );
	}
	wp_set_sidebars_widgets( $sidebars );
	$state['backup']['widgets'] = $backup;
	return true;
}

/**
 * Customizer settings and Additional CSS.
 */
function varz_builder_starter_step_customizer( array &$state, array $package ): bool {
	if ( ! varz_builder_starter_has( $state, 'customizer' ) || ! isset( $package['theme_mods'] ) ) {
		return true;
	}
	$resolver                      = new Varz_Builder_Starter_Resolver( $state['map'] );
	$state['backup']['theme_mods'] = get_theme_mods();
	foreach ( (array) $package['theme_mods'] as $key => $value ) {
		set_theme_mod( $key, $resolver->value( $value ) );
	}
	// a starter design chosen in the wizard: its colors, fonts and shapes over the demo's (by id, from the theme)
	foreach ( varz_builder_starter_designs() as $design ) {
		if ( ! empty( $state['design'] ) && $design['id'] === $state['design'] ) {
			foreach ( $design['values'] as $key => $value ) {
				set_theme_mod( sanitize_key( $key ), $value );
			}
		}
	}
	// Additional CSS: undo deletes the post the import made, or puts the previous CSS back
	$css = $resolver->string( (string) ( $package['custom_css'] ?? '' ) );
	if ( '' !== $css || wp_get_custom_css_post() ) {
		$post = wp_get_custom_css_post();
		if ( $post ) {
			$state['backup']['custom_css'] = $post->post_content;
		}
		$updated = wp_update_custom_css_post( $css );
		if ( ! $post && $updated instanceof WP_Post ) {
			$state['created']['posts'][] = $updated->ID;
		}
	}
	return true;
}

/**
 * Options: the front page and the shop pages with the content, the builder's design with the Customizer.
 */
function varz_builder_starter_step_options( array &$state, array $package ): bool {
	$known    = varz_builder_starter_options();
	$resolver = new Varz_Builder_Starter_Resolver( $state['map'] );
	$backup   = [];
	foreach ( (array) ( $package['options'] ?? [] ) as $name => $value ) {
		$kind = $known[ $name ] ?? '';
		// only options the plugin knows; page ids need the content, the rest goes with the Customizer
		if ( ! $kind || ! varz_builder_starter_has( $state, 'value' === $kind || 'media' === $kind ? 'customizer' : 'content' ) ) {
			continue;
		}
		$new = $resolver->value( $value );
		if ( 'post' === $kind && ! $new ) {
			continue;
		}
		$backup[ $name ] = get_option( $name, null );
		update_option( $name, $new );
	}
	$state['backup']['options'] = $backup;
	return true;
}

function varz_builder_starter_step_finish( array &$state, array $package ): bool {
	// WooCommerce before 10.8 (no per-product lookup refresh): its own regeneration of the lookup tables
	if ( ! empty( $state['lookup'] ) && function_exists( 'wc_update_product_lookup_tables' ) && ! wc_update_product_lookup_tables_is_running() ) {
		wc_update_product_lookup_tables();
	}
	// cached product lists ("On sale", featured), after the lookup table is right
	if ( function_exists( 'wc_delete_product_transients' ) ) {
		wc_delete_product_transients();
	}
	delete_option( 'rewrite_rules' );
	return true;
}

/* ---------- undo ---------- */

/**
 * Removes what the last import added and restores what it replaced - one batch per request.
 *
 * @return array|WP_Error { done, progress }
 */
function varz_builder_starter_undo( bool $previous = false ) {
	$option = $previous ? VARZ_BUILDER_STARTER_PREVIOUS : VARZ_BUILDER_STARTER_STATE;
	$state  = get_option( $option );
	if ( ! is_array( $state ) || ! $state ) {
		return new WP_Error( 'varz_starter_state', __( 'There is no import to undo.', 'varz-builder' ) );
	}
	// a package waiting on the Choose step (Cancel): only its files go, the previous import's record comes back
	if ( 'ready' === ( $state['status'] ?? '' ) ) {
		varz_builder_starter_cleanup( $state );
		delete_option( VARZ_BUILDER_STARTER_STATE );
		$waiting = get_option( VARZ_BUILDER_STARTER_PREVIOUS );
		if ( is_array( $waiting ) ) {
			update_option( VARZ_BUILDER_STARTER_STATE, $waiting, false );
			delete_option( VARZ_BUILDER_STARTER_PREVIOUS );
		}
		return [ 'done' => true, 'progress' => 100 ];
	}
	if ( 'undoing' !== ( $state['status'] ?? '' ) ) {
		varz_builder_starter_cleanup( $state );
		$state['status'] = 'undoing';
		$state['total']  = count( $state['created']['posts'] ) + count( $state['created']['media'] ) + 1;
		$backup          = $state['backup'];
		// settings first: they point at the content about to go
		foreach ( (array) ( $backup['options'] ?? [] ) as $name => $value ) {
			null === $value ? delete_option( $name ) : update_option( $name, $value );
		}
		if ( isset( $backup['theme_mods'] ) ) {
			if ( isset( $backup['custom_css'] ) ) {
				wp_update_custom_css_post( (string) $backup['custom_css'] );
			}
			// all settings as they were (custom_css_post_id too - a CSS post the import made is deleted below)
			update_option( 'theme_mods_' . get_option( 'stylesheet' ), $backup['theme_mods'] );
		}
		if ( isset( $backup['nav_menu_locations'] ) ) {
			set_theme_mod( 'nav_menu_locations', $backup['nav_menu_locations'] );
		}
		foreach ( (array) ( $backup['widgets'] ?? [] ) as $name => $value ) {
			false === $value ? delete_option( $name ) : update_option( $name, $value );
		}
		foreach ( $state['created']['menus'] as $menu_id ) {
			wp_delete_nav_menu( $menu_id );
		}
		$state['created']['menus'] = [];
	}
	// posts, then media, then terms
	$batch = array_splice( $state['created']['posts'], 0, 25 );
	foreach ( $batch as $id ) {
		wp_delete_post( $id, true );
	}
	if ( ! $batch ) {
		$batch = array_splice( $state['created']['media'], 0, 10 );
		foreach ( $batch as $id ) {
			wp_delete_attachment( $id, true );
		}
	}
	if ( ! $batch ) {
		foreach ( $state['created']['terms'] as [ $id, $taxonomy ] ) {
			wp_delete_term( $id, $taxonomy );
		}
		delete_option( $option );
		delete_option( 'rewrite_rules' );
		return [ 'done' => true, 'progress' => 100 ];
	}
	update_option( $option, $state, false );
	$left = count( $state['created']['posts'] ) + count( $state['created']['media'] );
	return [ 'done' => false, 'progress' => (int) round( 100 * ( 1 - $left / max( 1, $state['total'] ) ) ) ];
}

/* ---------- REST ---------- */

add_action( 'rest_api_init', function () {
	$can = 'varz_builder_starter_can';
	register_rest_route( 'varz-builder/v1', '/starter/index', [
		'methods'             => WP_REST_Server::READABLE,
		'permission_callback' => $can,
		'callback'            => fn() => rest_ensure_response( varz_builder_starter_index() ),
	] );
	register_rest_route( 'varz-builder/v1', '/starter/prepare', [
		'methods'             => WP_REST_Server::CREATABLE,
		'permission_callback' => $can,
		'args'                => [
			'slug'    => [ 'type' => 'string' ],
			'variant' => [ 'type' => 'integer', 'default' => 0 ],
		],
		'callback'            => function ( WP_REST_Request $request ) {
			$files = $request->get_file_params();
			if ( ! empty( $files['package']['tmp_name'] ) ) {
				$file = $files['package'];
				if ( ! is_uploaded_file( $file['tmp_name'] ) || ! preg_match( '/\.zip$/i', (string) $file['name'] ) ) {
					return new WP_Error( 'varz_starter_upload', __( 'Choose a starter site package (.zip).', 'varz-builder' ), [ 'status' => 400 ] );
				}
				return rest_ensure_response( varz_builder_starter_prepare( $file['tmp_name'] ) );
			}
			return rest_ensure_response( varz_builder_starter_prepare_remote( sanitize_key( (string) $request['slug'] ), max( 0, (int) $request['variant'] ) ) );
		},
	] );
	register_rest_route( 'varz-builder/v1', '/starter/plugin', [
		'methods'             => WP_REST_Server::CREATABLE,
		'permission_callback' => $can,
		'args'                => [ 'slug' => [ 'type' => 'string', 'required' => true ] ],
		'callback'            => fn( WP_REST_Request $request ) => rest_ensure_response( varz_builder_starter_install_plugin( sanitize_key( (string) $request['slug'] ) ) ),
	] );
	register_rest_route( 'varz-builder/v1', '/starter/run', [
		'methods'             => WP_REST_Server::CREATABLE,
		'permission_callback' => $can,
		'args'                => [
			'parts'  => [ 'type' => 'array', 'items' => [ 'type' => 'string' ], 'default' => [] ],
			'design' => [ 'type' => 'string', 'default' => '' ],
		],
		'callback'            => fn( WP_REST_Request $request ) => rest_ensure_response( varz_builder_starter_run( (array) $request['parts'], sanitize_key( (string) $request['design'] ) ) ),
	] );
	register_rest_route( 'varz-builder/v1', '/starter/undo', [
		'methods'             => WP_REST_Server::CREATABLE,
		'permission_callback' => $can,
		'args'                => [ 'previous' => [ 'type' => 'boolean', 'default' => false ] ],
		'callback'            => fn( WP_REST_Request $request ) => rest_ensure_response( varz_builder_starter_undo( (bool) $request['previous'] ) ),
	] );
} );
