<?php
/**
 * VARZ > Settings: who can use the builder and the VARZ blocks (post types, roles).
 * Admin screens only - the access rules themselves are in settings.php.
 */

defined( 'ABSPATH' ) || exit;

add_action( 'admin_menu', function () {
	add_submenu_page(
		VARZ_BUILDER_MENU,
		__( 'VARZ Builder settings', 'varz-builder' ),
		__( 'Settings', 'varz-builder' ),
		'manage_options',
		'varz-builder',
		'varz_builder_settings_page',
		3
	);
} );

/**
 * Known post types and roles only.
 */
/**
 * Access settings: known post types and roles only. A part that is not there keeps its default (the stored
 * defaults go through here too); the settings form always sends both parts, so "none ticked" is saved as none.
 */
function varz_builder_sanitize_access( $value ): array {
	$value    = is_array( $value ) ? $value : [];
	$defaults = varz_builder_access_defaults();
	$clean    = fn( $list, $known ) => array_values( array_intersect( array_map( 'sanitize_key', array_filter( (array) $list ) ), $known ) );
	return [
		'post_types' => $clean( $value['post_types'] ?? $defaults['post_types'], array_keys( varz_builder_available_post_types() ) ),
		'roles'      => $clean( $value['roles'] ?? $defaults['roles'], array_keys( wp_roles()->roles ) ),
	];
}

add_action( 'admin_init', function () {
	register_setting( 'varz_builder', 'varz_builder_access', [
		'type'              => 'array',
		'sanitize_callback' => 'varz_builder_sanitize_access',
		'default'           => varz_builder_access_defaults(),
	] );
	register_setting( 'varz_builder', 'varz_builder_menu_icons', [
		'type'              => 'boolean',
		'sanitize_callback' => 'rest_sanitize_boolean',
		'default'           => false,
	] );
	register_setting( 'varz_builder', 'varz_builder_framework', [
		'type'              => 'array',
		'sanitize_callback' => 'varz_builder_sanitize_framework',
		'default'           => [],
	] );
	register_setting( 'varz_builder', 'varz_builder_menu_icon_style', [
		'type'              => 'array',
		'sanitize_callback' => 'varz_builder_sanitize_menu_icon_style',
		'default'           => [],
	] );
	register_setting( 'varz_builder', 'varz_builder_custom_icons', [
		'type'              => 'array',
		'sanitize_callback' => function ( $rows ) {
			require_once VARZ_BUILDER_DIR . 'includes/icons.php';
			return varz_builder_sanitize_custom_icons( $rows );
		},
		'default'           => [],
	] );
	register_setting( 'varz_builder', 'varz_builder_forms', [
		'type'              => 'array',
		'sanitize_callback' => 'varz_builder_sanitize_forms',
		'default'           => [],
	] );
	register_setting( 'varz_builder', 'varz_builder_cleanup', [
		'type'              => 'array',
		'sanitize_callback' => 'varz_builder_sanitize_cleanup',
		'default'           => [],
	] );
	register_setting( 'varz_builder', 'varz_builder_save_as', [
		'type'              => 'string',
		'sanitize_callback' => function ( $value ) {
			return 'html' === $value ? 'html' : 'blocks';
		},
		'default'           => 'blocks',
	] );
	// settings never saved: stored once with their defaults, autoloaded - page views then read them with the
	// other options instead of a database query each (a missing option is looked up on every request).
	foreach ( get_registered_settings() as $name => $setting ) {
		if ( 'varz_builder' === $setting['group'] && false !== $setting['default'] && false === get_option( $name, false ) ) {
			add_option( $name, $setting['default'], '', true );
		}
	}
} );

add_filter( 'plugin_action_links_' . plugin_basename( VARZ_BUILDER_FILE ), function ( array $links ): array {
	array_unshift( $links, '<a href="' . esc_url( varz_builder_admin_url( 'varz-builder' ) ) . '">' . esc_html__( 'Settings', 'varz-builder' ) . '</a>' );
	return $links;
} );

