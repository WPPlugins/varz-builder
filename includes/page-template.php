<?php
/**
 * "VARZ full width" page template for themes other than VARZ: the theme's header and footer, the content
 * at the full width (block themes put it in their narrow text column, builder sections set their own widths).
 * Classic themes: theme_page_templates + templates/full-width.php. Block themes: a plugin block template
 * (WordPress 6.7+). The VARZ theme has its own layouts - nothing is added there.
 */

defined( 'ABSPATH' ) || exit;

const VARZ_BUILDER_FULL_WIDTH = 'varz-full-width';

function varz_builder_page_template_needed(): bool {
	return ! varz_builder_theme_has_varz();
}

// block themes
add_action( 'init', function () {
	if ( ! function_exists( 'register_block_template' ) || ! wp_is_block_theme() || ! varz_builder_page_template_needed() ) {
		return;
	}
	register_block_template( 'varz-builder//' . VARZ_BUILDER_FULL_WIDTH, [
		'title'       => __( 'VARZ full width', 'varz-builder' ),
		'description' => __( 'The header and footer of the theme, the content at the full width - for pages made with VARZ Builder.', 'varz-builder' ),
		'post_types'  => varz_builder_post_types(),
		'content'     => '<!-- wp:template-part {"slug":"header","tagName":"header"} /-->'
			. '<!-- wp:group {"tagName":"main","layout":{"type":"default"}} --><main class="wp-block-group">'
			. '<!-- wp:post-content {"layout":{"type":"default"}} /-->'
			. '</main><!-- /wp:group -->'
			. '<!-- wp:template-part {"slug":"footer","tagName":"footer"} /-->',
	] );
} );

// classic themes
add_action( 'init', function () {
	if ( wp_is_block_theme() || ! varz_builder_page_template_needed() ) {
		return;
	}
	foreach ( varz_builder_post_types() as $type ) {
		add_filter( "theme_{$type}_templates", function ( $templates ) {
			$templates[ VARZ_BUILDER_FULL_WIDTH ] = __( 'VARZ full width', 'varz-builder' );
			return $templates;
		} );
	}
	add_filter( 'template_include', function ( $template ) {
		return is_singular() && VARZ_BUILDER_FULL_WIDTH === get_page_template_slug() ? VARZ_BUILDER_DIR . 'templates/full-width.php' : $template;
	} );
}, 20 );
