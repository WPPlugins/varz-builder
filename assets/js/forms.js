/**
 * VARZ forms: <form data-varz-form> is sent to the plugin's REST endpoint (includes/forms.php) with a nonce
 * fetched right before sending (/form/token).
 * Texts come from the form: data-varz-form-success / data-varz-form-error (else VARZ > Settings > Forms), shown
 * in [data-varz-form-status]; data-varz-form-to="key" picks a recipient from the settings.
 * While sending the status shows data-varz-form-sending (else "Sending..."), the submit button a spinner
 * (includes/forms.php) and the form gets class "vz" - style it with .vz state props.
 */
( function ( cfg ) {
	'use strict';
	if ( ! cfg || ! window.fetch ) {
		return;
	}
	var opened = Math.floor( Date.now() / 1000 );

	// checkbox groups: <fieldset data-varz-form-required> needs one box checked (the browser's own check, with
	// the attribute's text or the default message on the first box); native "required" covers the rest
	function checkGroups() {
		document.querySelectorAll( 'form[data-varz-form] fieldset[data-varz-form-required]' ).forEach( function ( set ) {
			var boxes = set.querySelectorAll( 'input[type="checkbox"]' );
			if ( boxes.length ) {
				boxes[ 0 ].setCustomValidity( set.querySelector( 'input[type="checkbox"]:checked' ) ? '' : set.getAttribute( 'data-varz-form-required' ) || cfg.required || '-' );
			}
		} );
	}
	checkGroups();
	document.addEventListener( 'change', checkGroups );
	document.addEventListener( 'reset', function () {
		setTimeout( checkGroups );
	} );

	document.addEventListener( 'submit', function ( e ) {
		var form = e.target.closest && e.target.closest( 'form[data-varz-form]' );
		if ( ! form ) {
			return;
		}
		e.preventDefault();
		if ( form.classList.contains( 'vz' ) ) {
			return;
		}
		var status = form.querySelector( '[data-varz-form-status]' );
		var button = form.querySelector( '[type="submit"]' );
		var data = new FormData( form );
		data.append( '_form', form.getAttribute( 'data-varz-form' ) || 'contact' );
		// a recipient by its key (VARZ > Settings > Forms) - never an address
		data.append( '_to', form.getAttribute( 'data-varz-form-to' ) || '' );
		data.append( '_opened', String( opened ) );
		data.append( '_page', window.location.href );

		form.classList.add( 'vz' );
		form.setAttribute( 'aria-busy', 'true' );
		if ( button ) {
			button.disabled = true;
		}
		if ( status ) {
			status.textContent = form.getAttribute( 'data-varz-form-sending' ) || cfg.sending || '';
		}
		function done( ok, text ) {
			form.classList.remove( 'vz' );
			form.removeAttribute( 'aria-busy' );
			if ( button ) {
				button.disabled = false;
			}
			if ( ok ) {
				form.reset();
			}
			if ( status ) {
				status.textContent = text || form.getAttribute( ok ? 'data-varz-form-success' : 'data-varz-form-error' ) || ( ok ? cfg.success : cfg.error ) || '';
			}
		}
		// a fresh nonce first (cached pages cannot carry one), then the message
		fetch( cfg.token, { credentials: 'same-origin', cache: 'no-store' } ).then( function ( res ) {
			return res.json();
		} ).then( function ( json ) {
			data.append( '_token', ( json && json.token ) || '' );
			return fetch( cfg.url, { method: 'POST', body: data, credentials: 'same-origin' } );
		} ).then( function ( res ) {
			return res.json().then( function ( json ) {
				done( res.ok && json && json.sent, ! res.ok && json && ( json.code === 'varz_form_email' || json.code === 'varz_form_token' ) ? json.message : '' );
			} );
		} ).catch( function () {
			done( false );
		} );
	} );
}( window.varzBuilderForms ) );