function varz_builder_settings_page(): void {
	$access = varz_builder_access();
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'VARZ Builder settings', 'varz-builder' ); ?></h1>
		<?php settings_errors(); // outside the Settings menu WordPress does not print "Settings saved." itself ?>
		<form method="post" action="options.php">
			<?php settings_fields( 'varz_builder' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><?php esc_html_e( 'Post types', 'varz-builder' ); ?></th>
					<td>
						<fieldset>
							<legend class="screen-reader-text"><?php esc_html_e( 'Post types', 'varz-builder' ); ?></legend>
							<input type="hidden" name="varz_builder_access[post_types][]" value="">
							<?php foreach ( varz_builder_available_post_types() as $type => $label ) : ?>
								<label style="display:block;margin-bottom:6px;">
									<input type="checkbox" name="varz_builder_access[post_types][]" value="<?php echo esc_attr( $type ); ?>" <?php checked( in_array( $type, $access['post_types'], true ) ); ?>>
									<?php echo esc_html( $label ); ?> <code><?php echo esc_html( $type ); ?></code>
								</label>
							<?php endforeach; ?>
							<p class="description"><?php esc_html_e( '"Edit with VARZ" (whole page) and the "VARZ content" block are available for these post types.', 'varz-builder' ); ?></p>
						</fieldset>
					</td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'User roles', 'varz-builder' ); ?></th>
					<td>
						<fieldset>
							<legend class="screen-reader-text"><?php esc_html_e( 'User roles', 'varz-builder' ); ?></legend>
							<input type="hidden" name="varz_builder_access[roles][]" value="">
							<?php foreach ( wp_roles()->roles as $role => $data ) : ?>
								<label style="display:block;margin-bottom:6px;">
									<input type="checkbox" name="varz_builder_access[roles][]" value="<?php echo esc_attr( $role ); ?>" <?php checked( 'administrator' === $role || in_array( $role, $access['roles'], true ) ); ?> <?php disabled( 'administrator' === $role ); ?>>
									<?php echo esc_html( translate_user_role( $data['name'] ) ); ?>
								</label>
							<?php endforeach; ?>
							<p class="description">
								<?php esc_html_e( 'Administrators can always use the builder. Other roles also need permission to edit the post itself.', 'varz-builder' ); ?><br>
								<?php esc_html_e( 'Users who are not allowed to add unfiltered HTML (WordPress security): their content is filtered when saved - VARZ styles stay, scripts, forms and embeds are removed.', 'varz-builder' ); ?>
							</p>
						</fieldset>
					</td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Save builder pages as', 'varz-builder' ); ?></th>
					<td>
						<fieldset>
							<legend class="screen-reader-text"><?php esc_html_e( 'Save builder pages as', 'varz-builder' ); ?></legend>
							<label style="display:block;margin-bottom:6px;">
								<input type="radio" name="varz_builder_save_as" value="blocks" <?php checked( 'blocks', varz_builder_save_as() ); ?>>
								<?php esc_html_e( 'VARZ blocks - the page can be edited in the block editor too', 'varz-builder' ); ?>
							</label>
							<label style="display:block;margin-bottom:6px;">
								<input type="radio" name="varz_builder_save_as" value="html" <?php checked( 'html', varz_builder_save_as() ); ?>>
								<?php esc_html_e( 'One Custom HTML block', 'varz-builder' ); ?>
							</label>
							<p class="description"><?php esc_html_e( 'Both keep the markup exactly as built. With VARZ blocks, parts without a matching block stay in "VARZ content" blocks, and blocks added in the block editor are kept as they are unless you change them in the builder.', 'varz-builder' ); ?></p>
						</fieldset>
					</td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Framework', 'varz-builder' ); ?></th>
					<td><?php varz_builder_framework_field(); ?></td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Menu item icons', 'varz-builder' ); ?></th>
					<td>
						<label>
							<input type="checkbox" name="varz_builder_menu_icons" value="1" <?php checked( varz_builder_menu_icons_enabled() ); ?>>
							<?php esc_html_e( 'Let menu items have an icon', 'varz-builder' ); ?>
						</label>
						<p class="description">
							<?php
							printf(
								/* translators: %s: link to Appearance > Menus */
								esc_html__( 'Choose the icons in %s - each item gets an icon list and an "Icon only" option. Icons show in every menu of the site.', 'varz-builder' ),
								'<a href="' . esc_url( admin_url( 'nav-menus.php' ) ) . '">' . esc_html__( 'Appearance > Menus', 'varz-builder' ) . '</a>'
							);
							?>
						</p>
						<?php varz_builder_menu_icon_style_field(); ?>
						<?php varz_builder_custom_icons_field(); ?>
					</td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Forms', 'varz-builder' ); ?></th>
					<td><?php varz_builder_forms_field(); ?></td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Clean up', 'varz-builder' ); ?></th>
					<td><?php varz_builder_cleanup_field(); ?></td>
				</tr>
			</table>
			<?php submit_button(); ?>
		</form>
	</div>
	<?php
}

