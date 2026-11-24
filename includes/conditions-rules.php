<?php
/**
 * Display conditions: the rules' evaluation. Loaded by conditions.php only for content that has conditions.
 */

defined( 'ABSPATH' ) || exit;

/**
 * Does an item with these conditions show on this request?
 *
 * @param mixed $conditions { mode, action, rules }.
 */
function varz_builder_show( $conditions ): bool {
	if ( ! is_array( $conditions ) || empty( $conditions['rules'] ) || ! is_array( $conditions['rules'] ) ) {
		return true;
	}
	$any     = 'any' === ( $conditions['mode'] ?? 'all' );
	$matched = ! $any;
	foreach ( $conditions['rules'] as $rule ) {
		if ( ! is_array( $rule ) || empty( $rule['type'] ) ) {
			continue;
		}
		$result = varz_builder_condition( $rule );
		if ( null === $result ) {
			continue; // unknown rule (its plugin is gone): ignored
		}
		$result = ! empty( $rule['not'] ) ? ! $result : $result;
		if ( $any && $result ) {
			$matched = true;
			break;
		}
		if ( ! $any && ! $result ) {
			$matched = false;
			break;
		}
	}
	return 'hide' === ( $conditions['action'] ?? 'show' ) ? ! $matched : $matched;
}

/**
 * One rule: true / false, null for an unknown type.
 *
 * @param array $rule { type, ...values }.
 */
function varz_builder_condition( array $rule ): ?bool {
	$type   = sanitize_key( $rule['type'] );
	$value  = $rule['value'] ?? '';
	$list   = array_values( array_filter( array_map( 'strval', (array) $value ), 'strlen' ) );
	$custom = apply_filters( 'varz_builder_condition_' . $type, null, $rule );
	if ( null !== $custom ) {
		return (bool) $custom;
	}
	switch ( $type ) {
		case 'login':
			return 'out' === $value ? ! is_user_logged_in() : is_user_logged_in();
		case 'role':
			$user = wp_get_current_user();
			return (bool) array_intersect( $list, (array) $user->roles );
		case 'page':
			$checks = [
				'front'    => fn() => is_front_page(),
				'blog'     => fn() => is_home(),
				'singular' => fn() => is_singular(),
				'archive'  => fn() => is_archive(),
				'search'   => fn() => is_search(),
				'404'      => fn() => is_404(),
			];
			foreach ( $list as $page ) {
				if ( isset( $checks[ $page ] ) && $checks[ $page ]() ) {
					return true;
				}
			}
			return false;
		case 'singular':
			return $list && is_singular( $list );
		case 'archive':
			foreach ( $list as $post_type ) {
				if ( is_post_type_archive( $post_type ) || ( 'post' === $post_type && ( is_home() || is_category() || is_tag() || is_author() || is_date() ) ) ) {
					return true;
				}
			}
			return false;
		case 'posts':
			return is_singular() && in_array( get_queried_object_id(), array_map( 'absint', $list ), true );
		case 'term_archive':
		case 'has_term':
			$taxonomy = sanitize_key( $rule['taxonomy'] ?? '' );
			$terms    = array_map( 'absint', $list );
			if ( ! $taxonomy || ! $terms || ! taxonomy_exists( $taxonomy ) ) {
				return false;
			}
			if ( 'term_archive' === $type ) {
				$object = get_queried_object();
				return ( is_category() || is_tag() || is_tax() ) && $object instanceof WP_Term && $object->taxonomy === $taxonomy && in_array( $object->term_id, $terms, true );
			}
			return is_singular() && has_term( $terms, $taxonomy, get_queried_object_id() );
		case 'date_from':
		case 'date_until':
			$time = $value ? date_create_immutable( str_replace( 'T', ' ', (string) $value ), wp_timezone() ) : false;
			if ( ! $time ) {
				return true;
			}
			return 'date_from' === $type ? current_datetime() >= $time : current_datetime() < $time;
		case 'weekdays':
			return in_array( current_datetime()->format( 'N' ), $list, true );
		case 'hours':
			$now  = current_datetime()->format( 'H:i' );
			$from = (string) ( $rule['from'] ?? '00:00' );
			$to   = (string) ( $rule['to'] ?? '23:59' );
			// a span over midnight (22:00 - 06:00) too
			return $from <= $to ? ( $now >= $from && $now < $to ) : ( $now >= $from || $now < $to );
		case 'query':
			$key = (string) ( $rule['key'] ?? '' );
			// the visitor's own URL parameter (e.g. ?utm_source=...) decides what shows - read only, nothing is saved
			$got = isset( $_GET[ $key ] ) ? sanitize_text_field( wp_unslash( $_GET[ $key ] ) ) : null; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- a display rule on the visitor's URL (no form, no action)
			return '' !== $key && null !== $got && ( '' === (string) $value || $got === (string) $value );
		case 'referrer':
			$ref = isset( $_SERVER['HTTP_REFERER'] ) ? sanitize_text_field( wp_unslash( $_SERVER['HTTP_REFERER'] ) ) : '';
			return '' !== (string) $value && false !== stripos( $ref, (string) $value );
		case 'cookie':
			$name = (string) ( $rule['name'] ?? '' );
			$got  = isset( $_COOKIE[ $name ] ) ? sanitize_text_field( wp_unslash( $_COOKIE[ $name ] ) ) : null;
			return '' !== $name && null !== $got && ( '' === (string) $value || $got === (string) $value );
		case 'language':
			$accept = isset( $_SERVER['HTTP_ACCEPT_LANGUAGE'] ) ? strtolower( sanitize_text_field( wp_unslash( $_SERVER['HTTP_ACCEPT_LANGUAGE'] ) ) ) : '';
			$first  = substr( strtok( $accept, ',;' ) ?: '', 0, 2 );
			$wanted = array_map( fn( $l ) => substr( strtolower( trim( $l ) ), 0, 2 ), explode( ',', implode( ',', $list ) ) );
			return '' !== $first && in_array( $first, $wanted, true );
		case 'wc_page':
			if ( ! function_exists( 'is_woocommerce' ) ) {
				return false;
			}
			$checks = [
				'shop'     => fn() => is_shop() || is_product_taxonomy(),
				'product'  => fn() => is_product(),
				'cart'     => fn() => is_cart(),
				'checkout' => fn() => is_checkout(),
				'account'  => fn() => is_account_page(),
			];
			foreach ( $list as $page ) {
				if ( isset( $checks[ $page ] ) && $checks[ $page ]() ) {
					return true;
				}
			}
			return false;
		case 'wc_cart':
			if ( ! function_exists( 'WC' ) || ! WC()->cart ) {
				return 'empty' === $value;
			}
			return 'empty' === $value ? WC()->cart->is_empty() : ! WC()->cart->is_empty();
		case 'wc_bought':
			$bought = function_exists( 'wc_get_customer_order_count' ) && is_user_logged_in() && wc_get_customer_order_count( get_current_user_id() ) > 0;
			return 'no' === $value ? ! $bought : $bought;
	}
	return null;
}
