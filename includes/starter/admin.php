<?php
/**
 * VARZ > Starter sites: import a starter site (the list on cdn.varz.dev or a package file) with a guided
 * wizard (assets/js/starter-sites.js), undo the last import, export this site as a package.
 */

defined( 'ABSPATH' ) || exit;

add_action( 'admin_menu', function () {
	$hook = add_submenu_page(
		VARZ_BUILDER_MENU,
		__( 'Starter sites', 'varz-builder' ),
		__( 'Starter sites', 'varz-builder' ),
		'manage_options',
		'varz-starter-sites',
		'varz_builder_starter_page',
		1
	);
	add_action( 'admin_print_scripts-' . $hook, function () {
		wp_enqueue_style( 'varz-builder-starter-sites', VARZ_BUILDER_URL . 'assets/css/starter-sites.css', [], VARZ_BUILDER_VERSION );
		wp_enqueue_script( 'varz-builder-starter-sites', VARZ_BUILDER_URL . 'assets/js/starter-sites.js', [ 'wp-api-fetch', 'wp-i18n' ], VARZ_BUILDER_VERSION, true );
		wp_set_script_translations( 'varz-builder-starter-sites', 'varz-builder' );
		$state = varz_builder_starter_state();
		// a package waiting on the Choose step is not an import yet
		$state = 'ready' === ( $state['status'] ?? '' ) ? [] : $state;
		wp_localize_script( 'varz-builder-starter-sites', 'varzStarterSites', [
			'last'      => $state ? [
				'title'  => $state['title'] ?? '',
				'status' => $state['status'] ?? '',
				'date'   => wp_date( get_option( 'date_format' ) . ' ' . get_option( 'time_format' ), (int) ( $state['finished'] ?? $state['started'] ?? time() ) ),
			] : null,
			'home'      => home_url( '/' ),
			'customize' => admin_url( 'customize.php' ),
			'install'   => current_user_can( 'install_plugins' ),
			'activate'  => current_user_can( 'activate_plugins' ),
		] );
	} );
} );

function varz_builder_starter_page(): void {
	// the Export tab: its link carries a nonce
	$nonce = isset( $_GET['_vzbnonce'] ) ? sanitize_text_field( wp_unslash( $_GET['_vzbnonce'] ) ) : '';
	$tab   = isset( $_GET['tab'] ) && 'export' === sanitize_key( $_GET['tab'] ) && wp_verify_nonce( $nonce, 'varz_builder_starter_tab' ) ? 'export' : 'import';
	$url = varz_builder_admin_url( 'varz-starter-sites' );
	?>
	<div class="wrap varz-starters">
		<h1><?php esc_html_e( 'Starter sites', 'varz-builder' ); ?></h1>
		<nav class="nav-tab-wrapper">
			<a href="<?php echo esc_url( $url ); ?>" class="nav-tab<?php echo 'import' === $tab ? ' nav-tab-active' : ''; ?>"><?php esc_html_e( 'Import', 'varz-builder' ); ?></a>
			<a href="<?php echo esc_url( wp_nonce_url( add_query_arg( 'tab', 'export', $url ), 'varz_builder_starter_tab', '_vzbnonce' ) ); ?>" class="nav-tab<?php echo 'export' === $tab ? ' nav-tab-active' : ''; ?>"><?php esc_html_e( 'Export', 'varz-builder' ); ?></a>
		</nav>
		<?php if ( ! varz_builder_starter_can() ) : ?>
			<p><?php esc_html_e( 'Only administrators who may publish unfiltered HTML can import and export starter sites.', 'varz-builder' ); ?></p>
		<?php elseif ( 'import' === $tab ) : ?>
			<p class="varz-starters-intro"><?php esc_html_e( 'A starter site adds ready pages, menus, widgets and design settings to this site. Your own content stays; the settings it replaces are saved, so you can undo the import.', 'varz-builder' ); ?></p>
			<div id="varz-starters-app"><p><?php esc_html_e( 'Loading...', 'varz-builder' ); ?></p></div>
		<?php else : ?>
			<?php varz_builder_starter_export_form(); ?>
		<?php endif; ?>
	</div>
	<?php
}

function varz_builder_starter_export_form(): void {
	$types   = varz_builder_starter_post_types();
	$checked = [ 'page', 'post', 'wp_block', 'product' ];
	?>
	<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" class="varz-starters-export">
		<input type="hidden" name="action" value="varz_builder_starter_export">
		<?php wp_nonce_field( 'varz_builder_starter_export' ); ?>
		<p><?php esc_html_e( 'A package of this site: content, the media it uses, menus, widgets and settings - with every id and link replaced by placeholders, so it imports into any site.', 'varz-builder' ); ?></p>
		<table class="form-table" role="presentation">
			<tr>
				<th scope="row"><label for="varz-starter-title"><?php esc_html_e( 'Name', 'varz-builder' ); ?></label></th>
				<td><input type="text" id="varz-starter-title" name="title" class="regular-text" value="<?php echo esc_attr( get_bloginfo( 'name' ) ); ?>"></td>
			</tr>
			<tr>
				<th scope="row"><label for="varz-starter-description"><?php esc_html_e( 'Description', 'varz-builder' ); ?></label></th>
				<td><textarea id="varz-starter-description" name="description" class="large-text" rows="2"></textarea></td>
			</tr>
			<tr>
				<th scope="row"><?php esc_html_e( 'Content', 'varz-builder' ); ?></th>
				<td>
					<fieldset>
						<legend class="screen-reader-text"><?php esc_html_e( 'Content', 'varz-builder' ); ?></legend>
						<?php foreach ( $types as $name => $label ) : ?>
							<label><input type="checkbox" name="types[]" value="<?php echo esc_attr( $name ); ?>"<?php checked( in_array( $name, $checked, true ) ); ?>> <?php echo esc_html( $label ); ?></label><br>
						<?php endforeach; ?>
					</fieldset>
					<p class="description"><?php esc_html_e( 'Published and private items. Only the media they use is included.', 'varz-builder' ); ?></p>
				</td>
			</tr>
			<tr>
				<th scope="row"><?php esc_html_e( 'Also include', 'varz-builder' ); ?></th>
				<td>
					<fieldset>
						<legend class="screen-reader-text"><?php esc_html_e( 'Also include', 'varz-builder' ); ?></legend>
						<label><input type="checkbox" name="parts[]" value="menus" checked> <?php esc_html_e( 'Menus and their locations', 'varz-builder' ); ?></label><br>
						<label><input type="checkbox" name="parts[]" value="widgets" checked> <?php esc_html_e( 'Widgets', 'varz-builder' ); ?></label><br>
						<label><input type="checkbox" name="parts[]" value="customizer" checked> <?php esc_html_e( 'Customizer settings and Additional CSS', 'varz-builder' ); ?></label><br>
						<label><input type="checkbox" name="parts[]" value="options" checked> <?php esc_html_e( 'Front page, shop pages, VARZ Builder design and icons', 'varz-builder' ); ?></label>
					</fieldset>
				</td>
			</tr>
		</table>
		<?php submit_button( __( 'Download package', 'varz-builder' ) ); ?>
	</form>
	<?php
}