/**
 * Forms: recipients, subject, messages, demo mode (includes/forms.php sends; forms pick a recipient by key).
 */
function varz_builder_forms_field(): void {
	$f    = varz_builder_forms_settings();
	$rows = array_merge( $f['recipients'], [ [ 'key' => '', 'label' => '', 'emails' => '' ] ] );
	$name = 'varz_builder_forms';
	wp_enqueue_script( 'varz-builder-settings-page', VARZ_BUILDER_URL . 'assets/js/settings-page.js', [], VARZ_BUILDER_VERSION, true );
	?>
	<fieldset style="max-width:760px;" data-varz-rows=".varz-form-recipient" data-varz-next="<?php echo (int) count( $rows ); ?>">
		<p>
			<label for="varz-forms-to"><strong><?php esc_html_e( 'Send messages to', 'varz-builder' ); ?></strong></label><br>
			<input type="text" id="varz-forms-to" class="regular-text" name="<?php echo esc_attr( $name ); ?>[to]" value="<?php echo esc_attr( $f['to'] ); ?>" placeholder="<?php echo esc_attr( get_option( 'admin_email' ) ); ?>">
			<span class="description"><?php esc_html_e( 'One or more addresses, comma separated. Empty: the site\'s admin email.', 'varz-builder' ); ?></span>
		</p>
		<p style="margin-bottom:6px;"><strong><?php esc_html_e( 'More recipients', 'varz-builder' ); ?></strong></p>
		<p class="description" style="margin-bottom:10px;">
			<?php
			printf(
				/* translators: %s: example attribute */
				esc_html__( 'A form sends to one of these when it names its key: %s (VARZ Builder: select the form, Form > Send to). The addresses stay on the server - a visitor cannot send to any other address.', 'varz-builder' ),
				'<code>data-varz-form-to="sales"</code>'
			);
			?>
		</p>
		<div class="varz-form-recipients">
			<?php foreach ( $rows as $i => $row ) : ?>
				<div class="varz-form-recipient" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
					<input type="text" style="flex:0 0 120px;" name="<?php echo esc_attr( $name . '[recipients][' . $i . '][key]' ); ?>" value="<?php echo esc_attr( $row['key'] ); ?>" placeholder="<?php esc_attr_e( 'key, e.g. sales', 'varz-builder' ); ?>" aria-label="<?php esc_attr_e( 'Key', 'varz-builder' ); ?>">
					<input type="text" style="flex:0 0 160px;" name="<?php echo esc_attr( $name . '[recipients][' . $i . '][label]' ); ?>" value="<?php echo esc_attr( $row['label'] ); ?>" placeholder="<?php esc_attr_e( 'Name, e.g. Sales team', 'varz-builder' ); ?>" aria-label="<?php esc_attr_e( 'Name', 'varz-builder' ); ?>">
					<input type="text" style="flex:1 1 220px;" name="<?php echo esc_attr( $name . '[recipients][' . $i . '][emails]' ); ?>" value="<?php echo esc_attr( $row['emails'] ); ?>" placeholder="<?php esc_attr_e( 'sales@example.com, boss@example.com', 'varz-builder' ); ?>" aria-label="<?php esc_attr_e( 'Addresses', 'varz-builder' ); ?>">
				</div>
			<?php endforeach; ?>
		</div>
		<button type="button" class="button varz-form-recipient-add" data-varz-add-row><?php esc_html_e( 'Add recipient', 'varz-builder' ); ?></button>
		<p class="description"><?php esc_html_e( 'To remove a recipient, clear its key or addresses.', 'varz-builder' ); ?></p>
		<p style="margin-top:16px;">
			<label for="varz-forms-subject"><strong><?php esc_html_e( 'Subject', 'varz-builder' ); ?></strong></label><br>
			<input type="text" id="varz-forms-subject" class="regular-text" name="<?php echo esc_attr( $name ); ?>[subject]" value="<?php echo esc_attr( $f['subject'] ); ?>">
			<span class="description"><?php esc_html_e( 'Placeholders: {site}, {form}, {name}, {email}, {page}.', 'varz-builder' ); ?></span>
		</p>
		<p>
			<label for="varz-forms-success"><strong><?php esc_html_e( 'Message after sending', 'varz-builder' ); ?></strong></label><br>
			<input type="text" id="varz-forms-success" class="large-text" name="<?php echo esc_attr( $name ); ?>[success]" value="<?php echo esc_attr( $f['success'] ); ?>">
		</p>
		<p>
			<label for="varz-forms-error"><strong><?php esc_html_e( 'Message when sending fails', 'varz-builder' ); ?></strong></label><br>
			<input type="text" id="varz-forms-error" class="large-text" name="<?php echo esc_attr( $name ); ?>[error]" value="<?php echo esc_attr( $f['error'] ); ?>">
			<span class="description"><?php esc_html_e( 'Defaults for forms without their own texts (VARZ Builder: Form > Messages).', 'varz-builder' ); ?></span>
		</p>
		<p>
			<label><input type="checkbox" name="<?php echo esc_attr( $name ); ?>[demo]" value="1"<?php checked( $f['demo'] ); ?>> <?php esc_html_e( 'Demo mode - forms work and show the message after sending, but nothing is sent (demo and staging sites)', 'varz-builder' ); ?></label>
		</p>
	</fieldset>
	<?php
}

