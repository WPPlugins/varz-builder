<?php
/**
 * "VARZ full width" for classic themes (includes/page-template.php): the theme's header and footer, the content
 * without the theme's content wrappers.
 *
 * One box holds the content: themes whose header opens a flex row (Astra and others) would otherwise lay the
 * page's sections out side by side. Themes that print the title or a sidebar in their header / footer files
 * keep doing so - use the theme's own full-width template there.
 */

defined( 'ABSPATH' ) || exit;

get_header();
echo '<div class="varz-builder-full-width" style="width:100%;flex:1 1 100%;min-width:0;max-width:none;">';
while ( have_posts() ) {
	the_post();
	the_content();
}
echo '</div>';
get_footer();
