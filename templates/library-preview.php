<?php
/**
 * The Library previews' document (includes/library.php): the site's head and footer around an empty body,
 * filled by assets/js/library-window.js.
 */

defined( 'ABSPATH' ) || exit;
?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class( 'vzbl-doc' ); ?>>
<div id="vzbl-root"></div>
<?php wp_footer(); ?>
</body>
</html>
