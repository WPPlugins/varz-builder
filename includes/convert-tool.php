<?php
/**
 * VARZ > Variable names: converts saved content to the form the site uses (VARZ > Settings >
 * Framework) - plain (--p) or prefixed (--vz-p). A preview lists what changes first; converting saves each
 * item with wp_update_post(), so every one gets a revision with its previous content (undo: restore it).
 *
 * Content of every post type (pages, posts, reusable blocks, templates ...) is checked; options (widgets,
 * theme settings) are not.
 */

defined( 'ABSPATH' ) || exit;

const VARZ_BUILDER_CONVERT_BATCH = 200;

add_action( 'admin_menu', function () {
	$hook = add_submenu_page(
		VARZ_BUILDER_MENU,
		__( 'VARZ variable names', 'varz-builder' ),
		__( 'Variable names', 'varz-builder' ),
		'manage_options',
		'varz-builder-convert',
		'varz_builder_convert_page',
		4
	);
	add_action( 'load-' . $hook, 'varz_builder_convert_run' );
} );

/**
 * Items whose content is in the other form than the site's: [ ID => declarations to change ].
 *
 * @param bool $to_prefixed target form.
 * @return array<int, int>
 */
function varz_builder_convert_candidates( bool $to_prefixed ): array {
	$ids  = get_posts(
		[
			'post_type'              => array_values( array_diff( get_post_types(), [ 'revision', 'attachment', 'customize_changeset', 'oembed_cache', 'user_request' ] ) ),
			'post_status'            => array_values( array_diff( get_post_stati(), [ 'trash', 'auto-draft', 'inherit' ] ) ),
			'posts_per_page'         => -1,
			'fields'                 => 'ids',
			'orderby'                => 'ID',
			'order'                  => 'ASC',
			'no_found_rows'          => true,
			'update_post_term_cache' => false,
		]
	);
	$from = $to_prefixed ? 'plain' : 'prefixed';
	$out  = [];
	foreach ( $ids as $id ) {
		$content = (string) get_post_field( 'post_content', (int) $id, 'raw' );
		// VARZ markup only: inline styles with custom properties
		if ( false === strpos( $content, 'style=' ) || false === strpos( $content, '--' ) || varz_builder_varz_form( $content ) !== $from ) {
			continue;
		}
		$count = 0;
		varz_builder_convert_html( $content, $to_prefixed, $count );
		if ( $count ) {
			$out[ (int) $id ] = $count;
		}
	}
	return $out;
}

/**
 * The "Convert" button: converts up to one batch, then back to the page with the result.
 */
function varz_builder_convert_run(): void {
	if ( ! isset( $_POST['varz_builder_convert'] ) ) {
		return;
	}
	check_admin_referer( 'varz_builder_convert' );
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'varz-builder' ) );
	}
	$to_prefixed = varz_builder_prefixed();
	$items       = 0;
	$total       = 0;
	foreach ( array_slice( varz_builder_convert_candidates( $to_prefixed ), 0, VARZ_BUILDER_CONVERT_BATCH, true ) as $id => $expected ) {
		$count   = 0;
		$content = varz_builder_convert_html( (string) get_post_field( 'post_content', $id, 'raw' ), $to_prefixed, $count );
		$result  = wp_update_post(
			[
				'ID'           => $id,
				'post_content' => wp_slash( $content ),
			],
			true
		);
		if ( ! is_wp_error( $result ) ) {
			++$items;
			$total += $count;
		}
	}
	wp_safe_redirect(
		varz_builder_admin_url(
			'varz-builder-convert',
			[
				'converted' => $items,
				'changes'   => $total,
				'_vzbnonce' => wp_create_nonce( 'varz_builder_converted' ),
			]
		)
	);
	exit;
}

