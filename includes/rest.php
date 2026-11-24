<?php
/**
 * REST: save builder markup into post_content (core revisions keep the history).
 *
 * POST /wp-json/varz-builder/v1/posts/<id>  { html | content: string, title?: string, status?: 'publish'|'draft' }
 *   html    - builder markup, saved as one Custom HTML block;
 *   content - serialized VARZ blocks made from the markup in the builder (assets/js/convert.js).
 * Saved with wp_update_post(): content filters for users without unfiltered_html apply as usual.
 */

defined( 'ABSPATH' ) || exit;

add_action( 'rest_api_init', function () {
	register_rest_route( 'varz-builder/v1', '/posts/(?P<id>\d+)', [
		'methods'             => WP_REST_Server::EDITABLE,
		'permission_callback' => function ( WP_REST_Request $request ) {
			return varz_builder_user_can_edit( (int) $request['id'] );
		},
		'args'                => [
			'html'    => [ 'type' => 'string' ],
			'content' => [ 'type' => 'string' ],
			'status' => [ 'type' => 'string', 'enum' => [ 'publish', 'draft' ] ],
			'title'  => [ 'type' => 'string' ],
		],
		'callback'            => 'varz_builder_rest_save',
	] );
} );

function varz_builder_rest_save( WP_REST_Request $request ) {
	if ( null === $request['content'] && null === $request['html'] ) {
		return new WP_Error( 'varz_builder_no_content', __( 'Nothing to save.', 'varz-builder' ), [ 'status' => 400 ] );
	}
	$post = get_post( (int) $request['id'] );
	$data = [
		'ID'           => $post->ID,
		'post_content' => null !== $request['content'] ? (string) $request['content'] : varz_builder_wrap_html( (string) $request['html'] ),
	];

	if ( null !== $request['title'] ) {
		$data['post_title'] = sanitize_text_field( $request['title'] );
	}

	$status = $request['status'];
	if ( 'publish' === $status && 'publish' !== $post->post_status ) {
		$type = get_post_type_object( $post->post_type );
		if ( ! current_user_can( $type->cap->publish_posts ) ) {
			return new WP_Error( 'varz_builder_cannot_publish', __( 'Sorry, you are not allowed to publish this post.', 'varz-builder' ), [ 'status' => 403 ] );
		}
		$data['post_status'] = 'publish';
	} elseif ( 'draft' === $status && in_array( $post->post_status, [ 'auto-draft', 'draft' ], true ) ) {
		$data['post_status'] = 'draft';
	}

	$result = wp_update_post( wp_slash( $data ), true );
	if ( is_wp_error( $result ) ) {
		return $result;
	}
	$post = get_post( $result );

	return [
		'id'       => $post->ID,
		'status'   => $post->post_status,
		'modified' => $post->post_modified,
		'link'      => get_permalink( $post ),
		'revisions' => varz_builder_revisions_url( $post ),
	];
}
