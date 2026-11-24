<?php
/**
 * Content helpers.
 *
 * Builder content is stored as plain HTML inside a single core "Custom HTML" block:
 * <!-- wp:html --> ...markup with VARZ inline styles... <!-- /wp:html -->
 * - no post meta, no custom tables: the markup itself is the source of truth;
 * - the block editor still opens the page (as a Custom HTML block);
 * - wpautop is skipped for block content, so the markup is rendered exactly as saved.
 */

defined( 'ABSPATH' ) || exit;

function varz_builder_post_types(): array {
	return (array) apply_filters( 'varz_builder_post_types', varz_builder_access()['post_types'] );
}

function varz_builder_is_supported_post( $post ): bool {
	$post = get_post( $post );
	return $post && in_array( $post->post_type, varz_builder_post_types(), true );
}

/**
 * Builder access: a chosen post type (VARZ > Settings), a chosen role (administrators always)
 * and permission to edit the post. Without unfiltered_html WordPress filters the saved markup -
 * VARZ styles are kept (includes/kses.php), scripts, forms and embeds are removed.
 */
function varz_builder_user_can_edit( $post ): bool {
	$post = get_post( $post );
	return $post
		&& varz_builder_is_supported_post( $post )
		&& current_user_can( 'edit_post', $post->ID )
		&& varz_builder_user_role_allowed();
}

function varz_builder_editor_url( $post ): string {
	$post = get_post( $post );
	return admin_url( 'post.php?post=' . $post->ID . '&action=varz_builder' );
}

/** The builder canvas: the post preview with ?varz_builder_canvas=ID (includes/canvas.php). */
function varz_builder_canvas_url( $post ): string {
	$post = get_post( $post );
	return add_query_arg(
		[
			'varz_builder_canvas' => $post->ID,
			// only the editor's own iframe opens the canvas (includes/canvas.php)
			'_vzbnonce'           => wp_create_nonce( 'varz_builder_canvas_' . $post->ID ),
		],
		get_preview_post_link( $post )
	);
}

/**
 * Returns the single core/html block when the content consists of nothing else, null otherwise.
 */
function varz_builder_get_html_block( string $content ): ?array {
	if ( ! has_blocks( $content ) ) {
		return null;
	}
	$blocks = array_values( array_filter( parse_blocks( $content ), function ( $block ) {
		return $block['blockName'] || '' !== trim( $block['innerHTML'] );
	} ) );
	if ( 1 === count( $blocks ) && 'core/html' === $blocks[0]['blockName'] ) {
		return $blocks[0];
	}
	return null;
}

function varz_builder_is_builder_content( string $content ): bool {
	return null !== varz_builder_get_html_block( $content );
}

/**
 * HTML to load into the builder canvas.
 *
 * Block content: VARZ blocks are static, their markup is the builder markup. Every other block is
 * rendered between marker comments <!--vzb-block:N--> ... <!--/vzb-block:N--> and its source is in
 * 'raw' - left unchanged in the builder, the block comes back as it was (assets/js/convert.js).
 *
 * @return array{html: string, converted: bool, raw: array} converted = true when the content becomes
 *                                                             plain markup (classic content, or blocks
 *                                                             saved as one HTML block).
 */
function varz_builder_get_editable_html( $post ): array {
	$post    = get_post( $post );
	$content = (string) $post->post_content;

	if ( '' === trim( $content ) ) {
		return [ 'html' => '', 'converted' => false, 'raw' => [] ];
	}

	$block = varz_builder_get_html_block( $content );
	if ( $block ) {
		return [ 'html' => trim( $block['innerHTML'], "\n" ), 'converted' => false, 'raw' => [] ];
	}

	if ( has_blocks( $content ) ) {
		$raw  = [];
		$html = varz_builder_render_editable( parse_blocks( $content ), $raw );
		return [ 'html' => trim( $html ), 'converted' => 'html' === varz_builder_save_as() && $raw, 'raw' => $raw ];
	}

	// classic content - rendered to static markup once, shortcodes are kept as text
	return [ 'html' => trim( wpautop( $content ) ), 'converted' => true, 'raw' => [] ];
}