/**
 * Custom icons: one row per icon (preview, name, SVG code), an empty row to add one; "Add icon" adds more rows.
 */
function varz_builder_custom_icons_field(): void {
	// the icon set (menu-icons.php loads it only while menu item icons are on)
	require_once VARZ_BUILDER_DIR . 'includes/icons.php';
	$theme_link = function_exists( 'varz_custom_icons' ) ? sprintf(
		/* translators: %s: link to Customizer > Icons */
		esc_html__( 'Your own icons: add them in %s - the VARZ theme and VARZ Builder share that list.', 'varz-builder' ),
		'<a href="' . esc_url( admin_url( 'customize.php?autofocus[section]=varz_icons' ) ) . '">' . esc_html__( 'Customizer > Icons', 'varz-builder' ) . '</a>'
	) : '';
	if ( ! varz_builder_own_icons_list() ) {
		echo '<p class="description" style="margin-top:12px;">' . wp_kses_post( $theme_link ) . '</p>';
		return;
	}
	if ( $theme_link ) {
		echo '<p class="description" style="margin-top:12px;">' . wp_kses_post( $theme_link ) . ' ' . esc_html__( 'The icons below were added here before - they keep working.', 'varz-builder' ) . '</p>';
	}
	$rows     = varz_builder_custom_icons();
	$rows[''] = '';
	$i        = 0;
	?>
	<?php wp_enqueue_script( 'varz-builder-settings-page', VARZ_BUILDER_URL . 'assets/js/settings-page.js', [], VARZ_BUILDER_VERSION, true ); ?>
	<fieldset id="varz-custom-icons" class="varz-custom-icons" style="margin-top:16px;max-width:760px;" data-varz-rows=".varz-custom-icon" data-varz-next="<?php echo (int) ( count( $rows ) ); ?>">
		<legend style="font-weight:600;margin-bottom:6px;"><?php esc_html_e( 'Custom icons', 'varz-builder' ); ?></legend>
		<p class="description" style="margin-bottom:10px;"><?php esc_html_e( 'Paste the SVG code of an icon (e.g. from your designer, an icon site or a brand kit) and give it a name - it is added to the icon list. Only plain shapes are kept: scripts, styles, links, images and text are removed. Outline icons (fill="none") keep their lines, others are filled with the text color. A name of a built-in icon replaces it. To remove an icon, clear its code.', 'varz-builder' ); ?></p>
		<div class="varz-custom-icon-rows">
			<?php foreach ( $rows as $name => $svg ) : ?>
				<div class="varz-custom-icon" style="display:flex;gap:10px;align-items:flex-start;margin-bottom:10px;">
					<span aria-hidden="true" data-varz-preview style="display:inline-flex;flex:0 0 40px;height:40px;align-items:center;justify-content:center;border:1px solid #c3c4c7;border-radius:4px;background:#fff;"><?php echo $svg ? wp_kses( varz_builder_icon_svg( (string) $name, 24 ), varz_builder_svg_allowed_html() ) : ''; ?></span>
					<label style="flex:0 0 160px;">
						<span class="screen-reader-text"><?php esc_html_e( 'Icon name', 'varz-builder' ); ?></span>
						<input type="text" class="widefat" name="varz_builder_custom_icons[<?php echo (int) $i; ?>][name]" value="<?php echo esc_attr( (string) $name ); ?>" placeholder="<?php esc_attr_e( 'Name, e.g. logo', 'varz-builder' ); ?>">
					</label>
					<label style="flex:1;">
						<span class="screen-reader-text"><?php esc_html_e( 'SVG code', 'varz-builder' ); ?></span>
						<textarea class="widefat code" rows="2" name="varz_builder_custom_icons[<?php echo (int) $i; ?>][svg]" placeholder="&lt;svg viewBox=&quot;0 0 24 24&quot;&gt;...&lt;/svg&gt;" spellcheck="false"><?php echo esc_textarea( $svg ); ?></textarea>
					</label>
				</div>
				<?php ++$i; ?>
			<?php endforeach; ?>
		</div>
		<button type="button" class="button varz-custom-icon-add" data-varz-add-row><?php esc_html_e( 'Add icon', 'varz-builder' ); ?></button>
	</fieldset>
	<?php
}

