/**
 * Customizer > Export, import & reset (includes/settings-transfer.php): theme settings to a JSON file, from a file
 * into the Customizer, back to the defaults. Import and reset only set the Customizer's values - the preview
 * shows them, Publish keeps them.
 */
( function ( api, apiFetch, i18n, data ) {
	'use strict';

	if ( ! api || ! data ) {
		return;
	}
	var __ = i18n.__;
	var sprintf = i18n.sprintf;
	var _n = i18n._n;
	var FORMAT = 'varz-settings';

	api.bind( 'ready', function () {
		var control = api.control( 'varz_builder_transfer' );
		if ( ! control ) {
			return;
		}
		var root = control.container[ 0 ];
		var el = function ( name ) {
			return root.querySelector( '[data-varz-transfer="' + name + '"]' );
		};
		var status = function ( text, error ) {
			el( 'status' ).textContent = text;
			el( 'status' ).style.color = error ? '#b32d2e' : '';
		};
		// the settings this Customizer has (a theme update may add or drop some).
		var known = data.ids.filter( function ( id ) {
			return !! api( id );
		} );

		/* ---------- export ---------- */

		// attachment id -> its URL (for another site).
		function mediaUrls( settings ) {
			var urls = {};
			var jobs = data.media.map( function ( id ) {
				var value = parseInt( settings[ id ], 10 );
				if ( ! value ) {
					return Promise.resolve();
				}
				return apiFetch( { path: '/wp/v2/media/' + value + '?_fields=source_url' } ).then( function ( media ) {
					urls[ id ] = media.source_url;
				}, function () {} );
			} );
			return Promise.all( jobs ).then( function () {
				return urls;
			} );
		}

		el( 'export' ).addEventListener( 'click', function () {
			var settings = {};
			known.forEach( function ( id ) {
				settings[ id ] = api( id ).get();
			} );
			status( __( 'Preparing the file…', 'varz-builder' ) );
			mediaUrls( settings ).then( function ( media ) {
				var file = {
					format: FORMAT,
					version: 1,
					theme: data.theme,
					theme_version: data.themeVersion,
					site: data.site,
					date: new Date().toISOString(),
					settings: settings,
					media: media,
				};
				if ( el( 'export-css' ).checked && data.css && api( data.css ) ) {
					file.custom_css = api( data.css ).get();
				}
				var blob = new Blob( [ JSON.stringify( file, null, 1 ) ], { type: 'application/json' } );
				var link = document.createElement( 'a' );
				var host = data.site.replace( /^https?:\/\//, '' ).replace( /[^a-z0-9.-]+/gi, '-' );
				link.href = URL.createObjectURL( blob );
				// the date where the user is (the file's "date" stays UTC)
				var now = new Date();
				var day = now.getFullYear() + '-' + ( '0' + ( now.getMonth() + 1 ) ).slice( -2 ) + '-' + ( '0' + now.getDate() ).slice( -2 );
				link.download = 'varz-settings-' + host + '-' + day + '.json';
				document.body.appendChild( link );
				link.click();
				link.remove();
				setTimeout( function () {
					URL.revokeObjectURL( link.href );
				}, 1000 );
				/* translators: %d: number of settings */
				status( sprintf( _n( 'Exported %d setting.', 'Exported %d settings.', Object.keys( settings ).length, 'varz-builder' ), Object.keys( settings ).length ) );
			} );
		} );

		/* ---------- import ---------- */

		var parsed = null;
		el( 'file' ).addEventListener( 'change', function () {
			parsed = null;
			el( 'import' ).disabled = true;
			var file = this.files && this.files[ 0 ];
			if ( ! file ) {
				return;
			}
			var reader = new FileReader();
			reader.onload = function () {
				try {
					var json = JSON.parse( String( reader.result ) );
					if ( ! json || FORMAT !== json.format || 'object' !== typeof json.settings || null === json.settings ) {
						throw new Error( 'format' );
					}
					parsed = json;
					el( 'import' ).disabled = false;
					/* translators: 1: site address, 2: date */
					status( sprintf( __( 'Settings of %1$s from %2$s - ready to import.', 'varz-builder' ), json.site || '?', isNaN( Date.parse( json.date ) ) ? '?' : new Date( json.date ).toLocaleString() ) );
				} catch ( e ) {
					status( __( 'This is not a VARZ settings file.', 'varz-builder' ), true );
				}
			};
			reader.readAsText( file );
		} );

		el( 'import' ).addEventListener( 'click', function () {
			if ( ! parsed ) {
				return;
			}
			var file = parsed;
			var values = {};
			Object.keys( file.settings ).forEach( function ( id ) {
				var value = file.settings[ id ];
				// known settings only, plain values only (the theme's sanitizers check them on Publish).
				if ( -1 !== known.indexOf( id ) && ( null === value || 'object' !== typeof value ) ) {
					values[ id ] = value;
				}
			} );
			var media = file.media && 'object' === typeof file.media ? file.media : {};
			var urls = {};
			// images: on another site, found or downloaded here by their URLs.
			if ( file.site !== data.site ) {
				data.media.forEach( function ( id ) {
					if ( id in values && 'string' === typeof media[ id ] && media[ id ] ) {
						urls[ id ] = media[ id ];
					} else if ( id in values ) {
						values[ id ] = 0;
					}
				} );
			}
			el( 'import' ).disabled = true;
			status( Object.keys( urls ).length ? __( 'Adding the images…', 'varz-builder' ) : __( 'Importing…', 'varz-builder' ) );
			var images = Object.keys( urls ).length
				? apiFetch( { path: '/varz-builder/v1/settings/media', method: 'POST', data: { urls: urls } } )
				: Promise.resolve( {} );
			images.then( function ( ids ) {
				Object.keys( ids || {} ).forEach( function ( id ) {
					values[ id ] = ids[ id ];
				} );
				Object.keys( values ).forEach( function ( id ) {
					api( id ).set( values[ id ] );
				} );
				if ( el( 'import-css' ).checked && 'string' === typeof file.custom_css && data.css && api( data.css ) ) {
					api( data.css ).set( file.custom_css );
				}
				/* translators: %d: number of settings */
				status( sprintf( _n( 'Imported %d setting into the preview - Publish to keep it.', 'Imported %d settings into the preview - Publish to keep them.', Object.keys( values ).length, 'varz-builder' ), Object.keys( values ).length ) );
				el( 'import' ).disabled = false;
			}, function () {
				status( __( 'The images could not be added - nothing was imported.', 'varz-builder' ), true );
				el( 'import' ).disabled = false;
			} );
		} );

		/* ---------- reset ---------- */

		el( 'reset' ).addEventListener( 'click', function () {
			// eslint-disable-next-line no-alert
			if ( ! window.confirm( __( 'Set every theme setting back to its default? The preview shows it first - nothing changes until you Publish.', 'varz-builder' ) ) ) {
				return;
			}
			var count = 0;
			Object.keys( data.defaults ).forEach( function ( id ) {
				if ( -1 !== known.indexOf( id ) ) {
					api( id ).set( data.defaults[ id ] );
					count++;
				}
			} );
			/* translators: %d: number of settings */
			status( sprintf( _n( '%d setting reset in the preview - Publish to keep the default.', '%d settings reset in the preview - Publish to keep the defaults.', count, 'varz-builder' ), count ) );
		} );
	} );
}( window.wp && window.wp.customize, window.wp && window.wp.apiFetch, window.wp && window.wp.i18n, window.varzBuilderTransfer ) );
