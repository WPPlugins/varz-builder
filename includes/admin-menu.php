<?php
/**
 * The VARZ admin menu: Overview, Starter sites, Theme options (the VARZ theme's Customizer, while it is active),
 * Settings, Variable names. Each page registers itself as a submenu of VARZ_BUILDER_MENU.
 */

defined( 'ABSPATH' ) || exit;

const VARZ_BUILDER_MENU = 'varz';

/**
 * A page of the VARZ menu.
 */
function varz_builder_admin_url( string $page, array $args = [] ): string {
	return add_query_arg( array_merge( [ 'page' => $page ], $args ), admin_url( 'admin.php' ) );
}

// before the pages (priority 10) add their submenus
add_action( 'admin_menu', function () {
	// the VARZ logo in one color: V over a lighter A, crossed by "--" (a CSS variable) on a band cut out of both
	// letters (a clip path - the admin color scheme repaints every fill, a mask would not survive svg-painter)
	$icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><clipPath id="vz"><rect width="512" height="225"/><rect y="341" width="512" height="171"/></clipPath></defs>'
		. '<g clip-path="url(#vz)"><path fill="black" fill-opacity=".5" d="M351.5 447.6 256.8 161.4h-3.7l-94.5 286.2H86.2L214.4 84h81.3l128 363.6z"/><path fill="black" d="m131.1 47.6 121.4 355.4h4.9L378.9 47.6H450L293 484h-76.1L59.9 47.6z"/></g>'
		. '<path fill="black" d="M88 247h152v72H88zm182 0h152v72H270z"/></svg>';
	add_menu_page(
		__( 'VARZ', 'varz-builder' ),
		__( 'VARZ', 'varz-builder' ),
		'manage_options',
		VARZ_BUILDER_MENU,
		'varz_builder_overview_page',
		'data:image/svg+xml;base64,' . base64_encode( $icon ),
		59
	);
	add_submenu_page( VARZ_BUILDER_MENU, __( 'VARZ', 'varz-builder' ), __( 'Overview', 'varz-builder' ), 'manage_options', VARZ_BUILDER_MENU, 'varz_builder_overview_page', 0 );
	// the theme's settings live in the Customizer: a link there
	if ( varz_builder_theme_has_varz() ) {
		add_submenu_page( VARZ_BUILDER_MENU, __( 'Theme options', 'varz-builder' ), __( 'Theme options', 'varz-builder' ), 'customize', 'customize.php?return=' . rawurlencode( esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ?? '' ) ) ), '', 2 );
	}
}, 9 );

function varz_builder_overview_page(): void {
	$theme  = varz_builder_theme_has_varz();
	$cards  = [
		[
			__( 'Starter sites', 'varz-builder' ),
			__( 'Import a ready site - pages, menus, widgets and design - or export this one as a package.', 'varz-builder' ),
			varz_builder_admin_url( 'varz-starter-sites' ),
		],
		$theme ? [
			__( 'Theme options', 'varz-builder' ),
			__( 'Colors, fonts, header, footer, layouts and the VARZ framework in the Customizer, with a live preview.', 'varz-builder' ),
			admin_url( 'customize.php' ),
		] : null,
		[
			__( 'Settings', 'varz-builder' ),
			__( 'Who can use the builder and where, menu item icons, custom icons, the framework files.', 'varz-builder' ),
			varz_builder_admin_url( 'varz-builder' ),
		],
		[
			__( 'Variable names', 'varz-builder' ),
			__( 'Convert saved content between plain (--p) and prefixed (--vz-p) VARZ variable names.', 'varz-builder' ),
			varz_builder_admin_url( 'varz-builder-convert' ),
		],
		[
			__( 'Documentation', 'varz-builder' ),
			__( 'VARZ Builder: the editor, elements, styling, forms, display conditions and settings.', 'varz-builder' ),
			'https://varz.dev/wordpress/varz-builder/docs/',
		],
		[
			__( 'VARZ framework', 'varz-builder' ),
			__( 'Every variable, breakpoints, states and components.', 'varz-builder' ),
			'https://varz.dev/',
		],
	];
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'VARZ', 'varz-builder' ); ?></h1>
		<p>
			<?php
			echo esc_html(
				$theme
					/* translators: %s: plugin version */
					? sprintf( __( 'The VARZ theme with VARZ Builder %s.', 'varz-builder' ), VARZ_BUILDER_VERSION )
					/* translators: %s: plugin version */
					: sprintf( __( 'VARZ Builder %s.', 'varz-builder' ), VARZ_BUILDER_VERSION )
			);
			?>
		</p>
		<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;max-width:1100px;margin-top:16px;">
			<?php foreach ( array_filter( $cards ) as [ $title, $text, $url ] ) : ?>
				<div class="card" style="margin:0;max-width:none;">
					<h2 class="title"><a href="<?php echo esc_url( $url ); ?>" style="text-decoration:none;"<?php echo str_starts_with( $url, 'https://' ) ? ' target="_blank" rel="noopener"' : ''; ?>><?php echo esc_html( $title ); ?></a></h2>
					<p><?php echo esc_html( $text ); ?></p>
				</div>
			<?php endforeach; ?>
		</div>
	</div>
	<?php
}