/**
 * Menu icon looks: size, space to the title, position, color.
 */
function varz_builder_menu_icon_style_field(): void {
	$style = varz_builder_menu_icon_style();
	$name  = 'varz_builder_menu_icon_style';
	?>
	<fieldset style="margin-top:16px;display:flex;flex-wrap:wrap;gap:12px 20px;align-items:flex-end;">
		<legend style="font-weight:600;margin-bottom:6px;"><?php esc_html_e( 'Icon look in menus', 'varz-builder' ); ?></legend>
		<label><?php esc_html_e( 'Size (em - times the text size)', 'varz-builder' ); ?><br>
			<input type="number" name="<?php echo esc_attr( $name ); ?>[size]" value="<?php echo esc_attr( (string) $style['size'] ); ?>" min="0.5" max="4" step="0.05" style="width:90px;">
		</label>
		<label><?php esc_html_e( 'Space to the title (em)', 'varz-builder' ); ?><br>
			<input type="number" name="<?php echo esc_attr( $name ); ?>[gap]" value="<?php echo esc_attr( (string) $style['gap'] ); ?>" min="0" max="2" step="0.05" style="width:90px;">
		</label>
		<label><?php esc_html_e( 'Position', 'varz-builder' ); ?><br>
			<select name="<?php echo esc_attr( $name ); ?>[position]">
				<?php foreach ( varz_builder_menu_icon_positions() as $value => $label ) : ?>
					<option value="<?php echo esc_attr( $value ); ?>" <?php selected( $style['position'], $value ); ?>><?php echo esc_html( $label ); ?></option>
				<?php endforeach; ?>
			</select>
		</label>
		<label><?php esc_html_e( 'Background', 'varz-builder' ); ?><br>
			<select name="<?php echo esc_attr( $name ); ?>[badge]">
				<?php foreach ( varz_builder_menu_icon_badges() as $value => $label ) : ?>
					<option value="<?php echo esc_attr( $value ); ?>" <?php selected( $style['badge'], $value ); ?>><?php echo esc_html( $label ); ?></option>
				<?php endforeach; ?>
			</select>
		</label>
		<label><?php esc_html_e( 'Shape', 'varz-builder' ); ?><br>
			<select name="<?php echo esc_attr( $name ); ?>[shape]">
				<?php foreach ( varz_builder_menu_icon_shapes() as $value => $label ) : ?>
					<option value="<?php echo esc_attr( $value ); ?>" <?php selected( $style['shape'], $value ); ?>><?php echo esc_html( $label ); ?></option>
				<?php endforeach; ?>
			</select>
		</label>
		<label><?php esc_html_e( 'Padding (em)', 'varz-builder' ); ?><br>
			<input type="number" name="<?php echo esc_attr( $name ); ?>[pad]" value="<?php echo esc_attr( (string) $style['pad'] ); ?>" min="0" max="1.5" step="0.05" style="width:90px;">
		</label>
		<label><?php esc_html_e( 'Outline width (px)', 'varz-builder' ); ?><br>
			<input type="number" name="<?php echo esc_attr( $name ); ?>[border]" value="<?php echo esc_attr( (string) $style['border'] ); ?>" min="0.5" max="6" step="0.5" style="width:90px;">
		</label>
		<label><?php esc_html_e( 'Color', 'varz-builder' ); ?><br>
			<select name="<?php echo esc_attr( $name ); ?>[color]">
				<?php foreach ( varz_builder_menu_icon_colors() as $value => $label ) : ?>
					<option value="<?php echo esc_attr( $value ); ?>" <?php selected( $style['color'], $value ); ?>><?php echo esc_html( $label ); ?></option>
				<?php endforeach; ?>
			</select>
		</label>
		<label><?php esc_html_e( 'Hover color', 'varz-builder' ); ?><br>
			<select name="<?php echo esc_attr( $name ); ?>[hover]">
				<?php foreach ( varz_builder_menu_icon_hovers() as $value => $label ) : ?>
					<option value="<?php echo esc_attr( $value ); ?>" <?php selected( $style['hover'], $value ); ?>><?php echo esc_html( $label ); ?></option>
				<?php endforeach; ?>
			</select>
		</label>
	</fieldset>
	<?php
}