/**
 * Blocks -> builder markup: VARZ blocks and HTML blocks as saved, other blocks rendered and marked.
 *
 * @param array $blocks parsed blocks.
 * @param array $raw    collects N => serialized block.
 */
function varz_builder_render_editable( array $blocks, array &$raw ): string {
	$out = '';
	foreach ( $blocks as $block ) {
		$name = (string) $block['blockName'];
		if ( '' === $name || 'core/html' === $name || 'varz/content' === $name ) {
			$out .= $block['innerHTML'];
			continue;
		}
		if ( 'varz/posts' === $name ) {
			// dynamic: a placeholder with its settings - the builder shows a preview inside (assets/js/editor.js)
			$out .= varz_builder_posts_placeholder( (array) $block['attrs'] );
			continue;
		}
		if ( 0 === strpos( $name, 'varz/' ) ) {
			$i    = 0;
			$html = '';
			foreach ( $block['innerContent'] as $chunk ) {
				$html .= is_string( $chunk ) ? $chunk : varz_builder_render_editable( [ $block['innerBlocks'][ $i++ ] ], $raw );
			}
			// display conditions: on the block's element in the builder (convert.js turns them back)
			if ( ! empty( $block['attrs']['varzShow'] ) ) {
				$html = (string) preg_replace( '/^(\s*<[a-z][a-z0-9-]*)/i', '$1 data-varz-show="' . esc_attr( wp_json_encode( $block['attrs']['varzShow'] ) ) . '"', $html, 1 );
			}
			$out .= $html;
			continue;
		}
		$n         = count( $raw );
		$raw[ $n ] = serialize_block( $block );
		$out      .= '<!--vzb-block:' . $n . '-->' . render_block( $block ) . '<!--/vzb-block:' . $n . '-->';
	}
	return $out;
}

function varz_builder_wrap_html( string $html ): string {
	return "<!-- wp:html -->\n" . trim( $html ) . "\n<!-- /wp:html -->";
}

/**
 * Core revisions screen (compare / restore) for the post, '' when revisions are off or none exist yet.
 * Builder saves go through wp_update_post(), so every save with changes is a regular revision.
 */
function varz_builder_revisions_url( $post ): string {
	$post = get_post( $post );
	if ( ! $post || ! wp_revisions_enabled( $post ) ) {
		return '';
	}
	$latest = wp_get_latest_revision_id_and_total_count( $post );
	if ( is_wp_error( $latest ) || empty( $latest['latest_id'] ) ) {
		return '';
	}
	return admin_url( 'revision.php?revision=' . $latest['latest_id'] );
}

/**
 * Code shown in builder markup stays text: brackets inside <pre> and <code> become &#91; / &#93; before
 * shortcodes run (do_shortcode comes after the blocks render), so a documentation example such as
 * [contact-form] is printed, not run - as the core Code block does. Only VARZ blocks and the HTML block
 * of builder content; other blocks are left as they are.
 */
add_filter( 'render_block', function ( $html, $block ) {
	$name = isset( $block['blockName'] ) ? (string) $block['blockName'] : '';
	if ( false === strpos( $html, '[' ) || false === stripos( $html, '<pre' ) && false === stripos( $html, '<code' ) ) {
		return $html;
	}
	if ( 0 !== strpos( $name, 'varz/' ) ) {
		$post = get_post();
		if ( 'core/html' !== $name || ! $post || ! varz_builder_is_builder_content( (string) $post->post_content ) ) {
			return $html;
		}
	}
	return varz_builder_code_brackets( $html );
}, 10, 2 );

/**
 * Brackets in the text of <pre> and <code> elements as entities (tags and attributes unchanged).
 */
function varz_builder_code_brackets( string $html ): string {
	return preg_replace_callback( '#<(pre|code)\b[^>]*>.*?</\1>#is', function ( $match ) {
		$parts = preg_split( '/(<[^>]*>)/', $match[0], -1, PREG_SPLIT_DELIM_CAPTURE );
		foreach ( $parts as $i => $part ) {
			if ( '' !== $part && '<' !== $part[0] ) {
				$parts[ $i ] = str_replace( [ '[', ']' ], [ '&#91;', '&#93;' ], $part );
			}
		}
		return implode( '', $parts );
	}, $html );
}