function varz_builder_convert_page(): void {
	$to_prefixed = varz_builder_prefixed();
	$items       = varz_builder_convert_candidates( $to_prefixed );
	$form_name   = $to_prefixed ? __( 'prefixed (--vz-p)', 'varz-builder' ) : __( 'plain (--p)', 'varz-builder' );
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'VARZ variable names', 'varz-builder' ); ?></h1>
		<?php
		// the result of the redirect after converting (its nonce)
		$nonce = isset( $_GET['_vzbnonce'] ) ? sanitize_text_field( wp_unslash( $_GET['_vzbnonce'] ) ) : '';
		if ( isset( $_GET['converted'] ) && wp_verify_nonce( $nonce, 'varz_builder_converted' ) ) {
			printf(
				'<div class="notice notice-success"><p>%s</p></div>',
				esc_html(
					sprintf(
						/* translators: %d: number of items */
						_n( 'Converted %d item.', 'Converted %d items.', absint( $_GET['converted'] ), 'varz-builder' ),
						absint( $_GET['converted'] )
					) . ' ' . sprintf(
						/* translators: %d: number of declarations */
						_n( '%d declaration changed.', '%d declarations changed.', absint( $_GET['changes'] ?? 0 ), 'varz-builder' ),
						absint( $_GET['changes'] ?? 0 )
					) . ' ' . __( 'Each item has a revision with its previous content.', 'varz-builder' )
				)
			);
		}
		?>
		<p>
			<?php
			printf(
				/* translators: 1: the form (plain / prefixed), 2: link to the settings */
				esc_html__( 'Your site uses %1$s VARZ variable names (%2$s). Content saved in the other form does not get its styles - convert it here.', 'varz-builder' ),
				'<strong>' . esc_html( $form_name ) . '</strong>',
				varz_builder_theme_has_varz()
					? '<a href="' . esc_url( admin_url( 'customize.php?autofocus[section]=varz_wp' ) ) . '">' . esc_html__( 'Customizer > WordPress styles & scripts', 'varz-builder' ) . '</a>'
					: '<a href="' . esc_url( varz_builder_admin_url( 'varz-builder' ) ) . '">' . esc_html__( 'VARZ > Settings > Framework', 'varz-builder' ) . '</a>'
			);
			?>
		</p>
		<?php if ( varz_builder_theme_has_varz() ) : ?>
			<p class="description"><?php esc_html_e( 'With the VARZ theme the form is its choice (Customizer > WordPress styles & scripts) - the theme switches its own markup itself.', 'varz-builder' ); ?></p>
		<?php endif; ?>
		<p class="description"><?php esc_html_e( 'Only VARZ variable names in style attributes change (--p <-> --vz-p, for every breakpoint and state). Values, design tokens like --vz-c-accent and other custom properties stay as they are. Widgets and theme settings are not checked.', 'varz-builder' ); ?></p>

		<?php if ( ! $items ) : ?>
			<p><strong><?php esc_html_e( 'Nothing to convert - all content uses the site\'s form.', 'varz-builder' ); ?></strong></p>
		<?php else : ?>
			<h2>
				<?php
				/* translators: %d: number of items */
				echo esc_html( sprintf( _n( '%d item to convert', '%d items to convert', count( $items ), 'varz-builder' ), count( $items ) ) );
				?>
			</h2>
			<table class="widefat striped" style="max-width:900px;">
				<thead>
					<tr>
						<th scope="col"><?php esc_html_e( 'Title', 'varz-builder' ); ?></th>
						<th scope="col"><?php esc_html_e( 'Type', 'varz-builder' ); ?></th>
						<th scope="col"><?php esc_html_e( 'Status', 'varz-builder' ); ?></th>
						<th scope="col"><?php esc_html_e( 'Declarations', 'varz-builder' ); ?></th>
					</tr>
				</thead>
				<tbody>
					<?php foreach ( $items as $id => $count ) : ?>
						<?php
						$post  = get_post( $id );
						$type  = get_post_type_object( $post->post_type );
						$title = '' !== $post->post_title ? $post->post_title : __( '(no title)', 'varz-builder' );
						$link  = get_edit_post_link( $id );
						?>
						<tr>
							<td><?php echo $link ? '<a href="' . esc_url( $link ) . '">' . esc_html( $title ) . '</a>' : esc_html( $title ); ?></td>
							<td><?php echo esc_html( $type ? $type->labels->singular_name : $post->post_type ); ?></td>
							<td><?php echo esc_html( $post->post_status ); ?></td>
							<td><?php echo esc_html( number_format_i18n( $count ) ); ?></td>
						</tr>
					<?php endforeach; ?>
				</tbody>
			</table>
			<form method="post" style="margin-top:16px;">
				<?php wp_nonce_field( 'varz_builder_convert' ); ?>
				<p>
					<button type="submit" name="varz_builder_convert" value="1" class="button button-primary">
						<?php
						/* translators: %s: the form (plain / prefixed) */
						echo esc_html( sprintf( __( 'Convert to %s', 'varz-builder' ), $form_name ) );
						?>
					</button>
				</p>
				<p class="description">
					<?php
					/* translators: %d: batch size */
					echo esc_html( sprintf( _n( 'Up to %d item per run - run it again for more. Undo: restore the previous revision of an item.', 'Up to %d items per run - run it again for more. Undo: restore the previous revision of an item.', VARZ_BUILDER_CONVERT_BATCH, 'varz-builder' ), VARZ_BUILDER_CONVERT_BATCH ) );
					?>
				</p>
			</form>
		<?php endif; ?>
	</div>
	<?php
}
