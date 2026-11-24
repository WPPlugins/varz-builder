/**
 * VARZ > Starter sites: the import wizard - pick a starter site (cdn.varz.dev list) or a package file,
 * choose what to import, follow the progress (one REST request per batch: includes/starter/import.php), undo.
 */
( function () {
	'use strict';

	var __ = wp.i18n.__;
	var sprintf = wp.i18n.sprintf;
	var _n = wp.i18n._n;
	var api = wp.apiFetch;
	var data = window.varzStarterSites || {};
	var app = document.getElementById( 'varz-starters-app' );
	if ( ! app ) {
		return;
	}

	var STEPS = {
		media: __( 'Adding media', 'varz-builder' ),
		terms: __( 'Adding categories and tags', 'varz-builder' ),
		posts: __( 'Adding pages and posts', 'varz-builder' ),
		parents: __( 'Ordering pages', 'varz-builder' ),
		resolve: __( 'Linking content', 'varz-builder' ),
		menus: __( 'Adding menus', 'varz-builder' ),
		widgets: __( 'Adding widgets', 'varz-builder' ),
		customizer: __( 'Applying the design', 'varz-builder' ),
		options: __( 'Setting the front page', 'varz-builder' ),
		finish: __( 'Finishing', 'varz-builder' ),
	};
	var PARTS = {
		content: [ __( 'Content', 'varz-builder' ), __( 'Pages, posts, products, patterns and their media', 'varz-builder' ) ],
		menus: [ __( 'Menus', 'varz-builder' ), __( 'Menus in their locations (needs the content)', 'varz-builder' ) ],
		widgets: [ __( 'Widgets', 'varz-builder' ), __( 'Widget areas get the starter\'s widgets; yours move to Inactive widgets', 'varz-builder' ) ],
		customizer: [ __( 'Design', 'varz-builder' ), __( 'Customizer settings, Additional CSS, VARZ Builder design', 'varz-builder' ) ],
	};

	function el( tag, attrs, children ) {
		var node = document.createElement( tag );
		Object.keys( attrs || {} ).forEach( function ( key ) {
			if ( key === 'text' ) {
				node.textContent = attrs[ key ];
			} else if ( key.indexOf( 'on' ) === 0 ) {
				node.addEventListener( key.slice( 2 ), attrs[ key ] );
			} else if ( attrs[ key ] !== false && attrs[ key ] != null ) {
				node.setAttribute( key, attrs[ key ] === true ? '' : attrs[ key ] );
			}
		} );
		( children || [] ).forEach( function ( child ) {
			if ( child ) {
				node.appendChild( typeof child === 'string' ? document.createTextNode( child ) : child );
			}
		} );
		return node;
	}

	function show( children ) {
		app.textContent = '';
		children.forEach( function ( child ) {
			if ( child ) {
				app.appendChild( child );
			}
		} );
	}

	function errorText( error ) {
		return ( error && error.message ) || __( 'Something went wrong.', 'varz-builder' );
	}

	function notice( text, type ) {
		return el( 'div', { class: 'notice notice-' + ( type || 'error' ) + ' inline' }, [ el( 'p', { text: text } ) ] );
	}

	function steps( current ) {
		var names = [ __( 'Choose', 'varz-builder' ), __( 'Import', 'varz-builder' ), __( 'Done', 'varz-builder' ) ];
		return el( 'ol', { class: 'varz-starters-steps' }, names.map( function ( name, i ) {
			return el( 'li', { class: i < current ? 'is-done' : i === current ? 'is-current' : '' }, [ el( 'span', { text: String( i + 1 ) } ), name ] );
		} ) );
	}

	function progress( value, label ) {
		var bar = el( 'div', { class: 'varz-starters-bar' }, [ el( 'span', { style: 'width:' + value + '%' } ) ] );
		return el( 'div', { class: 'varz-starters-progress', role: 'progressbar', 'aria-valuenow': String( value ), 'aria-valuemin': '0', 'aria-valuemax': '100' }, [
			el( 'p', { class: 'varz-starters-progress-label', text: label } ),
			bar,
		] );
	}

	/* ---------- home: the list, a package file, the last import ---------- */

	function home( message ) {
		var gallery = el( 'div', { class: 'varz-starters-grid' }, [ el( 'p', { text: __( 'Loading the starter sites...', 'varz-builder' ) } ) ] );
		var file = el( 'input', { type: 'file', accept: '.zip,application/zip', id: 'varz-starter-file', 'aria-labelledby': 'varz-starter-file-title' } );
		var upload = el( 'div', { class: 'varz-starters-upload' }, [
			el( 'h2', { id: 'varz-starter-file-title', text: __( 'Import a package file', 'varz-builder' ) } ),
			el( 'p', { text: __( 'A .zip made with VARZ > Starter sites > Export on another site.', 'varz-builder' ) } ),
			el( 'p', {}, [
				file,
				el( 'button', {
					type: 'button',
					class: 'button',
					text: __( 'Upload and continue', 'varz-builder' ),
					onclick: function () {
						if ( ! file.files.length ) {
							file.focus();
							return;
						}
						var body = new FormData();
						body.append( 'package', file.files[ 0 ] );
						prepare( { body: body }, file.files[ 0 ].name );
					},
				} ),
			] ),
		] );
		show( [
			message,
			lastImport(),
			el( 'h2', { text: __( 'Starter sites', 'varz-builder' ) } ),
			gallery,
			upload,
		] );
		// the list (and its screenshots) comes from cdn.varz.dev: only after the administrator asks for it once
		// (remembered in this browser) - no request to the service before that
		var CONSENT = 'varz-starters-online';
		var allowed = false;
		try {
			allowed = '1' === window.localStorage.getItem( CONSENT );
		} catch ( e ) {}
		function loadGallery() {
			try {
				window.localStorage.setItem( CONSENT, '1' );
			} catch ( e ) {}
			gallery.textContent = '';
			gallery.appendChild( el( 'p', { text: __( 'Loading...', 'varz-builder' ) } ) );
			api( { path: '/varz-builder/v1/starter/index' } ).then( function ( list ) {
				gallery.textContent = '';
				if ( ! list.length ) {
					gallery.appendChild( el( 'p', { class: 'description', text: __( 'No starter sites are available right now - import a package file below.', 'varz-builder' ) } ) );
					return;
				}
				list.forEach( function ( item ) {
					gallery.appendChild( card( item ) );
				} );
			} ).catch( function ( error ) {
				gallery.textContent = '';
				gallery.appendChild( notice( errorText( error ) ) );
			} );
		}
		if ( allowed ) {
			loadGallery();
		} else {
			gallery.textContent = '';
			gallery.appendChild( el( 'div', { class: 'varz-starters-consent' }, [
				el( 'p', { text: __( 'The list of starter sites and their screenshots are loaded from cdn.varz.dev, the VARZ starter sites service. No personal data is sent.', 'varz-builder' ) } ),
				el( 'p', null, [ el( 'button', { type: 'button', class: 'button button-primary', text: __( 'Show starter sites', 'varz-builder' ), onclick: loadGallery } ) ] ),
			] ) );
		}
	}

	function card( item ) {
		// variants of the demo (e.g. WordPress blocks / VARZ Builder): a switch; Import and Preview follow it
		var variant = 0;
		var first = ( item.variants && item.variants[ 0 ] && item.variants[ 0 ].preview ) || item.preview;
		var preview = first ? el( 'a', { class: 'button', href: first, target: '_blank', rel: 'noopener', text: __( 'Preview', 'varz-builder' ) } ) : null;
		var switcher = item.variants && item.variants.length > 1 ? el( 'div', { class: 'varz-starters-variants', role: 'group', 'aria-label': __( 'Built with', 'varz-builder' ) }, item.variants.map( function ( v, i ) {
			return el( 'button', { type: 'button', class: 'button button-small', 'aria-pressed': 0 === i ? 'true' : 'false', text: v.label || String( i + 1 ), onclick: function ( e ) {
				variant = i;
				Array.prototype.forEach.call( e.target.parentNode.children, function ( b ) {
					b.setAttribute( 'aria-pressed', b === e.target ? 'true' : 'false' );
				} );
				if ( preview && v.preview ) {
					preview.href = v.preview;
				}
			} } );
		} ) ) : null;
		return el( 'div', { class: 'varz-starters-card' }, [
			el( 'div', { class: 'varz-starters-shot' }, [ item.screenshot ? el( 'img', { src: item.screenshot, alt: '', loading: 'lazy' } ) : null ] ),
			el( 'div', { class: 'varz-starters-card-body' }, [
				el( 'h3', { text: item.title } ),
				item.description ? el( 'p', { text: item.description } ) : null,
				/* translators: %s: plugin names */
				item.plugins.length ? el( 'p', { class: 'varz-starters-tags', text: sprintf( __( 'Needs: %s', 'varz-builder' ), item.plugins.join( ', ' ) ) } ) : null,
				switcher,
				el( 'p', { class: 'varz-starters-actions' }, [
					el( 'button', {
						type: 'button',
						class: 'button button-primary',
						text: __( 'Import', 'varz-builder' ),
						onclick: function () {
							prepare( { data: { slug: item.slug, variant: variant } }, item.title );
						},
					} ),
					preview,
				] ),
			] ),
		] );
	}

	function lastImport() {
		var last = data.last;
		if ( ! last ) {
			return null;
		}
		var text = last.status === 'done'
			/* translators: 1: starter site name, 2: date */
			? sprintf( __( 'Last import: %1$s, %2$s.', 'varz-builder' ), last.title || __( 'starter site', 'varz-builder' ), last.date )
			/* translators: %s: starter site name */
			: sprintf( __( 'An import of %s did not finish.', 'varz-builder' ), last.title || __( 'a starter site', 'varz-builder' ) );
		return el( 'div', { class: 'varz-starters-last' }, [
			el( 'p', { text: text + ' ' + __( 'Undo removes the content, menus and media it added and restores the settings and widgets it replaced.', 'varz-builder' ) } ),
			el( 'p', {}, [ el( 'button', { type: 'button', class: 'button', text: __( 'Undo the import', 'varz-builder' ), onclick: undo } ) ] ),
		] );
	}

	/* ---------- choose ---------- */

	function prepare( request, name ) {
		/* translators: %s: starter site name */
		show( [ steps( 0 ), progress( 5, sprintf( __( 'Getting %s ready...', 'varz-builder' ), name ) ) ] );
		request.path = '/varz-builder/v1/starter/prepare';
		request.method = 'POST';
		api( request ).then( choose ).catch( function ( error ) {
			home( notice( errorText( error ) ) );
		} );
	}

	function choose( pkg ) {
		var counts = pkg.counts;
		var summary = [
			/* translators: %d: number of items */
			counts.pages && sprintf( _n( '%d page', '%d pages', counts.pages, 'varz-builder' ), counts.pages ),
			/* translators: %d: number of items */
			counts.posts && sprintf( _n( '%d post', '%d posts', counts.posts, 'varz-builder' ), counts.posts ),
			/* translators: %d: number of items */
			counts.products && sprintf( _n( '%d product', '%d products', counts.products, 'varz-builder' ), counts.products ),
			/* translators: %d: number of items */
			counts.media && sprintf( _n( '%d image or file', '%d images and files', counts.media, 'varz-builder' ), counts.media ),
			/* translators: %d: number of items */
			counts.menus && sprintf( _n( '%d menu', '%d menus', counts.menus, 'varz-builder' ), counts.menus ),
			/* translators: %d: number of items */
			counts.widgets && sprintf( _n( '%d widget', '%d widgets', counts.widgets, 'varz-builder' ), counts.widgets ),
		].filter( Boolean ).join( ', ' );

		var warnings = [];
		if ( ! pkg.theme_match && pkg.theme ) {
			/* translators: %s: theme name */
			warnings.push( notice( sprintf( __( 'This starter site was made with the %s theme - activate it first (Appearance > Themes) for the intended design.', 'varz-builder' ), pkg.theme_name || pkg.theme ), 'warning' ) );
		}

		// plugins the package needs that are not active: installed (wordpress.org) and activated before the import
		var needed = Object.keys( pkg.plugins ).filter( function ( slug ) {
			return pkg.plugins[ slug ].status !== 'active';
		} );
		var names = needed.map( function ( slug ) {
			return pkg.plugins[ slug ].name;
		} ).join( ', ' );
		var allowed = needed.every( function ( slug ) {
			return pkg.plugins[ slug ].status === 'missing' ? data.install && data.activate : data.activate;
		} );
		if ( needed.length && ! allowed ) {
			/* translators: %s: plugin names */
			warnings.push( notice( sprintf( __( 'This starter site needs %s - ask an administrator who may install plugins. Without it, its content is skipped.', 'varz-builder' ), names ), 'warning' ) );
		}

		var boxes = {};
		function option( key, title, text, checked ) {
			boxes[ key ] = el( 'input', { type: 'checkbox', checked: checked !== false, value: key } );
			return el( 'label', {}, [ boxes[ key ], el( 'strong', { text: title } ), el( 'span', { text: text } ) ] );
		}
		var before = [];
		if ( pkg.previous ) {
			before.push( option(
				'previous',
				__( 'Remove the previous starter site', 'varz-builder' ),
				sprintf(
					/* translators: 1: starter site name, 2: date */
					__( '%1$s, imported %2$s: its pages, media and menus are removed and your settings restored first. Untick to keep them as your own content - they can no longer be undone then.', 'varz-builder' ),
					pkg.previous.title || __( 'Starter site', 'varz-builder' ),
					pkg.previous.date
				)
			) );
		}
		if ( needed.length && allowed ) {
			before.push( option(
				'plugins',
				__( 'Required plugins', 'varz-builder' ),
				sprintf(
					needed.some( function ( slug ) {
						return pkg.plugins[ slug ].status === 'missing';
					} )
						/* translators: %s: plugin name */
						? __( 'Install and activate %s - without it, its content is skipped.', 'varz-builder' )
						/* translators: %s: plugin name */
						: __( 'Activate %s - without it, its content is skipped.', 'varz-builder' ),
					names
				)
			) );
		}
		var parts = Object.keys( PARTS ).filter( function ( part ) {
			return pkg.parts[ part ];
		} );
		var list = el( 'fieldset', { class: 'varz-starters-parts', 'aria-labelledby': 'varz-starter-parts-title' }, before.concat( parts.map( function ( part ) {
			return option( part, PARTS[ part ][ 0 ], PARTS[ part ][ 1 ] );
		} ) ) );
		// menus need the content
		if ( boxes.content && boxes.menus ) {
			boxes.content.addEventListener( 'change', function () {
				boxes.menus.disabled = ! boxes.content.checked;
				if ( ! boxes.content.checked ) {
					boxes.menus.checked = false;
				}
			} );
		}

		// starter designs (the theme's): colors, fonts and shapes over the demo's - with the Design part only
		var design = '';
		var designs = null;
		if ( pkg.designs && pkg.designs.length && boxes.customizer ) {
			var cards = [ { id: '', name: __( 'As in the demo', 'varz-builder' ), description: __( 'The demo\'s own colors and fonts.', 'varz-builder' ), colors: [] } ].concat( pkg.designs );
			designs = el( 'div', { class: 'varz-starters-designs', role: 'radiogroup', 'aria-label': __( 'Design', 'varz-builder' ) }, cards.map( function ( d ) {
				var input = el( 'input', { type: 'radio', name: 'varz-starter-design', value: d.id, checked: '' === d.id, onchange: function () {
					design = d.id;
				} } );
				return el( 'label', { class: 'varz-starters-design' }, [
					input,
					el( 'span', { class: 'varz-starters-swatches', 'aria-hidden': 'true' }, ( d.colors.length ? d.colors : [ '#d0d0d0' ] ).map( function ( c ) {
						return el( 'span', { style: 'background:' + c } );
					} ) ),
					el( 'strong', { style: d.font ? 'font-family:' + d.font : null, text: d.name } ),
					d.description ? el( 'span', { class: 'description', text: d.description } ) : null,
				] );
			} ) );
			boxes.customizer.addEventListener( 'change', function () {
				designs.classList.toggle( 'is-off', ! boxes.customizer.checked );
			} );
		}

		show( [
			steps( 0 ),
			el( 'div', { class: 'varz-starters-panel' }, [
				el( 'h2', { text: pkg.title || __( 'Starter site', 'varz-builder' ) } ),
				pkg.description ? el( 'p', { text: pkg.description } ) : null,
				/* translators: %s: list like "5 pages, 2 menus" */
				summary ? el( 'p', { class: 'description', text: sprintf( __( 'The package has %s.', 'varz-builder' ), summary ) } ) : null,
			].concat( warnings, [
				el( 'h3', { id: 'varz-starter-parts-title', text: __( 'What to import', 'varz-builder' ) } ),
				list,
				designs ? el( 'h3', { text: __( 'Design', 'varz-builder' ) } ) : null,
				designs ? el( 'p', { class: 'description', text: __( 'Keep the demo\'s look or start from one of the theme\'s designs - colors (light and dark), fonts, button and field shapes. Fine-tune it later in the Customizer.', 'varz-builder' ) } ) : null,
				designs,
				el( 'p', { class: 'description', text: __( 'Nothing of yours is deleted. Pages are added next to your own; replaced settings and widgets are saved for undo.', 'varz-builder' ) } ),
				el( 'p', { class: 'varz-starters-actions' }, [
					el( 'button', {
						type: 'button',
						class: 'button button-primary button-hero',
						text: __( 'Start the import', 'varz-builder' ),
						onclick: function () {
							var chosen = parts.filter( function ( part ) {
								return boxes[ part ].checked;
							} );
							if ( ! chosen.length ) {
								return;
							}
							start( {
								design: boxes.customizer && boxes.customizer.checked ? design : '',
								previous: !! ( boxes.previous && boxes.previous.checked ),
								plugins: boxes.plugins && boxes.plugins.checked ? needed : [],
								names: pkg.plugins,
								parts: chosen,
								title: pkg.title,
							} );
						},
					} ),
					el( 'button', { type: 'button', class: 'button button-hero', text: __( 'Cancel', 'varz-builder' ), onclick: function () {
						// nothing imported yet: this only removes the unpacked package
						api( { path: '/varz-builder/v1/starter/undo', method: 'POST' } ).finally( function () {
							home();
						} );
					} } ),
				] ),
			] ) ),
		] );
	}

	/**
	 * Before the import: the previous starter site removed, the plugins installed and activated - then the import.
	 */
	function start( opts ) {
		var chain = Promise.resolve();
		if ( opts.previous ) {
			chain = chain.then( function () {
				return undoLoop( true, __( 'Removing the previous starter site...', 'varz-builder' ) );
			} ).then( function () {
				opts.previous = false;
			} );
		}
		opts.plugins.slice().forEach( function ( slug ) {
			chain = chain.then( function () {
				var name = opts.names[ slug ].name;
				/* translators: %s: plugin name */
				show( [ steps( 1 ), progress( 0, opts.names[ slug ].status === 'missing' ? sprintf( __( 'Installing %s...', 'varz-builder' ), name ) : sprintf( /* translators: %s: plugin name */ __( 'Activating %s...', 'varz-builder' ), name ) ) ] );
				return api( { path: '/varz-builder/v1/starter/plugin', method: 'POST', data: { slug: slug } } ).then( function () {
					opts.plugins = opts.plugins.filter( function ( other ) {
						return other !== slug;
					} );
				} );
			} );
		} );
		chain.then( function () {
			run( opts.parts, opts.title, opts.design );
		} ).catch( function ( error ) {
			show( [
				steps( 1 ),
				notice( errorText( error ) ),
				el( 'p', { class: 'varz-starters-actions' }, [
					el( 'button', { type: 'button', class: 'button button-primary', text: __( 'Try again', 'varz-builder' ), onclick: function () {
						start( opts );
					} } ),
					el( 'button', { type: 'button', class: 'button', text: __( 'Continue the import', 'varz-builder' ), onclick: function () {
						run( opts.parts, opts.title, opts.design );
					} } ),
				] ),
			] );
		} );
	}

	/**
	 * Undo in batches (the last import, or the previous one before a new import) - resolves when done.
	 */
	function undoLoop( previous, label ) {
		show( [ previous ? steps( 1 ) : null, progress( 0, label ) ] );
		return new Promise( function ( resolve, reject ) {
			( function next() {
				api( { path: '/varz-builder/v1/starter/undo', method: 'POST', data: { previous: previous } } ).then( function ( result ) {
					if ( result.done ) {
						resolve();
						return;
					}
					show( [ previous ? steps( 1 ) : null, progress( result.progress, label ) ] );
					next();
				} ).catch( reject );
			} )();
		} );
	}

	/* ---------- import ---------- */

	function run( parts, title, design ) {
		var first = true;
		show( [ steps( 1 ), progress( 0, STEPS.media ) ] );
		( function next() {
			api( { path: '/varz-builder/v1/starter/run', method: 'POST', data: first ? { parts: parts, design: design || '' } : {} } ).then( function ( result ) {
				first = false;
				if ( result.done ) {
					done( result, title );
					return;
				}
				show( [ steps( 1 ), progress( result.progress, STEPS[ result.step ] || STEPS.finish ), el( 'p', { class: 'description', text: __( 'Keep this page open until the import is done.', 'varz-builder' ) } ) ] );
				next();
			} ).catch( function ( error ) {
				show( [
					steps( 1 ),
					notice( errorText( error ) ),
					el( 'p', {}, [
						el( 'button', { type: 'button', class: 'button button-primary', text: __( 'Try again', 'varz-builder' ), onclick: next } ),
						' ',
						el( 'button', { type: 'button', class: 'button', text: __( 'Undo what was imported', 'varz-builder' ), onclick: undo } ),
					] ),
				] );
			} );
		} )();
	}

	function done( result, title ) {
		data.last = { title: title, status: 'done', date: __( 'just now', 'varz-builder' ) };
		show( [
			steps( 3 ),
			el( 'div', { class: 'varz-starters-panel' }, [
				el( 'h2', { text: __( 'Your starter site is ready', 'varz-builder' ) } ),
				result.log.length ? el( 'ul', { class: 'varz-starters-log' }, result.log.map( function ( line ) {
					return el( 'li', { text: line } );
				} ) ) : null,
				el( 'p', { class: 'varz-starters-actions' }, [
					el( 'a', { class: 'button button-primary button-hero', href: data.home, target: '_blank', rel: 'noopener', text: __( 'View the site', 'varz-builder' ) } ),
					el( 'a', { class: 'button button-hero', href: data.customize, text: __( 'Customize', 'varz-builder' ) } ),
				] ),
				el( 'p', {}, [ el( 'button', { type: 'button', class: 'button-link', text: __( 'Undo the import', 'varz-builder' ), onclick: undo } ) ] ),
			] ),
		] );
	}

	/* ---------- undo ---------- */

	function undo() {
		// eslint-disable-next-line no-alert
		if ( ! window.confirm( __( 'Remove the imported pages, posts, menus and media and restore your previous settings and widgets? Changes you made to imported items are lost.', 'varz-builder' ) ) ) {
			return;
		}
		undoLoop( false, __( 'Undoing the import...', 'varz-builder' ) ).then( function () {
			data.last = null;
			home( notice( __( 'The import was undone.', 'varz-builder' ), 'success' ) );
		} ).catch( function ( error ) {
			home( notice( errorText( error ) ) );
		} );
	}

	home();
} )();
