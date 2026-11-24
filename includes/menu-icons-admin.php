<?php
/**
 * Menu item icons in Appearance > Menus: the icon fields of each item, their preview, saving.
 * Admin only, loaded by menu-icons.php while the feature is on.
 *
 * @package varz-builder
 */

defined( 'ABSPATH' ) || exit;

/* ---------- Appearance > Menus: the fields ---------- */

add_action(
	'wp_nav_menu_item_custom_fields',
	function ( $item_id, $item ) {
		$icon = varz_builder_menu_item_icon( $item_id );
		$only = (bool) get_post_meta( $item_id, '_varz_menu_icon_only', true );
		?>
		<div class="field-varz-menu-icon description description-wide" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0;">
			<label for="varz-menu-icon-<?php echo esc_attr( $item_id ); ?>" style="flex-basis:100%;"><?php esc_html_e( 'Icon', 'varz-builder' ); ?></label>
			<span class="varz-menu-icon-preview" aria-hidden="true" style="display:inline-flex;width:28px;height:28px;align-items:center;justify-content:center;border:1px solid #c3c4c7;border-radius:4px;"><?php echo wp_kses( varz_builder_icon_svg( $icon, 18 ), varz_builder_svg_allowed_html() ); ?></span>
			<select id="varz-menu-icon-<?php echo esc_attr( $item_id ); ?>" name="varz_menu_icon[<?php echo esc_attr( $item_id ); ?>]" class="varz-menu-icon-select">
				<option value=""><?php esc_html_e( 'No icon', 'varz-builder' ); ?></option>
				<?php foreach ( varz_builder_icon_labels() as $name => $label ) : ?>
					<option value="<?php echo esc_attr( $name ); ?>" <?php selected( $icon, $name ); ?>><?php echo esc_html( $label ); ?></option>
				<?php endforeach; ?>
			</select>
			<label style="flex-basis:100%;">
				<input type="checkbox" name="varz_menu_icon_only[<?php echo esc_attr( $item_id ); ?>]" value="1" <?php checked( $only ); ?>>
				<?php esc_html_e( 'Icon only - the title is kept for screen readers', 'varz-builder' ); ?>
			</label>
		</div>
		<?php
	},
	10,
	2
);

// the preview next to the select follows the choice (assets/js/menu-icons-admin.js)
add_action(
	'admin_enqueue_scripts',
	function ( $hook ) {
		if ( 'nav-menus.php' !== $hook ) {
			return;
		}
		$svgs = [];
		foreach ( array_keys( varz_builder_icon_shapes() ) as $name ) {
			$svgs[ $name ] = varz_builder_icon_svg( $name, 18 );
		}
		wp_enqueue_script( 'varz-builder-menu-icons-admin', VARZ_BUILDER_URL . 'assets/js/menu-icons-admin.js', [], VARZ_BUILDER_VERSION, true );
		wp_localize_script( 'varz-builder-menu-icons-admin', 'varzBuilderMenuIcons', [ 'icons' => $svgs ] );
	}
);

// saved with the menu: the Menus screen's own nonce (update-nav_menu) and the menu capability, checked here too
add_action(
	'wp_update_nav_menu_item',
	function ( $menu_id, $item_id ) {
		$nonce = isset( $_POST['update-nav-menu-nonce'] ) ? sanitize_text_field( wp_unslash( $_POST['update-nav-menu-nonce'] ) ) : '';
		if ( ! $nonce || ! wp_verify_nonce( $nonce, 'update-nav_menu' ) || ! current_user_can( 'edit_theme_options' ) ) {
			return;
		}
		if ( ! isset( $_POST['varz_menu_icon'] ) || ! is_array( $_POST['varz_menu_icon'] ) ) {
			return;
		}
		if ( ! array_key_exists( $item_id, $_POST['varz_menu_icon'] ) ) {
			return;
		}
		$icon = sanitize_key( wp_unslash( $_POST['varz_menu_icon'][ $item_id ] ) );
		$only = ! empty( $_POST['varz_menu_icon_only'][ $item_id ] );
		if ( isset( varz_builder_icon_shapes()[ $icon ] ) ) {
			update_post_meta( $item_id, '_varz_menu_icon', $icon );
		} else {
			delete_post_meta( $item_id, '_varz_menu_icon' );
		}
		if ( $only && $icon ) {
			update_post_meta( $item_id, '_varz_menu_icon_only', 1 );
		} else {
			delete_post_meta( $item_id, '_varz_menu_icon_only' );
		}
	},
	10,
	2
);
