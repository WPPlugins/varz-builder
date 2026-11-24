<?php
/**
 * Shipped VARZ patterns: plain VARZ markup, available in two places -
 * - block editor inserter (category "VARZ library"), wrapped in a "VARZ content" block;
 * - builder Add panel ("Patterns" groups), inserted as markup.
 *
 * One file per pattern in patterns/, returning [ title, description, category, keywords, icon, html ].
 * Themes and plugins add or change patterns with the varz_builder_patterns filter (optional
 * 'block_category' => [ slug, label ]: their own category in the block editor - the VARZ theme's sections).
 */

defined( 'ABSPATH' ) || exit;

/**
 * Token based styles shared with the builder library (assets/js/library.js) - components follow
 * Global > Design tokens, the fallbacks keep them working without varz-tokens.css.
 */
function varz_builder_pattern_styles(): array {
	return [
		'label'  => '--d:var(--vz-label-d, block);--fs:var(--vz-label-fs, 14px);--fw:var(--vz-label-fw, 600);--mbe:var(--vz-label-mbe, 6px);',
		'input'  => '--w:var(--vz-input-w, 100%);--mih:var(--vz-input-mih, 42px);--p:var(--vz-input-p, 8px 12px);--fs:var(--vz-input-fs, 16px);--br:var(--vz-input-br, 4px);--bw:var(--vz-input-bw, 1px);--bs:var(--vz-input-bs, solid);--bc:var(--vz-input-bc, var(--vz-c-border));--bgc:var(--vz-input-bgc, var(--vz-c-light));--c:var(--vz-input-c, var(--vz-c-font));--tr:var(--vz-input-tr, all .2s ease);--foc-bc:var(--vz-input-foc-bc, var(--vz-c-accent));--foc-ol:var(--vz-input-foc-ol, none);--foc-bs:var(--vz-input-foc-bs, 0 0 0 3px rgba(241, 72, 54, .2));',
		'button' => '--d:var(--vz-btn-d, inline-flex);--ai:var(--vz-btn-ai, center);--jc:var(--vz-btn-jc, center);--g:var(--vz-btn-g, 8px);--p:var(--vz-btn-p, 10px 22px);--fs:var(--vz-btn-fs, 16px);--fw:var(--vz-btn-fw, 600);--lh:var(--vz-btn-lh, 1.25);--td:var(--vz-btn-td, none);--br:var(--vz-btn-br, 8px);--bw:var(--vz-btn-bw, 2px);--bs:var(--vz-btn-bs, solid);--bc:var(--vz-btn-bc, var(--vz-c-accent));--bgc:var(--vz-btn-bgc, var(--vz-c-accent));--c:var(--vz-btn-c, var(--vz-c-white));--bsh:var(--vz-btn-bsh, none);--tr:var(--vz-btn-tr, all .2s ease);--hov-bc:var(--vz-btn-hov-bc, var(--vz-c-accent2));--hov-bgc:var(--vz-btn-hov-bgc, var(--vz-c-accent2));--hov-c:var(--vz-btn-hov-c, var(--vz-c-white));--cur:pointer;',
	];
}

/**
 * Contact form markup (includes/forms.php sends it): labels wrap the fields - no ids, so the pattern
 * can be inserted any number of times; a hidden "website" field catches bots.
 */