/**
 * Framework build (the assets manager): reset, variable names, where it loads - one bundled file results.
 */
function varz_builder_framework_field(): void {
	$framework = varz_builder_framework();
	$name      = 'varz_builder_framework';
	$build     = varz_builder_css_build();
	$file      = VARZ_BUILDER_DIR . 'assets/vendor/css/' . $build . '.css';
	$size      = is_readable( $file ) ? size_format( (int) filesize( $file ), 0 ) : '';
	?>
	<fieldset>
		<legend class="screen-reader-text"><?php esc_html_e( 'Framework', 'varz-builder' ); ?></legend>
		<?php if ( varz_builder_theme_has_varz() ) : ?>
			<p class="description" style="margin-bottom:10px;"><?php esc_html_e( 'Your theme loads the VARZ framework itself (its own build) - the choices below apply when you use a theme without the framework. The variable names follow the theme.', 'varz-builder' ); ?></p>
		<?php endif; ?>
		<input type="hidden" name="<?php echo esc_attr( $name ); ?>[reset]" value="0">
		<label style="display:block;margin-bottom:6px;">
			<input type="checkbox" name="<?php echo esc_attr( $name ); ?>[reset]" value="1" <?php checked( $framework['reset'] ); ?>>
			<?php esc_html_e( 'Include the CSS reset (margins, box sizing, form elements ...)', 'varz-builder' ); ?>
		</label>
		<p class="description" style="margin:0 0 10px 24px;"><?php esc_html_e( 'Turn it off when VARZ content shares pages with a theme that has its own base styles - the reset would change how the theme looks.', 'varz-builder' ); ?></p>
		<?php if ( varz_builder_theme_has_varz() ) : ?>
			<input type="hidden" name="<?php echo esc_attr( $name ); ?>[prefix]" value="<?php echo $framework['prefix'] ? '1' : '0'; ?>">
		<?php endif; ?>
		<label style="display:block;margin-bottom:6px;">
			<input type="checkbox" name="<?php echo esc_attr( $name ); ?>[prefix]" value="1" <?php checked( varz_builder_theme_has_varz() ? varz_builder_prefixed() : $framework['prefix'] ); ?> <?php disabled( varz_builder_theme_has_varz() ); ?>>
			<?php esc_html_e( 'Prefixed variable names (--vz-p instead of --p)', 'varz-builder' ); ?>
		</label>
		<p class="description" style="margin:0 0 10px 24px;">
			<?php if ( varz_builder_theme_has_varz() ) : ?>
				<?php
				printf(
					/* translators: %s: link to the theme's Customizer section */
					esc_html__( 'Set by your theme: %s.', 'varz-builder' ),
					'<a href="' . esc_url( admin_url( 'customize.php?autofocus[section]=varz_wp' ) ) . '">' . esc_html__( 'Customizer > WordPress styles & scripts', 'varz-builder' ) . '</a>'
				);
				?>
			<?php endif; ?>
			<?php
			printf(
				/* translators: %s: link to VARZ > Variable names */
				esc_html__( 'For sites where other CSS uses short custom properties like --c or --p too. Content saved before a switch: convert it in %s.', 'varz-builder' ),
				'<a href="' . esc_url( varz_builder_admin_url( 'varz-builder-convert' ) ) . '">' . esc_html__( 'VARZ > Variable names', 'varz-builder' ) . '</a>'
			);
			?>
		</p>
		<p style="margin:12px 0 6px;"><?php esc_html_e( 'Load the framework:', 'varz-builder' ); ?></p>
		<label style="display:block;margin-bottom:6px;">
			<input type="radio" name="<?php echo esc_attr( $name ); ?>[load]" value="content" <?php checked( 'content', $framework['load'] ); ?>>
			<?php esc_html_e( 'Only on pages with VARZ content (builder pages, VARZ blocks)', 'varz-builder' ); ?>
		</label>
		<label style="display:block;margin-bottom:6px;">
			<input type="radio" name="<?php echo esc_attr( $name ); ?>[load]" value="everywhere" <?php checked( 'everywhere', $framework['load'] ); ?>>
			<?php esc_html_e( 'On every page (VARZ markup in menus, widgets, templates ...)', 'varz-builder' ); ?>
		</label>
		<?php if ( varz_builder_menu_icons_enabled() ) : ?>
			<p class="description" style="margin:0 0 6px 24px;"><?php esc_html_e( 'Menu item icons are on - they are in every menu, so the framework loads on every page.', 'varz-builder' ); ?></p>
		<?php endif; ?>
		<p class="description" style="margin-top:10px;">
			<?php
			printf(
				/* translators: 1: file name, 2: file size, 3: number of breakpoints */
				esc_html__( 'File: %1$s (%2$s) - %3$s breakpoints, set in the builder: Global > Framework.', 'varz-builder' ),
				'<code>' . esc_html( $build . '.css' ) . '</code>',
				esc_html( $size ),
				'slim' === varz_builder_settings()['breakpoints'] ? '3' : '5'
			);
			?>
		</p>
	</fieldset>
	<?php
}
