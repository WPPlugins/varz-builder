/**
 * Library window: Sections, Pages and Patterns with live previews (includes/library.php sends the data).
 *
 * Performance: the data comes from the server the first time the window opens (then kept for the editor
 * session); each tab shows all its previews in ONE iframe - the site's own empty page with its styles - laid out
 * at a desktop width and scaled down to fit; every item is the real markup at 1280px, zoomed into its tile,
 * with content-visibility, so items off screen cost nothing. One more iframe shows the large preview at a device
 * width. Nothing inside a preview is focusable or clickable (inert): a tile is one button.
 *
 * VZB.libraryWindow.open( api ) - api from the editor (editor.js: openLibrary): config { url, preview },
 * restRoot, nonce, toast, isEmpty(), insertSection( html ), insertPage( html, replace ), insertPattern( html ).
 */
window.VZB = window.VZB || {};

VZB.libraryWindow = ( function () {
	var __ = wp.i18n.__;
	var sprintf = wp.i18n.sprintf;
	var _n = wp.i18n._n;
	var d = document;

	// the width previews are laid out at (tiles: zoomed into the column; the grid document itself: GRID_W wide)
	var ITEM_W = 1280;
	var GRID_W = 1400;
	var DEVICES = [
		{ key: 'desktop', width: 1280, icon: 'desktop', label: __( 'Desktop', 'varz-builder' ) },
		{ key: 'tablet', width: 768, icon: 'tablet-v', label: __( 'Tablet', 'varz-builder' ) },
		{ key: 'phone', width: 390, icon: 'mobile-v', label: __( 'Phone', 'varz-builder' ) },
	];
	var TABS = [
		{ key: 'sections', label: __( 'Sections', 'varz-builder' ) },
		{ key: 'pages', label: __( 'Pages', 'varz-builder' ) },
		{ key: 'patterns', label: __( 'Patterns', 'varz-builder' ) },
	];

	var data = null; // { categories, sections, pages, patterns } - kept for the editor session
	var loading = null;
	var api = null;
	var ui = null; // the dialog's parts (built once)
	var st = { tab: 'sections', cat: '', q: '', item: null, device: 'desktop', returnFocus: null };

	/* ---------- helpers ---------- */

	function h( tag, attrs, children ) {
		var el = d.createElement( tag );
		Object.keys( attrs || {} ).forEach( function ( k ) {
			var v = attrs[ k ];
			if ( v === null || v === undefined || v === false ) {
				return;
			}
			if ( k.slice( 0, 2 ) === 'on' ) {
				el.addEventListener( k.slice( 2 ), v );
			} else {
				el.setAttribute( k, v === true ? '' : v );
			}
		} );
		( Array.isArray( children ) ? children : [ children ] ).forEach( function ( c ) {
			if ( c !== null && c !== undefined && c !== false ) {
				el.append( c.nodeType ? c : d.createTextNode( String( c ) ) );
			}
		} );
		return el;
	}

	function esc( text ) {
		return String( text ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );
	}

	function icon( name ) {
		return VZB.icon( VZB.icons[ name ] ? name : 'stacks' );
	}

	function load() {
		if ( data ) {
			return Promise.resolve( data );
		}
		if ( ! loading ) {
			loading = fetch( api.config.url, { credentials: 'same-origin', headers: { 'X-WP-Nonce': api.nonce } } ).then( function ( res ) {
				return res.text().then( function ( text ) {
					// the standalone builder: its files' addresses absolute (a downloaded page keeps its images)
					if ( api.config.base ) {
						text = text.split( '"assets/img/library/' ).join( '"' + api.config.base + 'assets/img/library/' );
					}
					var json = JSON.parse( text );
					if ( ! res.ok ) {
						throw new Error( ( json && json.message ) || sprintf( /* translators: %s: HTTP status code */ __( 'Request failed (%s)', 'varz-builder' ), res.status ) );
					}
					// the standalone builder's library.json has no patterns: they come with its config
					json.patterns = json.patterns || api.config.patterns || [];
					data = json;
					return data;
				} );
			} ).catch( function ( err ) {
				loading = null;
				throw err;
			} );
		}
		return loading;
	}

	/** the items of a tab: { id, title, group (category label), search (text to match), html } */
	function items( tab ) {
		if ( tab === 'pages' ) {
			return data.pages.map( function ( p ) {
				return { id: p.id, title: p.title, group: '', note: p.description, search: ( p.title + ' ' + p.description ).toLowerCase(), html: p.sections.join( '\n' ), count: p.sections.length };
			} );
		}
		var cats = data.categories || {};
		return data[ tab ].map( function ( it ) {
			var group = tab === 'sections' ? ( cats[ it.category ] || it.category ) : it.category;
			return { id: it.id, title: it.title, group: group, search: ( it.title + ' ' + group + ' ' + ( it.keywords || [] ).join( ' ' ) ).toLowerCase(), html: it.html };
		} );
	}

	/** the groups of a tab in their order: sections follow the server's category order */
	function groups( tab ) {
		var list = [];
		items( tab ).forEach( function ( it ) {
			if ( it.group && list.indexOf( it.group ) < 0 ) {
				list.push( it.group );
			}
		} );
		if ( tab === 'sections' ) {
			var order = Object.keys( data.categories || {} ).map( function ( k ) {
				return data.categories[ k ];
			} );
			list.sort( function ( a, b ) {
				return ( order.indexOf( a ) + 1 || 999 ) - ( order.indexOf( b ) + 1 || 999 );
			} );
		}
		return list;
	}

	/* ---------- the dialog ---------- */

	function build() {
		var tabs = TABS.map( function ( t ) {
			return h( 'button', { type: 'button', role: 'tab', id: 'vzb-lib-tab-' + t.key, 'aria-controls': 'vzb-lib-panel', 'data-tab': t.key, onclick: function () {
				showTab( t.key );
			} }, t.label );
		} );
		var search = h( 'input', { type: 'search', class: 'vzb-search', placeholder: __( 'Search the library…', 'varz-builder' ), 'aria-label': __( 'Search the library', 'varz-builder' ), oninput: function () {
			st.q = search.value.trim().toLowerCase();
			filter();
		} } );
		var cats = h( 'nav', { class: 'vzb-lib-cats', 'aria-label': __( 'Categories', 'varz-builder' ) } );
		var status = h( 'p', { class: 'vzb-lib-status', role: 'status', 'aria-live': 'polite' } );
		var grids = h( 'div', { class: 'vzb-lib-grids' } );

		var devices = DEVICES.map( function ( dev ) {
			return h( 'button', { type: 'button', class: 'vzb-icon-btn', 'data-device': dev.key, 'aria-pressed': 'false', title: dev.label, 'aria-label': dev.label, onclick: function () {
				setDevice( dev.key );
			} }, icon( dev.icon ) );
		} );
		var detailTitle = h( 'h6', { class: 'vzb-lib-detail-title', id: 'vzb-lib-detail-title' } );
		var insertBtn = h( 'button', { type: 'button', class: 'vzb-btn vzb-btn-primary', onclick: function () {
			insert( st.item );
		} }, [ icon( 'add' ), h( 'span', null, __( 'Insert', 'varz-builder' ) ) ] );
		var stage = h( 'div', { class: 'vzb-lib-stage' } );
		var detail = h( 'div', { class: 'vzb-lib-detail', role: 'region', 'aria-labelledby': 'vzb-lib-detail-title', hidden: true }, [
			h( 'div', { class: 'vzb-lib-bar' }, [
				h( 'button', { type: 'button', class: 'vzb-btn vzb-lib-back', onclick: closeDetail }, [ icon( 'chevron' ), h( 'span', null, __( 'Back', 'varz-builder' ) ) ] ),
				detailTitle,
				h( 'div', { class: 'vzb-lib-devices', role: 'group', 'aria-label': __( 'Preview width', 'varz-builder' ) }, devices ),
				insertBtn,
			] ),
			stage,
		] );
		var ask = h( 'div', { class: 'vzb-lib-ask', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'vzb-lib-ask-text', hidden: true } );

		var dlg = h( 'dialog', { class: 'vzb-dialog vzb-lib', 'aria-labelledby': 'vzb-lib-title' }, [
			h( 'div', { class: 'vzb-lib-head' }, [
				h( 'h5', { id: 'vzb-lib-title' }, [ icon( 'stacks' ), __( 'Library', 'varz-builder' ) ] ),
				h( 'div', { class: 'vzb-lib-tabs', role: 'tablist', 'aria-label': __( 'Library', 'varz-builder' ), onkeydown: tabKeys }, tabs ),
				h( 'div', { class: 'vzb-search-wrap vzb-lib-search' }, [ VZB.icon( 'search' ), search ] ),
				h( 'button', { type: 'button', class: 'vzb-dialog-x', 'aria-label': __( 'Close', 'varz-builder' ), onclick: close }, VZB.icon( 'close' ) ),
			] ),
			h( 'div', { class: 'vzb-lib-body', id: 'vzb-lib-panel', role: 'tabpanel' }, [ cats, h( 'div', { class: 'vzb-lib-view' }, [ status, grids, detail ] ) ] ),
			ask,
		] );
		// Esc: closes the large preview / the question first, then the window
		dlg.addEventListener( 'cancel', function ( e ) {
			if ( ! ask.hidden ) {
				e.preventDefault();
				ask.hidden = true;
				( st.item ? insertBtn : search ).focus();
			} else if ( st.item ) {
				e.preventDefault();
				closeDetail();
			}
		} );
		dlg.addEventListener( 'close', function () {
			// opens on the grid next time
			st.item = null;
			st.tile = null;
			detail.hidden = true;
			ask.hidden = true;
			grids.hidden = false;
			if ( st.returnFocus && st.returnFocus.isConnected ) {
				st.returnFocus.focus();
			}
		} );
		d.body.append( dlg );
		ui = { dlg: dlg, tabs: tabs, search: search, cats: cats, status: status, grids: grids, frames: {}, detail: detail, detailTitle: detailTitle, devices: devices, insertBtn: insertBtn, stage: stage, ask: ask };
		// the frames follow the window's size
		new ResizeObserver( function () {
			fitGrid( st.tab );
			fitDetail();
		} ).observe( grids.parentNode );
	}

	function tabKeys( e ) {
		var i = TABS.findIndex( function ( t ) {
			return t.key === st.tab;
		} );
		var next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[ e.key ];
		if ( next === undefined ) {
			return;
		}
		e.preventDefault();
		next = ( next + TABS.length ) % TABS.length;
		showTab( TABS[ next ].key );
		ui.tabs[ next ].focus();
	}

	function open( editorApi ) {
		api = editorApi;
		if ( ! ui ) {
			build();
		}
		st.returnFocus = d.activeElement;
		ui.dlg.showModal();
		ui.search.focus();
		ui.status.textContent = data ? '' : __( 'Loading the library…', 'varz-builder' );
		load().then( function () {
			ui.status.textContent = '';
			showTab( st.tab );
		} ).catch( function ( err ) {
			ui.status.textContent = err.message;
		} );
	}

	function close() {
		ui.dlg.close();
	}

	function showTab( key ) {
		st.tab = key;
		st.cat = '';
		if ( st.item ) {
			closeDetail();
		}
		ui.tabs.forEach( function ( b ) {
			var on = b.getAttribute( 'data-tab' ) === key;
			b.setAttribute( 'aria-selected', on ? 'true' : 'false' );
			b.tabIndex = on ? 0 : -1;
		} );
		ui.dlg.querySelector( '#vzb-lib-panel' ).setAttribute( 'aria-labelledby', 'vzb-lib-tab-' + key );
		if ( ! data ) {
			return;
		}
		renderCats();
		Object.keys( ui.frames ).forEach( function ( k ) {
			ui.frames[ k ].wrap.hidden = k !== key;
		} );
		if ( ! ui.frames[ key ] ) {
			gridFrame( key );
		} else {
			fitGrid( key );
			filter();
		}
	}

	function renderCats() {
		var list = groups( st.tab );
		ui.cats.textContent = '';
		ui.cats.hidden = ! list.length;
		var all = items( st.tab );
		[ '' ].concat( list ).forEach( function ( g ) {
			var count = g ? all.filter( function ( it ) {
				return it.group === g;
			} ).length : all.length;
			ui.cats.append( h( 'button', { type: 'button', 'aria-pressed': st.cat === g ? 'true' : 'false', onclick: function () {
				st.cat = g;
				ui.cats.querySelectorAll( 'button' ).forEach( function ( b ) {
					b.setAttribute( 'aria-pressed', b === this ? 'true' : 'false' );
				}, this );
				filter();
			} }, [ h( 'span', null, g || __( 'All', 'varz-builder' ) ), h( 'small', null, String( count ) ) ] ) );
		} );
	}

	/* ---------- the grid: one document per tab ---------- */

	/** an iframe on the site's empty page (its styles), filled with markup once it has loaded */
	function previewFrame( title, onload ) {
		var frame = h( 'iframe', { title: title } );
		frame.addEventListener( 'load', function () {
			var doc = frame.contentDocument;
			if ( ! doc || ! doc.getElementById( 'vzbl-root' ) ) {
				return;
			}
			doc.head.append( Object.assign( doc.createElement( 'style' ), { textContent: FRAME_CSS } ) );
			// the tiles in the editor's colors (light / dark like the rest of the builder)
			var cs = getComputedStyle( ui.dlg );
			[ [ 'bg', 'bg' ], [ 'tile', 'light' ], [ 'text', 'dark' ], [ 'muted', 'muted' ] ].forEach( function ( pair ) {
				doc.documentElement.style.setProperty( '--vzbl-' + pair[ 0 ], cs.getPropertyValue( '--vz-c-' + pair[ 1 ] ).trim() );
			} );
			// Esc inside the frame closes like outside of it (keys stay in the frame's document)
			doc.addEventListener( 'keydown', function ( e ) {
				if ( e.key === 'Escape' ) {
					e.preventDefault();
					if ( ui.dlg.dispatchEvent( new Event( 'cancel', { cancelable: true } ) ) ) {
						close();
					}
				}
			} );
			onload( doc );
		}, { once: true } );
		frame.src = api.config.preview;
		return frame;
	}

	// inside the preview documents: the grid of tiles, previews shown as they are after their entrances
	var FRAME_CSS = [
		'html,body{margin:0;padding:0;background:transparent;min-height:0}',
		'body.vzbl-grid-doc{padding:28px 32px 40px;background:var(--vzbl-bg,#f3f4f6);color-scheme:normal}',
		'.vzbl-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px;align-items:start}',
		'.vzbl-item{position:relative;display:block;margin:0;padding:0;border:0;border-radius:12px;background:var(--vzbl-tile,#fff);color:var(--vzbl-text,#1f2328);font:600 21px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:start;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.2),0 0 0 1px rgba(127,127,127,.2);content-visibility:auto;contain-intrinsic-size:auto 430px auto 320px;transition:box-shadow .15s,transform .15s}',
		'.vzbl-item:hover,.vzbl-item:focus-visible{box-shadow:0 12px 30px -12px rgba(0,0,0,.35),0 0 0 3px #3b82f6;outline:none;transform:translateY(-2px)}',
		'.vzbl-item[hidden]{display:none}',
		'.vzbl-thumb{display:block;overflow:hidden;border-radius:12px 12px 0 0;max-height:var(--vzbl-max,560px);pointer-events:none;background:var(--vz-c-light,#fff)}',
		'.vzbl-pages .vzbl-thumb{--vzbl-max:640px;-webkit-mask-image:linear-gradient(#000 85%,transparent);mask-image:linear-gradient(#000 85%,transparent)}',
		'.vzbl-scale{width:' + ITEM_W + 'px;zoom:var(--vzbl-zoom,.33)}',
		'.vzbl-name{display:flex;justify-content:space-between;gap:12px;padding:14px 18px 16px}',
		'.vzbl-name small{font-weight:400;color:var(--vzbl-muted,#6b7280);white-space:nowrap}',
		'.vzbl-note{display:block;padding:0 18px 18px;margin-top:-8px;font-weight:400;font-size:18px;color:var(--vzbl-muted,#6b7280)}',
		'.vzbl-empty{grid-column:1/-1;padding:60px;text-align:center;font:400 22px system-ui,sans-serif;color:var(--vzbl-muted,#6b7280)}',
		'.vzbl-thumb *,.vzbl-thumb *::before,.vzbl-thumb *::after{transition:none!important;animation-play-state:paused!important}',
		'body.vzbl-detail-doc{background:var(--vz-c-light,#fff)}',
	].join( '\n' );

	/** previews show the end state of entrances (varz.js only watches what the page had when it loaded) */
	function revealed( root ) {
		root.querySelectorAll( '[data-vz-event]' ).forEach( function ( el ) {
			el.classList.add( 'vz' );
		} );
	}

	function gridFrame( tab ) {
		var wrap = h( 'div', { class: 'vzb-lib-frame' } );
		ui.grids.append( wrap );
		var frame = previewFrame( sprintf( /* translators: %s: tab name, e.g. "Sections" */ __( '%s previews', 'varz-builder' ), TABS.find( function ( t ) {
			return t.key === tab;
		} ).label ), function ( doc ) {
			doc.body.classList.add( 'vzbl-grid-doc', 'vzbl-' + tab );
			var list = items( tab );
			var html = list.map( function ( it, i ) {
				var meta = tab === 'pages' ? sprintf( /* translators: %d: number of sections */ _n( '%d section', '%d sections', it.count, 'varz-builder' ), it.count ) : it.group;
				return '<div class="vzbl-item" role="button" tabindex="0" data-i="' + i + '" aria-label="' + esc( it.title ) + '">' +
					'<div class="vzbl-thumb" inert><div class="vzbl-scale">' + it.html + '</div></div>' +
					'<span class="vzbl-name">' + esc( it.title ) + ( meta ? '<small>' + esc( meta ) + '</small>' : '' ) + '</span>' +
					( it.note ? '<span class="vzbl-note">' + esc( it.note ) + '</span>' : '' ) + '</div>';
			} ).join( '' );
			var root = doc.getElementById( 'vzbl-root' );
			root.innerHTML = '<div class="vzbl-grid">' + html + '<p class="vzbl-empty" hidden>' + esc( __( 'Nothing found.', 'varz-builder' ) ) + '</p></div>';
			revealed( root );
			bindGrid( doc, list );
			ui.frames[ tab ].doc = doc;
			zoomTiles( tab );
			filter();
		} );
		wrap.append( frame );
		ui.frames[ tab ] = { wrap: wrap, frame: frame, doc: null };
		fitGrid( tab );
	}

	function bindGrid( doc, list ) {
		function itemOf( e ) {
			var el = e.target.closest && e.target.closest( '.vzbl-item' );
			return el ? list[ +el.getAttribute( 'data-i' ) ] : null;
		}
		// click: the large preview - a moment later, so a double click (insert) is not taken for it
		var timer = 0;
		doc.addEventListener( 'click', function ( e ) {
			var it = itemOf( e );
			clearTimeout( timer );
			if ( it && e.detail < 2 ) {
				var tile = e.target.closest( '.vzbl-item' );
				timer = setTimeout( function () {
					openDetail( it, tile );
				}, 250 );
			}
		} );
		doc.addEventListener( 'dblclick', function ( e ) {
			var it = itemOf( e );
			clearTimeout( timer );
			if ( it ) {
				e.preventDefault();
				insert( it );
			}
		} );
		// no text selection by double clicks
		doc.addEventListener( 'mousedown', function ( e ) {
			if ( e.detail > 1 && itemOf( e ) ) {
				e.preventDefault();
			}
		} );
		doc.addEventListener( 'keydown', function ( e ) {
			var el = e.target.closest && e.target.closest( '.vzbl-item' );
			if ( ! el ) {
				return;
			}
			if ( e.key === 'Enter' || e.key === ' ' ) {
				e.preventDefault();
				openDetail( list[ +el.getAttribute( 'data-i' ) ], el );
				return;
			}
			// arrows: the next visible tile (3 per row)
			var step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[ e.key ];
			if ( ! step ) {
				return;
			}
			var visible = Array.prototype.filter.call( doc.querySelectorAll( '.vzbl-item' ), function ( t ) {
				return ! t.hidden;
			} );
			var next = visible[ visible.indexOf( el ) + step ];
			if ( next ) {
				e.preventDefault();
				next.focus();
			}
		} );
	}

	/** tiles: the 1280px markup zoomed into the column */
	function zoomTiles( tab ) {
		var f = ui.frames[ tab ];
		var tile = f && f.doc && f.doc.querySelector( '.vzbl-item' );
		if ( tile ) {
			f.doc.documentElement.style.setProperty( '--vzbl-zoom', String( Math.round( tile.getBoundingClientRect().width / ITEM_W * 1000 ) / 1000 ) );
		}
	}

	/** the grid document is GRID_W wide (desktop layouts in the tiles), scaled to the window */
	function fitGrid( tab ) {
		var f = ui && ui.frames[ tab ];
		if ( ! f ) {
			return;
		}
		var box = ui.grids.getBoundingClientRect();
		if ( ! box.width ) {
			return;
		}
		var k = Math.min( 1, box.width / GRID_W );
		f.frame.style.width = GRID_W + 'px';
		f.frame.style.height = Math.ceil( box.height / k ) + 'px';
		f.frame.style.transform = 'scale(' + k + ')';
	}

	function filter() {
		var f = ui.frames[ st.tab ];
		if ( ! f || ! f.doc ) {
			return;
		}
		var list = items( st.tab );
		var shown = 0;
		f.doc.querySelectorAll( '.vzbl-item' ).forEach( function ( el ) {
			var it = list[ +el.getAttribute( 'data-i' ) ];
			var on = ( ! st.cat || it.group === st.cat ) && ( ! st.q || st.q.split( /\s+/ ).every( function ( w ) {
				return it.search.indexOf( w ) > -1;
			} ) );
			el.hidden = ! on;
			shown += on ? 1 : 0;
		} );
		f.doc.querySelector( '.vzbl-empty' ).hidden = shown > 0;
		f.doc.scrollingElement.scrollTop = 0;
		/* translators: %d: number of items shown */
		ui.status.textContent = st.q ? sprintf( _n( '%d result', '%d results', shown, 'varz-builder' ), shown ) : '';
	}

	/* ---------- the large preview ---------- */

	function openDetail( it, tile ) {
		st.item = it;
		st.tile = tile;
		ui.detailTitle.textContent = it.title;
		ui.grids.hidden = true;
		ui.detail.hidden = false;
		if ( ! ui.detailFrame ) {
			ui.detailFrame = previewFrame( __( 'Large preview', 'varz-builder' ), function ( doc ) {
				doc.body.classList.add( 'vzbl-detail-doc' );
				ui.detailDoc = doc;
				fillDetail();
			} );
			ui.stage.append( ui.detailFrame );
		} else {
			fillDetail();
		}
		setDevice( st.device );
		ui.insertBtn.focus();
	}

	function fillDetail() {
		if ( ! ui.detailDoc || ! st.item ) {
			return;
		}
		var root = ui.detailDoc.getElementById( 'vzbl-root' );
		root.innerHTML = st.item.html;
		// the entrances run as on the page
		ui.detailDoc.defaultView.requestAnimationFrame( function () {
			revealed( root );
		} );
		ui.detailDoc.scrollingElement.scrollTop = 0;
	}

	function closeDetail() {
		var tile = st.tile;
		st.item = null;
		st.tile = null;
		ui.detail.hidden = true;
		ui.ask.hidden = true;
		ui.grids.hidden = false;
		fitGrid( st.tab );
		if ( tile && tile.isConnected ) {
			tile.focus();
		}
	}

	function setDevice( key ) {
		st.device = key;
		ui.devices.forEach( function ( b ) {
			b.setAttribute( 'aria-pressed', b.getAttribute( 'data-device' ) === key ? 'true' : 'false' );
		} );
		fitDetail();
	}

	/** the preview frame at the device width, scaled down when the window is narrower */
	function fitDetail() {
		if ( ! ui || ! ui.detailFrame || ui.detail.hidden ) {
			return;
		}
		var width = DEVICES.find( function ( dev ) {
			return dev.key === st.device;
		} ).width;
		var box = ui.stage.getBoundingClientRect();
		var k = Math.min( 1, ( box.width - 32 ) / width );
		var frame = ui.detailFrame;
		frame.style.width = width + 'px';
		frame.style.height = Math.floor( ( box.height - 16 ) / k ) + 'px';
		frame.style.transform = 'scale(' + k + ')';
		frame.style.marginInline = Math.max( 0, ( box.width - width * k ) / 2 ) + 'px';
	}

	/* ---------- insert ---------- */

	function insert( it ) {
		if ( ! it ) {
			return;
		}
		if ( st.tab === 'pages' && ! api.isEmpty() ) {
			return askPage( it );
		}
		done( it, false );
	}

	function done( it, replace ) {
		var tab = st.tab;
		close();
		if ( tab === 'sections' ) {
			api.insertSection( it.html );
		} else if ( tab === 'pages' ) {
			api.insertPage( it.html, replace );
		} else {
			api.insertPattern( it.html );
		}
		/* translators: %s: name of what was inserted */
		api.toast( sprintf( __( 'Inserted: %s', 'varz-builder' ), it.title ), 'success' );
	}

	/** a page onto a page with content: replace it, or add at the end */
	function askPage( it ) {
		var ask = ui.ask;
		var first = h( 'button', { type: 'button', class: 'vzb-dialog-ok', onclick: function () {
			done( it, false );
		} }, __( 'Add at the end', 'varz-builder' ) );
		ask.textContent = '';
		ask.append(
			h( 'p', { id: 'vzb-lib-ask-text' }, sprintf( /* translators: %s: page name */ __( 'The page already has content. Add the sections of "%s" at the end, or replace the content?', 'varz-builder' ), it.title ) ),
			h( 'div', { class: 'vzb-dialog-foot' }, [
				h( 'button', { type: 'button', class: 'vzb-dialog-cancel', onclick: function () {
					ask.hidden = true;
					( st.item ? ui.insertBtn : ui.search ).focus();
				} }, __( 'Cancel', 'varz-builder' ) ),
				h( 'button', { type: 'button', class: 'vzb-dialog-cancel', onclick: function () {
					done( it, true );
				} }, __( 'Replace content', 'varz-builder' ) ),
				first,
			] )
		);
		ask.hidden = false;
		first.focus();
	}

	return { open: open };
}() );