function varz_builder_contact_form_html(): string {
	$st    = varz_builder_pattern_styles();
	$field = function ( string $label, string $control ) use ( $st ): string {
		return '<label style="--d:block;--mbe:16px;"><span style="' . $st['label'] . '">' . esc_html( $label ) . '</span>' . $control . '</label>';
	};
	return '<form data-varz-form="contact" method="post"'
		. ' data-varz-form-success="' . esc_attr__( 'Thank you! Your message has been sent.', 'varz-builder' ) . '"'
		. ' data-varz-form-error="' . esc_attr__( 'Sorry, the message could not be sent. Please try again later.', 'varz-builder' ) . '"'
		. ' style="--maw:560px;">'
		. $field( __( 'Name', 'varz-builder' ), '<input type="text" name="name" required autocomplete="name" maxlength="200" style="' . $st['input'] . '">' )
		. $field( __( 'Email', 'varz-builder' ), '<input type="email" name="email" required autocomplete="email" maxlength="200" style="' . $st['input'] . '">' )
		. $field( __( 'Message', 'varz-builder' ), '<textarea name="message" rows="5" required maxlength="5000" style="' . $st['input'] . '--mih:120px;"></textarea>' )
		. '<div aria-hidden="true" style="--pos:absolute;--l:-9999px;--w:1px;--h:1px;--of:hidden;"><label>' . esc_html__( 'Leave this field empty', 'varz-builder' ) . '<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>'
		. '<button type="submit" style="' . $st['button'] . '">' . esc_html__( 'Send message', 'varz-builder' ) . '</button>'
		. '<p data-varz-form-status role="status" aria-live="polite" style="--m:12px 0 0;"></p>'
		. '</form>';
}

/**
 * All patterns: slug => [ title, description, category, keywords, icon (builder icon key), html ].
 */
function varz_builder_patterns(): array {
	static $patterns = null;
	if ( null !== $patterns ) {
		return $patterns;
	}
	$patterns = [];
	foreach ( glob( VARZ_BUILDER_DIR . 'patterns/*.php' ) as $file ) {
		$pattern = include $file;
		if ( is_array( $pattern ) && ! empty( $pattern['html'] ) ) {
			$patterns[ 'varz/' . basename( $file, '.php' ) ] = $pattern;
		}
	}
	$patterns = (array) apply_filters( 'varz_builder_patterns', $patterns );
	return $patterns;
}

/**
 * Block editor: patterns insert a "VARZ content" block, editable with the builder.
 * Only for users with builder access (VARZ > Settings); form patterns need unfiltered_html.
 */
add_action( 'init', function () {
	if ( ! varz_builder_user_role_allowed() ) {
		return;
	}
	register_block_pattern_category( 'varz-library', [ 'label' => __( 'VARZ library', 'varz-builder' ) ] );
	foreach ( varz_builder_patterns() as $slug => $pattern ) {
		// forms are stripped from content saved by users without unfiltered_html - not offered to them
		if ( ! empty( $pattern['needs_html'] ) && ! current_user_can( 'unfiltered_html' ) ) {
			continue;
		}
		// a category of their own (e.g. the theme's sections): [ slug, label ]
		$category = 'varz-library';
		if ( ! empty( $pattern['block_category'][0] ) ) {
			$category = $pattern['block_category'][0];
			if ( ! WP_Block_Pattern_Categories_Registry::get_instance()->is_registered( $category ) ) {
				register_block_pattern_category( $category, [ 'label' => $pattern['block_category'][1] ?? $category ] );
			}
		}
		register_block_pattern( $slug, [
			'title'       => $pattern['title'],
			'description' => $pattern['description'] ?? '',
			'categories'  => [ $category ],
			'keywords'    => $pattern['keywords'] ?? [],
			// block editor: the site's form of the names (the builder gets them plain - varz_builder_patterns_for_editor())
			'content'     => "<!-- wp:varz/content -->\n" . varz_builder_site_html( trim( $pattern['html'] ) ) . "\n<!-- /wp:varz/content -->",
		] );
	}
}, 20 );

/**
 * Builder: patterns as Add panel items, grouped by category.
 */
function varz_builder_patterns_for_editor(): array {
	$out = [];
	foreach ( varz_builder_patterns() as $slug => $pattern ) {
		if ( ! empty( $pattern['needs_html'] ) && ! current_user_can( 'unfiltered_html' ) ) {
			continue;
		}
		$out[] = [
			'id'    => $slug,
			'title' => $pattern['title'],
			/* translators: %s: pattern category, e.g. "Forms" */
			'group' => sprintf( __( 'Patterns: %s', 'varz-builder' ), $pattern['category'] ?? __( 'Sections', 'varz-builder' ) ),
			'icon'  => $pattern['icon'] ?? 'stacks',
			'html'  => trim( $pattern['html'] ),
		];
	}
	return $out;
}
