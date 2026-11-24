/**
 * Global design settings: VARZ colors (light/dark), typed custom variables, global typography, fonts.
 *
 * data.styles = { bp: { selector: { property: value } } }
 *   bp: '' (base), 'g' | 'x' | 'l' | 'm' | 's' (max-width breakpoints) or 'dark' (prefers-color-scheme: dark)
 * Compiled to one CSS string - previewed live in the canvas and stored with the data.
 */
window.VZB = window.VZB || {};

VZB.global = ( function () {
	// translations: wp-i18n, text domain varz-builder (wp_set_script_translations)
	var __ = wp.i18n.__;
	var _n = wp.i18n._n;
	var sprintf = wp.i18n.sprintf;
	var P = VZB.props;
	var d = document;
	// set in init(): the localized config is printed right before editor.js, after this file
	var cfg = {};

	// varz.css tokens; "dark" = redefined by varz.css in dark mode
	var BUILTIN = [
		{ name: '--vz-c-accent', label: __( 'Accent', 'varz-builder' ), light: '#f14836' },
		{ name: '--vz-c-accent2', label: __( 'Accent 2', 'varz-builder' ), light: '#a12d21' },
		{ name: '--vz-c-light', label: __( 'Light (surface)', 'varz-builder' ), light: '#fff', dark: '#141a21' },
		{ name: '--vz-c-dark', label: __( 'Dark (headings)', 'varz-builder' ), light: '#111', dark: '#fff' },
		{ name: '--vz-c-font', label: __( 'Font', 'varz-builder' ), light: '#555', dark: '#eee' },
		{ name: '--vz-c-muted', label: __( 'Muted', 'varz-builder' ), light: '#999', dark: '#bbb' },
		{ name: '--vz-c-bg', label: __( 'Background', 'varz-builder' ), light: '#f5f5f5', dark: '#1d242f' },
		{ name: '--vz-c-border', label: __( 'Border', 'varz-builder' ), light: '#ddd', dark: '#3e4e62' },
		{ name: '--vz-c-white', label: __( 'White', 'varz-builder' ), light: '#fff' },
		{ name: '--vz-c-black', label: __( 'Black', 'varz-builder' ), light: '#111' },
	];

	var TYPES = [
		{ id: 'dimension', title: __( 'Dimension', 'varz-builder' ) },
		{ id: 'color', title: __( 'Color', 'varz-builder' ) },
		{ id: 'font-family', title: __( 'Font family', 'varz-builder' ) },
		{ id: 'string', title: __( 'Custom string', 'varz-builder' ) },
	];

	// which style keys accept which variable type ("string" variables are offered everywhere)
	var DIMENSION_KEYS = 'm p mbs mbe mis mie pbs pbe pis pie w h miw mih maw mah t r b l ibs ibe iis iie fs lh ls g rg cg flb bw br gac gar'.split( ' ' );
	var SELECTORS = [ 'body', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'a' ];
	var TYPO_KEYS = [ 'ff', 'fs', 'fw', 'lh', 'ls', 'c', 'fst', 'tt', 'td', 'mbe' ];

	var G = {
		data: normalize( null ),
		saved: '',
		selector: 'body',
		ctx: null,
	};

	function normalize( data ) {
		data = data && typeof data === 'object' ? JSON.parse( JSON.stringify( data ) ) : {};
		return {
			variables: Array.isArray( data.variables ) ? data.variables : [],
			styles: data.styles && ! Array.isArray( data.styles ) && typeof data.styles === 'object' ? data.styles : {},
			fonts: Array.isArray( data.fonts ) ? data.fonts : [],
			settings: data.settings && ! Array.isArray( data.settings ) && typeof data.settings === 'object' ? data.settings : {},
		};
	}

	/* ---------- two-way sync with the VARZ theme Customizer ----------
	 * The theme (theme mods) owns colors, fonts, font families, responsive font sizes, line height,
	 * headings weight and the button/form tokens. They are loaded into the builder data, saved back
	 * through the theme and left out of the builder's own CSS (the theme prints them).
	 * Breakpoints: the theme's framework variant (desktop = builder '', then g x l m s or x m s).
	 */
	var SYNC = null;
	var TYPE_SELECTORS = [ 'body', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6' ];
	var HEADINGS = [ 'h1', 'h2', 'h3', 'h4', 'h5', 'h6' ];
	var DIMENSION = /^-?\d*\.?\d+(px|em|rem|%|vw|vh)?$/;

	/** builder breakpoint keys the theme stores: '' (desktop) + its framework breakpoints */
	function syncedBps() {
		return SYNC ? [ '' ].concat( Object.keys( SYNC.breakpoints ) ) : [];
	}

	function rawSet( bp, selector, prop, value ) {
		var s = G.data.styles;
		value = String( value === undefined || value === null ? '' : value ).trim();
		if ( value ) {
			s[ bp ] = s[ bp ] || {};
			s[ bp ][ selector ] = s[ bp ][ selector ] || {};
			s[ bp ][ selector ][ prop ] = value;
		} else if ( s[ bp ] && s[ bp ][ selector ] ) {
			delete s[ bp ][ selector ][ prop ];
			if ( ! Object.keys( s[ bp ][ selector ] ).length ) {
				delete s[ bp ][ selector ];
			}
			if ( ! Object.keys( s[ bp ] ).length ) {
				delete s[ bp ];
			}
		}
	}

	function syncColors() {
		return SYNC ? Object.keys( SYNC.vars ).map( function ( key ) {
			return { key: key, name: SYNC.vars[ key ][ 0 ], label: SYNC.vars[ key ][ 1 ] };
		} ) : [];
	}

	/** theme font value ("system", "font:Inter") -> CSS font-family */
	function themeFontCss( value ) {
		if ( ! value || value === 'inherit' ) {
			return '';
		}
		if ( value.indexOf( 'font:' ) === 0 ) {
			return "'" + value.slice( 5 ) + "', " + SYNC.font_stacks.system[ 1 ];
		}
		return SYNC.font_stacks[ value ] ? SYNC.font_stacks[ value ][ 1 ] : '';
	}

	/** CSS font-family -> theme font value, null when it can't be expressed in the Customizer */
	function themeFontValue( css ) {
		css = String( css || '' ).trim();
		if ( ! css ) {
			return '';
		}
		var keys = Object.keys( SYNC.font_stacks );
		for ( var i = 0; i < keys.length; i++ ) {
			if ( SYNC.font_stacks[ keys[ i ] ][ 1 ] === css ) {
				return keys[ i ];
			}
		}
		var m = /^['"]([^'"]+)['"]/.exec( css );
		if ( m && G.data.fonts.some( function ( f ) {
			return f.split( ':' )[ 0 ].trim() === m[ 1 ];
		} ) ) {
			return 'font:' + m[ 1 ];
		}
		return null;
	}

	function isDimension( value ) {
		return DIMENSION.test( String( value || '' ).trim() );
	}

	/** theme value per breakpoint { desktop, x, ... } -> builder buckets '' / x / ... */
	function putResponsive( selector, prop, values ) {
		values = values || {};
		syncedBps().forEach( function ( bp ) {
			var v = values[ bp === '' ? 'desktop' : bp ];
			rawSet( bp, selector, prop, v === undefined || v === null ? '' : v );
		} );
	}

	/** theme -> builder data */
	function applyTheme( t ) {
		SYNC = t;
		// theme variables were renamed --varz-* -> --vz-*: drop stale copies kept by older saves
		Object.keys( G.data.styles ).forEach( function ( bp ) {
			var root = G.data.styles[ bp ][ ':root' ];
			Object.keys( root || {} ).forEach( function ( prop ) {
				if ( prop.indexOf( '--varz-' ) === 0 ) {
					rawSet( bp, ':root', prop, '' );
				}
			} );
		} );
		syncColors().forEach( function ( c ) {
			rawSet( '', ':root', c.name, t.colors[ c.key ][ 0 ] );
			rawSet( 'dark', ':root', c.name, t.colors[ c.key ][ 1 ] );
		} );
		G.data.fonts = t.fonts.slice();
		rawSet( '', 'body', 'font-family', themeFontCss( t.font_body ) );
		HEADINGS.forEach( function ( tag ) {
			rawSet( '', tag, 'font-family', themeFontCss( t.font_headings ) );
			rawSet( '', tag, 'font-weight', t.headings_weight );
		} );
		TYPE_SELECTORS.forEach( function ( sel ) {
			putResponsive( sel, 'font-size', t.sizes[ sel ] );
		} );
		G.data.settings = G.data.settings || {};
		G.data.settings.breakpoints = t.framework === 'full' ? 'full' : 'slim';
		rawSet( '', 'body', 'line-height', t.line_height );
		putResponsive( ':root', '--vz-btn-p', t.tokens[ '--vz-btn-p' ] );
		[ '--vz-btn-br', '--vz-btn-fw', '--vz-input-br' ].forEach( function ( name ) {
			rawSet( '', ':root', name, t.tokens[ name ] );
		} );
	}

	function responsiveFrom( selector, prop, valid ) {
		var out = {};
		syncedBps().forEach( function ( bp ) {
			var v = get( bp, selector, prop );
			if ( v && ( ! valid || valid( v ) ) ) {
				out[ bp === '' ? 'desktop' : bp ] = v;
			}
		} );
		return out;
	}

	/** builder data -> theme payload (only what the Customizer can express) */
	function themePayload() {
		var t = { colors: {}, fonts: G.data.fonts.slice(), sizes: {}, tokens: {}, framework: settings().breakpoints };
		syncColors().forEach( function ( c ) {
			t.colors[ c.key ] = [ get( '', ':root', c.name ) || SYNC.colors[ c.key ][ 0 ], get( 'dark', ':root', c.name ) || SYNC.colors[ c.key ][ 1 ] ];
		} );
		var body = themeFontValue( get( '', 'body', 'font-family' ) );
		if ( body !== null ) {
			t.font_body = body || 'system';
		}
		var headings = themeFontValue( get( '', 'h1', 'font-family' ) );
		if ( headings !== null ) {
			t.font_headings = headings || 'inherit';
		}
		TYPE_SELECTORS.forEach( function ( sel ) {
			var sizes = responsiveFrom( sel, 'font-size', isDimension );
			if ( sizes.desktop ) {
				t.sizes[ sel ] = sizes;
			}
		} );
		var lh = get( '', 'body', 'line-height' );
		if ( /^\d*\.?\d+$/.test( lh ) ) {
			t.line_height = lh;
		}
		if ( get( '', 'h1', 'font-weight' ) ) {
			t.headings_weight = get( '', 'h1', 'font-weight' );
		}
		t.tokens[ '--vz-btn-p' ] = responsiveFrom( ':root', '--vz-btn-p' );
		[ '--vz-btn-br', '--vz-btn-fw', '--vz-input-br' ].forEach( function ( name ) {
			if ( get( '', ':root', name ) ) {
				t.tokens[ name ] = get( '', ':root', name );
			}
		} );
		return t;
	}

	/** is this declaration owned by the theme? (then the builder does not print it) */
	function isSynced( bp, selector, prop, value ) {
		if ( ! SYNC ) {
			return false;
		}
		if ( selector === ':root' ) {
			if ( ( bp === '' || bp === 'dark' ) && syncColors().some( function ( c ) {
				return c.name === prop;
			} ) ) {
				return true;
			}
			if ( prop === '--vz-btn-p' && syncedBps().indexOf( bp ) > -1 ) {
				return true;
			}
			return bp === '' && ( prop === '--vz-btn-fw' || ( ( prop === '--vz-btn-br' || prop === '--vz-input-br' ) && isDimension( value ) ) );
		}
		if ( TYPE_SELECTORS.indexOf( selector ) < 0 ) {
			return false;
		}
		if ( prop === 'font-size' ) {
			return syncedBps().indexOf( bp ) > -1 && isDimension( value );
		}
		if ( bp !== '' ) {
			return false;
		}
		if ( prop === 'font-family' ) {
			return themeFontValue( value ) !== null;
		}
		if ( prop === 'line-height' ) {
			return selector === 'body' && /^\d*\.?\d+$/.test( String( value ).trim() );
		}
		return prop === 'font-weight' && HEADINGS.indexOf( selector ) > -1;
	}

	/* ---------- framework settings ---------- */

	function settings() {
		return {
			// not chosen yet: the page's default (WordPress: its setting; the standalone builder: 5 breakpoints)
			breakpoints: ( G.data.settings.breakpoints || ( cfg.settings && cfg.settings.breakpoints ) ) === 'full' ? 'full' : 'slim',
			tokens: G.data.settings.tokens !== undefined ? !! G.data.settings.tokens : true,
		};
	}

	function setSetting( key, value ) {
		G.data.settings = settings();
		G.data.settings[ key ] = value;
		changed();
	}

	/* ---------- model ---------- */

	function get( bp, selector, prop ) {
		var s = G.data.styles;
		return ( s[ bp ] && s[ bp ][ selector ] && s[ bp ][ selector ][ prop ] ) || '';
	}

	function set( bp, selector, prop, value ) {
		var s = G.data.styles;
		value = String( value || '' ).trim().replace( /;+$/, '' );
		if ( SYNC && bp === '' && HEADINGS.indexOf( selector ) > -1 && ( prop === 'font-family' || prop === 'font-weight' ) ) {
			HEADINGS.forEach( function ( tag ) {
				rawSet( '', tag, prop, value );
			} );
			changed();
			return;
		}
		if ( value ) {
			s[ bp ] = s[ bp ] || {};
			s[ bp ][ selector ] = s[ bp ][ selector ] || {};
			s[ bp ][ selector ][ prop ] = value;
		} else if ( s[ bp ] && s[ bp ][ selector ] ) {
			delete s[ bp ][ selector ][ prop ];
			if ( ! Object.keys( s[ bp ][ selector ] ).length ) {
				delete s[ bp ][ selector ];
			}
			if ( ! Object.keys( s[ bp ] ).length ) {
				delete s[ bp ];
			}
		}
		changed();
	}

	/** value at bp inherited from wider breakpoints (desktop-first) */
	function inherited( bp, selector, prop, fallback ) {
		var idx = P.breakpoints.findIndex( function ( b ) {
			return b.key === bp;
		} );
		for ( var i = idx - 1; i >= 0; i-- ) {
			var v = get( P.breakpoints[ i ].key, selector, prop );
			if ( v ) {
				return v + '  ← ' + P.breakpoints[ i ].title;
			}
		}
		return fallback || '';
	}

	function changed() {
		apply();
		if ( G.ctx && G.ctx.onChange ) {
			G.ctx.onChange();
		}
	}

	function isDirty() {
		return JSON.stringify( G.data ) !== G.saved;
	}

	/* ---------- compile ---------- */

	function rules( bucket, onlyDarkAware, bp, forSave ) {
		var css = '';
		Object.keys( bucket || {} ).forEach( function ( selector ) {
			var decl = '';
			Object.keys( bucket[ selector ] ).forEach( function ( prop ) {
				if ( forSave && isSynced( bp, selector, prop, bucket[ selector ][ prop ] ) ) {
					return;
				}
				var isDarkAware = selector === ':root' && BUILTIN.some( function ( b ) {
					return b.name === prop && b.dark;
				} );
				if ( onlyDarkAware === undefined || onlyDarkAware === isDarkAware ) {
					decl += prop + ':' + bucket[ selector ][ prop ] + ';';
				}
			} );
			if ( decl ) {
				css += selector + '{' + decl + '}';
			}
		} );
		return css;
	}

	/** the styles the plugin prints: all but what the VARZ theme prints itself (synced settings) */
	function savedStyles() {
		var out = {};
		Object.keys( G.data.styles ).forEach( function ( bp ) {
			Object.keys( G.data.styles[ bp ] || {} ).forEach( function ( selector ) {
				Object.keys( G.data.styles[ bp ][ selector ] ).forEach( function ( prop ) {
					var value = G.data.styles[ bp ][ selector ][ prop ];
					if ( ! isSynced( bp, selector, prop, value ) ) {
						out[ bp ] = out[ bp ] || {};
						out[ bp ][ selector ] = out[ bp ][ selector ] || {};
						out[ bp ][ selector ][ prop ] = value;
					}
				} );
			} );
		} );
		return out;
	}

	/**
	 * @param {boolean} forSave leave out what the theme prints (synced settings)
	 */
	function compile( forSave ) {
		var s = G.data.styles;
		var css = '';
		// light values of tokens varz.css redefines for dark mode only apply in light mode,
		// otherwise they would override the dark defaults too
		css += rules( s[ '' ], false, '', forSave );
		var light = rules( s[ '' ], true, '', forSave );
		if ( light ) {
			css += '@media (prefers-color-scheme: light){' + light + '}';
		}
		var darkRules = s.dark ? rules( s.dark, undefined, 'dark', forSave ) : '';
		if ( darkRules ) {
			css += '@media (prefers-color-scheme: dark){' + darkRules + '}';
		}
		var max = { g: '1399px', x: '1199px', l: '991px', m: '767px', s: '575px' };
		Object.keys( max ).forEach( function ( bp ) {
			var r = rules( s[ bp ], undefined, bp, forSave );
			if ( r ) {
				css += '@media (max-width:' + max[ bp ] + '){' + r + '}';
			}
		} );
		return css;
	}

	/** "Inter:400,700" -> fonts.bunny.net stylesheet */
	function fontsUrl() {
		if ( ! G.data.fonts.length ) {
			return '';
		}
		return 'https://fonts.bunny.net/css?display=swap&family=' + G.data.fonts.map( function ( f ) {
			var parts = f.split( ':' );
			return encodeURIComponent( parts[ 0 ].trim().toLowerCase().replace( /\s+/g, '-' ) ) + ( parts[ 1 ] ? ':' + parts[ 1 ].replace( /\s+/g, '' ) : '' );
		} ).join( '|' );
	}

	function fontFamilies() {
		var list = G.data.fonts.map( function ( f ) {
			return "'" + f.split( ':' )[ 0 ].trim() + "', " + ( SYNC ? SYNC.font_stacks.system[ 1 ] : 'sans-serif' );
		} );
		if ( SYNC ) {
			Object.keys( SYNC.font_stacks ).forEach( function ( key ) {
				list.push( SYNC.font_stacks[ key ][ 1 ] );
			} );
		}
		return list;
	}

	/** live preview inside the canvas */
	function apply() {
		var doc = G.ctx && G.ctx.doc && G.ctx.doc();
		if ( ! doc ) {
			return;
		}
		// the one WordPress printed (wp_add_inline_style), else our own
		var style = doc.getElementById( 'varz-builder-global-inline-css' ) || doc.getElementById( 'varz-builder-global' );
		if ( ! style ) {
			style = doc.createElement( 'style' );
			style.id = 'varz-builder-global';
			doc.head.appendChild( style );
		}
		style.textContent = compile();

		var url = fontsUrl();
		var link = doc.getElementById( 'varz-builder-fonts-css' );
		if ( ! url && link ) {
			link.remove();
		} else if ( url ) {
			if ( ! link ) {
				link = doc.createElement( 'link' );
				link.id = 'varz-builder-fonts-css';
				link.rel = 'stylesheet';
				doc.head.appendChild( link );
			}
			if ( link.getAttribute( 'href' ) !== url ) {
				link.href = url;
			}
		}
	}

	function save() {
		if ( ! isDirty() ) {
			return Promise.resolve();
		}
		// data only: the server cleans it and builds the CSS and the fonts URL itself (includes/global.php)
		var body = { data: G.data, styles: savedStyles() };
		if ( SYNC ) {
			body.theme = themePayload();
		}
		return fetch( cfg.restRoot + 'varz-builder/v1/global', {
			method: 'POST',
			credentials: 'same-origin',
			headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': cfg.nonce },
			body: JSON.stringify( body ),
		} ).then( function ( res ) {
			return res.json().then( function ( j ) {
				if ( ! res.ok ) {
					throw new Error( ( j && j.message ) || __( 'Global settings were not saved', 'varz-builder' ) );
				}
				// the theme sanitized and stored its part - show exactly what it kept
				if ( SYNC && j.theme ) {
					applyTheme( j.theme );
					apply();
				}
				G.saved = JSON.stringify( G.data );
			} );
		} );
	}

	/* ---------- variables as style values ---------- */

	function variables( type ) {
		var list = G.data.variables.filter( function ( v ) {
			return ! type || v.type === type;
		} );
		if ( ! type || type === 'color' ) {
			// theme custom palette colors (synced, Customizer > Colors) come after the built-in ones
			var extra = syncColors().filter( function ( c ) {
				return ! BUILTIN.some( function ( b ) {
					return b.name === c.name;
				} );
			} );
			list = BUILTIN.map( function ( b ) {
				return { name: b.name, label: b.label, type: 'color' };
			} ).concat( extra.map( function ( c ) {
				return { name: c.name, label: c.label, type: 'color' };
			} ), list );
		}
		return list;
	}

	function typeOfKey( key ) {
		var def = P.byKey[ key ];
		if ( def && def.type === 'color' ) {
			return 'color';
		}
		if ( key === 'ff' ) {
			return 'font-family';
		}
		return DIMENSION_KEYS.indexOf( key ) > -1 ? 'dimension' : '';
	}

	/** var(--x) suggestions for a style key: variables of the matching type + string variables */
	function optionsFor( key, typeHint ) {
		var type = typeHint || typeOfKey( key );
		var out = [];
		if ( settings().tokens ) {
			VZB.tokens.forKey( key ).forEach( function ( name ) {
				out.push( 'var(' + name + ')' );
			} );
		}
		if ( type ) {
			variables( type ).forEach( function ( v ) {
				out.push( 'var(' + v.name + ')' );
			} );
		}
		if ( type === 'font-family' ) {
			out = out.concat( fontFamilies() );
		}
		G.data.variables.forEach( function ( v ) {
			if ( v.type === 'string' ) {
				out.push( 'var(' + v.name + ')' );
			}
		} );
		return out;
	}

	/* ---------- panel ---------- */

	function h( tag, attrs, children ) {
		return G.ctx.h( tag, attrs, children );
	}

	function field( title, bp, selector, prop, opts ) {
		opts = opts || {};
		var val = get( bp, selector, prop );
		var input = h( 'input', {
			type: 'text',
			value: val,
			list: opts.list || null,
			placeholder: opts.placeholder !== undefined ? opts.placeholder : inherited( bp, selector, prop ),
			autocomplete: 'off',
			spellcheck: 'false',
			'aria-label': title,
		} );
		var row = h( 'div', { class: 'vzb-field' + ( val ? ' is-set' : '' ) } );
		var swatch = null;
		function update( v ) {
			set( bp, selector, prop, v );
			row.classList.toggle( 'is-set', !! v.trim() );
		}
		input.addEventListener( 'input', function () {
			update( input.value );
			if ( swatch && VZB.styleAttr.hex6( input.value ) ) {
				swatch.value = VZB.styleAttr.hex6( input.value );
			}
		} );
		input.addEventListener( 'change', function () {
			if ( opts.onCommit ) {
				opts.onCommit();
			}
		} );
		if ( opts.color ) {
			var start = val || ( opts.placeholder || '' );
			swatch = h( 'input', { type: 'color', class: 'vzb-swatch', 'aria-label': sprintf( /* translators: %s: color name */ __( '%s picker', 'varz-builder' ), title ), value: VZB.styleAttr.hex6( start ) || '#000000' } );
			swatch.addEventListener( 'input', function () {
				input.value = swatch.value;
				update( swatch.value );
			} );
		}
		row.append(
			h( 'label', { title: prop }, title ),
			h( 'div', { class: 'vzb-input' }, [ input, swatch, h( 'button', { type: 'button', class: 'vzb-clear', 'aria-label': __( 'Remove', 'varz-builder' ), onclick: function () {
				input.value = '';
				update( '' );
			} }, VZB.icon( 'close' ) ) ] )
		);
		return row;
	}

	var SECTION_ICONS = { framework: 'settings', tokens: 'data-object', colors: 'palette', vars: 'data-object', typo: 'format-size', fonts: 'font-download', io: 'swap-vert' };

	function section( id, title, children, help ) {
		var open = G.ctx.openGroups[ 'g-' + id ];
		var det = h( 'details', { class: 'vzb-group', open: open === undefined ? id === 'colors' : open }, [
			h( 'summary', null, [ VZB.icon( SECTION_ICONS[ id ] || 'tune' ), h( 'span', { class: 'vzb-summary-title' }, title ) ] ),
			h( 'div', { class: 'vzb-fields' }, ( help ? [ h( 'p', { class: 'vzb-help' }, help ) ] : [] ).concat( children ) ),
		] );
		det.addEventListener( 'toggle', function () {
			G.ctx.openGroups[ 'g-' + id ] = det.open;
		} );
		return det;
	}

	function slug( label ) {
		return label.toLowerCase().trim().replace( /[^a-z0-9]+/g, '-' ).replace( /^-|-$/g, '' );
	}

	function render( panel ) {
		var bp = G.ctx.bp();
		var bpObj = P.breakpoints.find( function ( b ) {
			return b.key === bp;
		} );
		panel.textContent = '';
		if ( ! cfg.canGlobal ) {
			panel.append( h( 'div', { class: 'vzb-empty' }, [ VZB.icon( 'lock', 'vzb-empty-i' ), h( 'p', null, __( 'Only administrators can change global settings.', 'varz-builder' ) ) ] ) );
			return;
		}

		panel.append( h( 'div', { class: 'vzb-ctx' }, [
			h( 'div', { class: 'vzb-ctx-row' }, [
				h( 'strong', null, __( 'Global settings', 'varz-builder' ) ),
				h( 'span', { class: 'vzb-chip' + ( bp ? ' is-bp' : '' ) }, bpObj.title + ' ' + bpObj.hint ),
			] ),
			h( 'p', { class: 'vzb-help' }, __( 'Site-wide: applied to every page after varz.css. Saved with the Save button.', 'varz-builder' ) ),
		] ) );

		// framework variant + tokens (applied after save, the editor reloads)
		var current = settings();
		var bpSel = h( 'select', { 'aria-label': __( 'Breakpoints', 'varz-builder' ), onchange: function () {
			setSetting( 'breakpoints', bpSel.value );
			render( panel );
		} }, [
			h( 'option', { value: 'slim' }, __( 'Slim - 3 breakpoints (varz-slim.css)', 'varz-builder' ) ),
			h( 'option', { value: 'full' }, __( 'Full - 5 breakpoints (varz.css)', 'varz-builder' ) ),
		] );
		bpSel.value = current.breakpoints;
		var fw = [
			h( 'label', { class: 'vzb-dialog-label' }, __( 'Breakpoints', 'varz-builder' ) ),
			bpSel,
			h( 'p', { class: 'vzb-help' }, current.breakpoints === 'slim' ?
				__( 'Desktop, X ≤ 1199px, M ≤ 767px, S ≤ 575px. About 22% smaller CSS.', 'varz-builder' ) :
				__( 'Desktop, G ≤ 1399px, X ≤ 1199px, L ≤ 991px, M ≤ 767px, S ≤ 575px.', 'varz-builder' ) ),
			SYNC ? h( 'p', { class: 'vzb-help' }, __( 'Synced with Customizer › Layout & spacing › Breakpoints.', 'varz-builder' ) ) : null,
		];
		var doc = G.ctx.doc && G.ctx.doc();
		if ( current.breakpoints === 'slim' && doc ) {
			var lost = Array.prototype.filter.call( doc.querySelectorAll( '[data-vzb-root] [style]' ), function ( el ) {
				return /--[a-z-]+-(g|l)\s*:/.test( el.getAttribute( 'style' ) );
			} ).length;
			if ( lost ) {
				fw.push( h( 'p', { class: 'vzb-warn' }, sprintf( /* translators: %d: number of elements */ _n( '%d element on this page uses G or L breakpoint values - they are ignored with 3 breakpoints.', '%d elements on this page use G or L breakpoint values - they are ignored with 3 breakpoints.', lost, 'varz-builder' ), lost ) ) );
			}
		}
		fw.push(
			h( 'label', { class: 'vzb-check' }, [
				h( 'input', { type: 'checkbox', checked: current.tokens, onchange: function ( e ) {
					setSetting( 'tokens', e.target.checked );
					render( panel );
				} } ),
				' ' + __( 'Design tokens (varz-tokens.css, 2.5 KB)', 'varz-builder' ),
			] ),
			h( 'p', { class: 'vzb-help' }, __( 'Component tokens like var(--vz-btn-p) for global theming. Changes apply after Save - the editor reloads.', 'varz-builder' ) )
		);
		panel.append( section( 'framework', __( 'Framework', 'varz-builder' ), fw ) );

		// design tokens: override defaults site-wide, per breakpoint
		// tokens.js is generated from the framework: its group titles translated here
		var TOKEN_GROUPS = {
			Scales: __( 'Scales', 'varz-builder' ),
			Layout: __( 'Layout', 'varz-builder' ),
			Card: __( 'Card', 'varz-builder' ),
			'Button: primary': __( 'Button: primary', 'varz-builder' ),
			'Button: secondary': __( 'Button: secondary', 'varz-builder' ),
			'Button: outline': __( 'Button: outline', 'varz-builder' ),
			'Form fields: input, select, textarea': __( 'Form fields: input, select, textarea', 'varz-builder' ),
		};
		if ( current.tokens ) {
			var tokenRows = [];
			VZB.tokens.groups.forEach( function ( group ) {
				tokenRows.push( h( 'h4', { class: 'vzb-h' }, TOKEN_GROUPS[ group.title ] || group.title ) );
				group.tokens.forEach( function ( t ) {
					var tname = t[ 0 ];
					var def = t[ 1 ];
					//placeholder: the framework default for this breakpoint (responsive tokens), else overrides cascade
					var tokenDefault = def;
					P.breakpoints.forEach( function ( b, i ) {
						if ( i <= P.breakpoints.findIndex( function ( x ) {
							return x.key === bp;
						} ) && b.key && VZB.tokens.responsive[ b.key ] && VZB.tokens.responsive[ b.key ][ tname ] ) {
							tokenDefault = VZB.tokens.responsive[ b.key ][ tname ];
						}
					} );
					tokenRows.push( field( tname.replace( /^--vz-/, '' ), bp, ':root', tname, {
						color: VZB.tokens.type( def ) === 'color',
						placeholder: inherited( bp, ':root', tname, tokenDefault ),
					} ) );
				} );
			} );
			panel.append( section( 'tokens', __( 'Design tokens', 'varz-builder' ), tokenRows, __( 'Change a token and every element using it follows. Empty = framework default (shown as placeholder). Values are per breakpoint.', 'varz-builder' ) ) );
		}

		// colors - base + dark, not responsive
		if ( SYNC ) {
			var synced = syncColors().map( function ( c ) {
				return h( 'div', { class: 'vzb-var' }, [
					h( 'code', { class: 'vzb-var-name' }, c.name ),
					field( c.label, '', ':root', c.name, { color: true, placeholder: SYNC.colors[ c.key ][ 0 ] } ),
					field( c.label + ' · ' + __( 'dark', 'varz-builder' ), 'dark', ':root', c.name, { color: true, placeholder: SYNC.colors[ c.key ][ 1 ] } ),
				] );
			} );
			BUILTIN.filter( function ( b ) {
				return ! syncColors().some( function ( c ) {
					return c.name === b.name;
				} );
			} ).forEach( function ( b ) {
				synced.push( h( 'div', { class: 'vzb-var' }, [ h( 'code', { class: 'vzb-var-name' }, b.name ), field( b.label, '', ':root', b.name, { color: true, placeholder: b.light } ) ] ) );
			} );
			panel.append( section( 'colors', __( 'Colors', 'varz-builder' ), synced, __( 'Synced with the theme: Appearance › Customize › Colors. Changes here are saved to the Customizer and the other way around.', 'varz-builder' ) ) );
		} else {
		panel.append( section( 'colors', __( 'VARZ colors', 'varz-builder' ), BUILTIN.map( function ( b ) {
			var rows = [ field( b.label, '', ':root', b.name, { color: true, placeholder: b.light } ) ];
			if ( b.dark ) {
				rows.push( field( b.label + ' · ' + __( 'dark', 'varz-builder' ), 'dark', ':root', b.name, { color: true, placeholder: b.dark } ) );
			}
			return h( 'div', { class: 'vzb-var' }, [ h( 'code', { class: 'vzb-var-name' }, b.name ) ].concat( rows ) );
		} ), __( 'Override the framework palette. "dark" values apply with prefers-color-scheme: dark.', 'varz-builder' ) ) );
		}

		// custom variables
		var varRows = G.data.variables.map( function ( v, i ) {
			return h( 'div', { class: 'vzb-var' }, [
				h( 'div', { class: 'vzb-ctx-row' }, [
					h( 'code', { class: 'vzb-var-name' }, v.name ),
					h( 'span', { class: 'vzb-help' }, v.type ),
					h( 'button', { type: 'button', class: 'vzb-link', onclick: function () {
						if ( window.confirm( sprintf( /* translators: %s: CSS variable name */ __( 'Delete %1$s? Elements using var(%1$s) will fall back to their defaults.', 'varz-builder' ), v.name ) ) ) {
							G.data.variables.splice( i, 1 );
							Object.keys( G.data.styles ).forEach( function ( k ) {
								if ( G.data.styles[ k ][ ':root' ] ) {
									set( k, ':root', v.name, '' );
								}
							} );
							changed();
							render( panel );
						}
					} }, __( 'Delete', 'varz-builder' ) ),
				] ),
				field( v.label, v.type === 'color' ? '' : bp, ':root', v.name, {
					color: v.type === 'color',
					list: v.type === 'font-family' ? 'vzb-dl-ff' : null,
				} ),
			] );
		} );

		var typeSel = h( 'select', { 'aria-label': __( 'Variable type', 'varz-builder' ) }, TYPES.map( function ( t ) {
			return h( 'option', { value: t.id }, t.title );
		} ) );
		var labelIn = h( 'input', { type: 'text', placeholder: __( 'Name, e.g. Space L', 'varz-builder' ), 'aria-label': __( 'Variable name', 'varz-builder' ) } );
		var valueIn = h( 'input', { type: 'text', placeholder: __( 'Value, e.g. 40px', 'varz-builder' ), 'aria-label': __( 'Variable value', 'varz-builder' ) } );
		varRows.push( h( 'div', { class: 'vzb-var-add' }, [
			typeSel, labelIn, valueIn,
			h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				var label = labelIn.value.trim();
				var name = '--vz-' + slug( label );
				if ( ! label || name === '--vz-' ) {
					return G.ctx.toast( __( 'Enter a variable name', 'varz-builder' ), 'error' );
				}
				if ( variables().some( function ( v ) {
					return v.name === name;
				} ) ) {
					return G.ctx.toast( sprintf( /* translators: %s: variable name */ __( '%s already exists', 'varz-builder' ), name ), 'error' );
				}
				G.data.variables.push( { name: name, label: label, type: typeSel.value } );
				set( '', ':root', name, valueIn.value );
				render( panel );
			} }, __( 'Add variable', 'varz-builder' ) ),
		] ) );
		panel.append( section( 'vars', __( 'Variables', 'varz-builder' ), varRows, __( 'Typed variables are offered as values in matching style fields: dimension → spacing/size/text sizes, color → colors, font family → font-family, string → everywhere. Values are responsive (except colors).', 'varz-builder' ) ) );

		// typography
		var selSel = h( 'select', { 'aria-label': __( 'Selector', 'varz-builder' ), onchange: function () {
			G.selector = selSel.value;
			render( panel );
		} }, SELECTORS.map( function ( s ) {
			return h( 'option', { value: s }, s );
		} ) );
		selSel.value = G.selector;
		panel.append( section( 'typo', __( 'Typography', 'varz-builder' ), [ selSel ].concat( TYPO_KEYS.map( function ( k ) {
			var def = P.byKey[ k ];
			return field( def.property, bp, G.selector, def.property, { color: def.type === 'color', list: 'vzb-dl-' + k } );
		} ) ), SYNC ? __( 'Synced with Customizer › Typography: text and headings font, font sizes on Desktop / X (tablet) / M (mobile), body line height and headings weight. Headings share one font and weight. Other properties and breakpoints are builder-only.', 'varz-builder' ) : __( 'Global element styles per breakpoint. Inline VARZ styles on elements still win.', 'varz-builder' ) ) );

		// fonts
		var fontIn = h( 'input', { type: 'text', placeholder: 'Inter:400,700', 'aria-label': __( 'Font family and weights', 'varz-builder' ) } );
		panel.append( section( 'fonts', __( 'Fonts', 'varz-builder' ), G.data.fonts.map( function ( f, i ) {
			return h( 'div', { class: 'vzb-ctx-row' }, [ h( 'span', null, f ), h( 'button', { type: 'button', class: 'vzb-link', onclick: function () {
				G.data.fonts.splice( i, 1 );
				changed();
				render( panel );
			} }, __( 'Remove', 'varz-builder' ) ) ] );
		} ).concat( [ h( 'div', { class: 'vzb-add-attr' }, [ fontIn, h( 'span' ), h( 'button', { type: 'button', class: 'vzb-mini', onclick: function () {
			var f = fontIn.value.trim();
			if ( f ) {
				G.data.fonts.push( f );
				changed();
				render( panel );
			}
		} }, __( 'Add', 'varz-builder' ) ) ] ) ] ), SYNC ? __( 'Synced with Customizer › Typography › Web fonts. The theme downloads the fonts you use from fonts.bunny.net once and serves them from your site - visitors never contact a font service. Format: Family:weights.', 'varz-builder' ) : __( 'Loaded from fonts.bunny.net (GDPR friendly Google Fonts mirror). Format: Family:weights. Added families show up in font-family suggestions.', 'varz-builder' ) ) );

		// export / import
		var io = h( 'textarea', { class: 'vzb-code', rows: '6', spellcheck: 'false', placeholder: '{ "variables": [], "styles": {}, "fonts": [] }', 'aria-label': __( 'Global settings JSON', 'varz-builder' ) } );
		panel.append( section( 'io', __( 'Export / Import', 'varz-builder' ), [ io, h( 'div', { class: 'vzb-btns' }, [
			h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				io.value = JSON.stringify( G.data, null, 2 );
				io.select();
			} }, __( 'Export', 'varz-builder' ) ),
			h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				try {
					G.data = normalize( JSON.parse( io.value ) );
				} catch ( e ) {
					return G.ctx.toast( __( 'Invalid JSON', 'varz-builder' ), 'error' );
				}
				changed();
				render( panel );
				G.ctx.toast( __( 'Imported - Save to keep it', 'varz-builder' ) );
			} }, __( 'Import', 'varz-builder' ) ),
		] ) ] ) );
	}

	return {
		/** ctx: { h, doc(), bp(), toast(), onChange(), openGroups } */
		init: function ( ctx ) {
			G.ctx = ctx;
			cfg = window.varzBuilderConfig || {};
			G.data = normalize( cfg.global && cfg.global.data );
			if ( cfg.themeSync ) {
				applyTheme( cfg.themeSync );
			}
			G.saved = JSON.stringify( G.data );
			G.loadedSettings = JSON.stringify( settings() );
		},
		render: render,
		apply: apply,
		compile: compile,
		/** theme Customizer sync data (null without the VARZ theme) */
		themeSync: function () {
			return SYNC;
		},
		fontsUrl: fontsUrl,
		optionsFor: optionsFor,
		variables: variables,
		isDirty: isDirty,
		save: save,
		settings: settings,
		/** framework settings changed and saved - assets differ, the editor must reload */
		needsReload: function () {
			return ! isDirty() && JSON.stringify( settings() ) !== G.loadedSettings;
		},
		/** base value of a custom global variable (fallback for var() in markup) */
		variableValue: function ( name ) {
			return get( '', ':root', name );
		},
		data: function () {
			return G.data;
		},
	};
}() );
