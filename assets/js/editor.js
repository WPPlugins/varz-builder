/**
 * VARZ Builder editor.
 *
 * The canvas iframe is the real front-end page. Only [data-vzb-root] (the post content) is editable.
 * Every style change is written straight into the element's style attribute (VZB.styleAttr) and
 * every field is populated by reading it back - the markup is the single source of truth.
 * History, clipboard and UI state live in memory only; saving sends the root markup to post_content.
 */
( function () {
	'use strict';

	var cfg = window.varzBuilderConfig;
	// translations: wp-i18n, text domain varz-builder (wp_set_script_translations)
	var __ = wp.i18n.__;
	var _n = wp.i18n._n;
	var sprintf = wp.i18n.sprintf;
	var P = VZB.props;
	/** text for an HTML attribute */
	function attr( text ) {
		return String( text ).replace( /&/g, '&amp;' ).replace( /"/g, '&quot;' ).replace( /</g, '&lt;' );
	}
	var SA = VZB.styleAttr;
	// prefixed sites (--vz-p): the builder works with plain names - converted when markup comes in and goes out
	var V = VZB.vars;
	var d = document;

	// elements that can not have (editable) children
	var VOID = [ 'area', 'br', 'col', 'embed', 'hr', 'img', 'input', 'source', 'track', 'wbr', 'iframe', 'video', 'audio', 'canvas', 'textarea', 'select', 'svg', 'picture', 'object' ];
	// drop "inside" and click-insert "inside" are allowed for these
	var CONTAINERS = [ 'div', 'section', 'article', 'aside', 'header', 'footer', 'main', 'nav', 'figure', 'form', 'ul', 'ol', 'li', 'blockquote', 'details', 'fieldset', 'dl', 'dd', 'td', 'th', 'label' ];
	var TAGS = [ 'div', 'section', 'article', 'aside', 'header', 'footer', 'main', 'nav', 'figure', 'figcaption', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'a', 'button', 'strong', 'em', 'small', 'blockquote', 'ul', 'ol', 'li', 'pre', 'code', 'label', 'form' ];
	var VZ_TARGETS = [ 'self', 'parent', 'grandparent', 'child', 'prev', 'next', 'children', 'siblings', 'parentSiblings', 'siblingsChildren', 'parentSiblingsChildren', 'selector', 'selectorSiblings' ];
	// attributes with their own controls in the Element panel
	var OWN_ATTRS = [ 'style', 'id', 'class', 'href', 'target', 'rel', 'src', 'alt', 'data-varz-show', 'data-varz-posts', 'data-varz-toc', 'data-varz-breadcrumbs', 'data-varz-share', 'data-varz-follow', 'data-varz-form-to', 'data-varz-form-success', 'data-varz-form-error', 'data-varz', 'data-vz-toggle', 'data-vz-activate', 'data-vz-deactivate', 'data-vz-deactivate-on', 'data-vz-selector', 'data-vz-self-deactivation', 'data-vz-open', 'data-vz-open-repeat' ];

	var S = {
		frame: null, win: null, doc: null, root: null, ui: null,
		selected: null, hovered: null, editing: null,
		bp: '', state: '', preview: false, tab: 'add',
		history: [], hIndex: -1, savedHtml: '', commitTimer: 0,
		saving: false, status: cfg.status, title: cfg.title, savedTitle: cfg.title,
		drag: null, drop: null,
		clipboard: '', styleClipboard: null, multi: new Set(), templates: null,
		openGroups: { spacing: true, size: true, layout: true },
		treeRows: new Map(), treeTimer: 0, collapsed: new WeakSet(),
	};

	/* ---------- helpers ---------- */

	function $( sel, ctx ) {
		return ( ctx || d ).querySelector( sel );
	}

	function h( tag, attrs, children ) {
		var el = d.createElement( tag );
		if ( attrs ) {
			Object.keys( attrs ).forEach( function ( k ) {
				var v = attrs[ k ];
				if ( v === null || v === undefined || v === false ) {
					return;
				}
				if ( k.slice( 0, 2 ) === 'on' ) {
					el.addEventListener( k.slice( 2 ), v );
				} else if ( k === 'value' ) {
					el.value = v;
				} else {
					el.setAttribute( k, v === true ? '' : v );
				}
			} );
		}
		( Array.isArray( children ) ? children : [ children ] ).forEach( function ( c ) {
			if ( c === null || c === undefined || c === false ) {
				return;
			}
			el.append( c.nodeType ? c : d.createTextNode( String( c ) ) );
		} );
		return el;
	}

	/**
	 * A field's label: tied to its control (an id if it has none); a control that is a group of several
	 * (checkboxes ...) gets role="group" named by the label instead.
	 */
	var fieldIds = 0;
	function fieldLabel( text, control ) {
		var id = 'vzb-c' + ( ++fieldIds );
		if ( control && control.matches && control.matches( 'input, select, textarea' ) ) {
			control.id = control.id || id;
			return h( 'label', { for: control.id }, text );
		}
		if ( control && control.setAttribute ) {
			control.setAttribute( 'role', 'group' );
			control.setAttribute( 'aria-labelledby', id );
		}
		return h( 'span', { class: 'vzb-label', id: id }, text );
	}

	function toast( msg, type, ms ) {
		var t = $( '#vzb-toast' );
		t.textContent = msg;
		t.className = 'vzb-toast is-shown' + ( type ? ' is-' + type : '' );
		clearTimeout( toast.timer );
		toast.timer = setTimeout( function () {
			t.className = 'vzb-toast';
		}, ms || 2500 );
	}

	function debounce( fn, ms ) {
		var timer;
		return function () {
			clearTimeout( timer );
			timer = setTimeout( fn, ms );
		};
	}

	function isVoid( el ) {
		return VOID.indexOf( el.localName ) > -1;
	}

	function isContainer( el ) {
		return el === S.root || CONTAINERS.indexOf( el.localName ) > -1;
	}

	function inRoot( el ) {
		return !! el && el.nodeType === 1 && el !== S.root && S.root.contains( el );
	}

	/** Clicks inside inline SVG select the whole (outermost) SVG - inside an Icon element: the element */
	function normalize( el ) {
		if ( el && el.nodeType !== 1 ) {
			el = el.parentElement;
		}
		var icon = el && el.closest && el.closest( '[data-vz-icon]' );
		if ( icon && S.root.contains( icon ) ) {
			return icon;
		}
		var svg = el && el.closest && el.closest( 'svg' );
		while ( svg && svg.parentElement && svg.parentElement.closest( 'svg' ) ) {
			svg = svg.parentElement.closest( 'svg' );
		}
		return svg && S.root.contains( svg ) ? svg : el;
	}

	function label( el ) {
		if ( el.hasAttribute( 'data-vz-overlay' ) ) {
			return __( 'overlay', 'varz-builder' );
		}
		if ( el.hasAttribute( 'data-vz-icon' ) ) {
			return __( 'icon', 'varz-builder' ) + ': ' + el.getAttribute( 'data-vz-icon' );
		}
		var s = el.localName;
		if ( el.id ) {
			s += '#' + el.id;
		}
		var cls = savedClass( el ).split( /\s+/ ).filter( Boolean );
		if ( cls.length ) {
			s += '.' + cls[ 0 ];
		}
		return s;
	}

	function pathOf( el ) {
		var path = [];
		while ( el && el !== S.root ) {
			path.unshift( Array.prototype.indexOf.call( el.parentElement.children, el ) );
			el = el.parentElement;
		}
		return el === S.root ? path : null;
	}

	function byPath( path ) {
		if ( ! path || ! path.length ) {
			return null;
		}
		var el = S.root;
		for ( var i = 0; i < path.length && el; i++ ) {
			el = el.children[ path[ i ] ];
		}
		return el || null;
	}

	function parseNodes( html ) {
		var t = S.doc.createElement( 'template' );
		t.innerHTML = html.trim();
		return Array.prototype.filter.call( t.content.childNodes, function ( n ) {
			return n.nodeType === 1 || ( n.nodeType === 3 && n.textContent.trim() );
		} );
	}

	/**
	 * New markup (insert, paste, duplicate) must not reuse ids of the page: tabs, modals etc. find their
	 * targets by id (data-vz-selector="#tab-1"). Ids that are taken get a new suffix, and references
	 * inside the new markup follow - references to ids outside it stay as they are.
	 */
	var ID_REFS = [ 'data-vz-selector', 'href', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'for', 'list', 'form' ];

	function uniqueIds( nodes ) {
		var renamed = {};
		var seen = {};
		var els = [];
		nodes.forEach( function ( n ) {
			if ( n.nodeType === 1 ) {
				els.push( n );
				els.push.apply( els, n.querySelectorAll( '*' ) );
			}
		} );
		els.forEach( function ( el ) {
			var id = el.id;
			if ( ! id ) {
				return;
			}
			if ( seen[ id ] || ( S.doc && S.doc.getElementById( id ) ) ) {
				var base = id.replace( /-[a-z0-9]{4}$/, '' );
				var next;
				do {
					next = base + '-' + Math.random().toString( 36 ).slice( 2, 6 );
				} while ( seen[ next ] || S.doc.getElementById( next ) );
				renamed[ id ] = next;
				el.id = next;
				id = next;
			}
			seen[ id ] = true;
		} );
		if ( ! Object.keys( renamed ).length ) {
			return;
		}
		els.forEach( function ( el ) {
			ID_REFS.forEach( function ( attr ) {
				var value = el.getAttribute( attr );
				if ( ! value ) {
					return;
				}
				var next = value;
				Object.keys( renamed ).forEach( function ( old ) {
					var esc = old.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );
					if ( attr === 'data-vz-selector' || attr === 'href' ) {
						next = next.replace( new RegExp( '#' + esc + '(?![\\w-])', 'g' ), '#' + renamed[ old ] );
					} else {
						next = next.split( /\s+/ ).map( function ( part ) {
							return part === old ? renamed[ old ] : part;
						} ).join( ' ' );
					}
				} );
				if ( next !== value ) {
					el.setAttribute( attr, next );
				}
			} );
		} );
	}

	function placeNodes( nodes, target, pos ) {
		if ( pos === 'before' ) {
			target.before.apply( target, nodes );
		} else if ( pos === 'after' ) {
			target.after.apply( target, nodes );
		} else if ( pos === 'prepend' ) {
			target.prepend.apply( target, nodes );
		} else {
			target.append.apply( target, nodes );
		}
	}

	/* ---------- history ---------- */

	function snapshot() {
		if ( ! S.root.querySelector( REVEALED + ',' + PREVIEW ) ) {
			return S.root.innerHTML;
		}
		var copy = S.root.cloneNode( true );
		cleanReveal( copy );
		dropPreviews( copy );
		return copy.innerHTML;
	}

	/* ---------- dynamic elements: a preview from the server inside, never saved ---------- */

	var PREVIEW = '[data-vzb-preview]';
	var previewKeys = new WeakMap();

	function dropPreviews( container ) {
		Array.prototype.forEach.call( container.querySelectorAll( PREVIEW ), function ( n ) {
			n.remove();
		} );
	}

	function jsonAttr( el, name ) {
		try {
			var v = JSON.parse( el.getAttribute( name ) || '{}' );
			return v && 'object' === typeof v ? v : {};
		} catch ( e ) {
			return {};
		}
	}

	/** Posts placeholders: the rendered items as a preview (again when their settings changed) */
	function hydratePosts( force ) {
		if ( ! S.root ) {
			return;
		}
		hydrateDynamic( force );
		Array.prototype.forEach.call( S.root.querySelectorAll( '[data-varz-posts]' ), function ( el ) {
			var key = el.getAttribute( 'data-varz-posts' ) || '';
			if ( ! force && previewKeys.get( el ) === key && el.querySelector( PREVIEW ) ) {
				return;
			}
			previewKeys.set( el, key );
			var attrs = jsonAttr( el, 'data-varz-posts' );
			attrs.style = '';
			fetch( cfg.restRoot + 'wp/v2/block-renderer/varz/posts?context=edit', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': cfg.nonce },
				body: JSON.stringify( { attributes: attrs } ),
			} ).then( function ( res ) {
				return res.json();
			} ).then( function ( json ) {
				if ( previewKeys.get( el ) !== key || ! el.isConnected ) {
					return;
				}
				var box = S.doc.createElement( 'div' );
				box.setAttribute( 'data-vzb-preview', '' );
				box.innerHTML = json && json.rendered ? V.plainHtml( json.rendered ) : '<p style="--c:var(--vz-c-muted);">' + __( 'No items to show.', 'varz-builder' ) + '</p>';
				dropPreviews( el );
				el.appendChild( box );
			} ).catch( function () {} );
		} );
	}

	/* TOC, breadcrumbs, share, follow (includes/dynamic-elements.php): the server's markup as a preview */
	var DYNAMIC = [ 'toc', 'breadcrumbs', 'share', 'follow' ];

	/** the dynamic element type of an element ('toc' ...), '' for others */
	function dynamicType( el ) {
		return DYNAMIC.filter( function ( type ) {
			return el.hasAttribute && el.hasAttribute( 'data-varz-' + type );
		} )[ 0 ] || '';
	}

	function hydrateDynamic( force ) {
		var sel = DYNAMIC.map( function ( type ) {
			return '[data-varz-' + type + ']';
		} ).join( ',' );
		var page = null;
		Array.prototype.forEach.call( S.root.querySelectorAll( sel ), function ( el ) {
			var type = dynamicType( el );
			var settings = jsonAttr( el, 'data-varz-' + type );
			var body = { type: type, settings: settings, post: cfg.postId };
			// the TOC: the page without previews (its headings - again when they change)
			if ( 'toc' === type ) {
				if ( null === page ) {
					var copy = S.root.cloneNode( true );
					dropPreviews( copy );
					page = copy.innerHTML;
				}
				body.content = page;
			}
			var key = JSON.stringify( body );
			if ( ! force && previewKeys.get( el ) === key && el.querySelector( PREVIEW ) ) {
				return;
			}
			previewKeys.set( el, key );
			fetch( cfg.restRoot + 'varz-builder/v1/dynamic', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': cfg.nonce },
				body: key,
			} ).then( function ( res ) {
				return res.json();
			} ).then( function ( json ) {
				if ( previewKeys.get( el ) !== key || ! el.isConnected ) {
					return;
				}
				var box = S.doc.createElement( 'div' );
				box.setAttribute( 'data-vzb-preview', '' );
				box.innerHTML = json && json.rendered ? V.plainHtml( json.rendered ) : '<p style="--c:var(--vz-c-muted);--fs:14px;">' + (
					'toc' === type ? __( 'Table of contents: add headings to the page.', 'varz-builder' )
						: 'breadcrumbs' === type ? __( 'Breadcrumbs: not shown on the front page.', 'varz-builder' )
							: __( 'No links to show.', 'varz-builder' ) ) + '</p>';
				dropPreviews( el );
				el.appendChild( box );
			} ).catch( function () {} );
		} );
	}

	/* ---------- hidden interactive parts (tabs, accordions, popups) shown while editing ---------- */

	// .vz added / removed only for editing - marked, never part of the saved markup
	var VZ_ADDED = 'data-vzb-vz-added';
	var VZ_REMOVED = 'data-vzb-vz-removed';
	var REVEALED = '[' + VZ_ADDED + '],[' + VZ_REMOVED + ']';

	/** class attribute as saved (without editing-only .vz changes) */
	function savedClass( el ) {
		var cls = ( el.getAttribute( 'class' ) || '' ).trim().split( /\s+/ ).filter( function ( c ) {
			return c && c !== 'vz';
		} );
		if ( savedVz( el ) ) {
			cls.push( 'vz' );
		}
		return cls.join( ' ' );
	}

	function cleanReveal( container ) {
		var els = Array.prototype.slice.call( container.querySelectorAll( REVEALED ) );
		if ( container.matches && container.matches( REVEALED ) ) {
			els.push( container );
		}
		els.forEach( function ( el ) {
			if ( el.hasAttribute( VZ_ADDED ) ) {
				el.classList.remove( 'vz' );
				el.removeAttribute( VZ_ADDED );
			} else {
				el.classList.add( 'vz' );
				el.removeAttribute( VZ_REMOVED );
			}
			if ( el.getAttribute( 'class' ) === '' ) {
				el.removeAttribute( 'class' );
			}
		} );
	}

	/** markup of an element without editing-only state (copy, cut, templates, Edit HTML) */
	function cleanHtml( el ) {
		var copy = el.cloneNode( true );
		cleanReveal( copy );
		dropPreviews( copy );
		return copy.outerHTML;
	}

	/** saved state of the .vz class, whatever is shown while editing */
	function savedVz( el ) {
		return el.hasAttribute( VZ_ADDED ) ? false : ( el.hasAttribute( VZ_REMOVED ) ? true : el.classList.contains( 'vz' ) );
	}

	function unreveal() {
		if ( S.root ) {
			cleanReveal( S.root );
		}
	}

	function isHiddenEl( el ) {
		var cs = S.win.getComputedStyle( el );
		return cs.display === 'none' || cs.visibility === 'hidden' || parseFloat( cs.opacity ) === 0;
	}

	function vzOn( el ) {
		if ( el.hasAttribute( VZ_REMOVED ) ) {
			el.removeAttribute( VZ_REMOVED );
			el.classList.add( 'vz' );
		} else if ( ! el.classList.contains( 'vz' ) ) {
			el.classList.add( 'vz' );
			el.setAttribute( VZ_ADDED, '' );
		}
	}

	function vzOff( el ) {
		if ( el.hasAttribute( VZ_ADDED ) ) {
			el.removeAttribute( VZ_ADDED );
			el.classList.remove( 'vz' );
		} else if ( el.classList.contains( 'vz' ) ) {
			el.classList.remove( 'vz' );
			el.setAttribute( VZ_REMOVED, '' );
		}
		if ( el.getAttribute( 'class' ) === '' ) {
			el.removeAttribute( 'class' );
		}
	}

	/**
	 * Activate an element the way a click on the page would: it gets .vz, its active siblings lose it
	 * (other tab panels, other accordion items) and activators pointing at it by selector light up.
	 */
	function activateForEditing( el ) {
		Array.prototype.forEach.call( el.parentElement ? el.parentElement.children : [], function ( sib ) {
			if ( sib !== el && sib.classList.contains( 'vz' ) ) {
				vzOff( sib );
			}
		} );
		vzOn( el );
		if ( el.id ) {
			S.root.querySelectorAll( '[data-vz-selector]' ).forEach( function ( btn ) {
				if ( btn.getAttribute( 'data-vz-selector' ).split( ',' ).map( function ( x ) {
					return x.trim();
				} ).indexOf( '#' + el.id ) > -1 && ( btn.getAttribute( 'data-vz-activate' ) || '' ).split( ',' ).indexOf( 'self' ) > -1 ) {
					Array.prototype.forEach.call( btn.parentElement.children, function ( sib ) {
						if ( sib !== btn && sib.classList.contains( 'vz' ) ) {
							vzOff( sib );
						}
					} );
					vzOn( btn );
				}
			} );
		}
	}

	/** show a hidden element: its own .vz, else the parent's or grandparent's (--p-vz-d, --a-vz-d) */
	function showForEditing( el ) {
		var chain = [];
		for ( var n = el; n && n !== S.root; n = n.parentElement ) {
			chain.unshift( n );
		}
		chain.forEach( function ( node ) {
			if ( ! isHiddenEl( node ) ) {
				return;
			}
			var candidates = [ node, node.parentElement, node.parentElement && node.parentElement.parentElement ];
			for ( var i = 0; i < candidates.length; i++ ) {
				var c = candidates[ i ];
				if ( ! c || c === S.root || ! inRoot( c ) || c.classList.contains( 'vz' ) ) {
					continue;
				}
				activateForEditing( c );
				if ( ! isHiddenEl( node ) ) {
					return;
				}
				unrevealOne( c );
			}
		} );
	}

	function unrevealOne( el ) {
		if ( el.hasAttribute( VZ_ADDED ) ) {
			vzOff( el );
		}
	}

	/** what an activator opens: its toggle / activate targets (self, parent, next, prev, child, selector) */
	function activatorTargets( el ) {
		var names = ( ( el.getAttribute( 'data-vz-toggle' ) || '' ) + ',' + ( el.getAttribute( 'data-vz-activate' ) || '' ) ).split( ',' ).map( function ( x ) {
			return x.trim();
		} ).filter( Boolean );
		var out = [];
		names.forEach( function ( name ) {
			var t = { self: el, parent: el.parentElement, grandparent: el.parentElement && el.parentElement.parentElement, next: el.nextElementSibling, prev: el.previousElementSibling, child: el.firstElementChild }[ name ];
			if ( name === 'selector' ) {
				try {
					out.push.apply( out, S.root.querySelectorAll( el.getAttribute( 'data-vz-selector' ) || ':not(*)' ) );
				} catch ( e ) {}
			} else if ( t && t !== S.root && inRoot( t ) ) {
				out.push( t );
			}
		} );
		return out.filter( function ( t ) {
			return t !== el;
		} );
	}

	/**
	 * Editing state for the selection: inside a hidden panel -> the panel is shown; an activator
	 * (tab button, accordion header, popup trigger) -> what it opens is shown. Recomputed on every selection.
	 */
	function revealForSelection( el ) {
		if ( ! S.root || S.preview ) {
			return;
		}
		unreveal();
		if ( ! el || ! inRoot( el ) ) {
			return;
		}
		showForEditing( el );
		var activator = el.closest( '[data-varz]' );
		if ( activator && inRoot( activator ) ) {
			activatorTargets( activator ).forEach( function ( t ) {
				activateForEditing( t );
				showForEditing( t );
			} );
		}
	}

	function commit() {
		clearTimeout( S.commitTimer );
		S.commitTimer = 0;
		if ( ! S.root || S.preview ) {
			return;
		}
		var html = snapshot();
		var cur = S.history[ S.hIndex ];
		if ( cur && cur.html === html ) {
			cur.path = pathOf( S.selected );
			return;
		}
		S.history = S.history.slice( 0, S.hIndex + 1 );
		S.history.push( { html: html, path: pathOf( S.selected ) } );
		if ( S.history.length > 150 ) {
			S.history.shift();
		}
		S.hIndex = S.history.length - 1;
		afterChange();
	}

	/** Typing in style fields - one history step per pause */
	function commitSoon() {
		clearTimeout( S.commitTimer );
		S.commitTimer = setTimeout( commit, 500 );
	}

	function flushCommit() {
		if ( S.commitTimer ) {
			commit();
		}
	}

	function restore( index ) {
		var entry = S.history[ index ];
		if ( ! entry ) {
			return;
		}
		endEdit( true );
		//keep the element the user is working on selected, if it still exists in that step
		var keep = pathOf( S.selected );
		S.hIndex = index;
		S.root.innerHTML = entry.html;
		select( byPath( keep ) || byPath( entry.path ), true );
		afterChange();
	}

	function undo() {
		flushCommit();
		restore( S.hIndex - 1 );
	}

	function redo() {
		restore( S.hIndex + 1 );
	}

	function afterChange() {
		updateTopbar();
		updateEmptyLibrary();
		scheduleTree();
		hydratePosts();
	}

	function isPageDirty() {
		var cur = S.history[ S.hIndex ];
		return ( !! cur && cur.html !== S.savedHtml ) || S.title !== S.savedTitle;
	}

	function isDirty() {
		return isPageDirty() || VZB.global.isDirty();
	}

	/* ---------- block mode: one "VARZ content" block, opened from the block editor ---------- */

	var BLOCK = { html: null, waiting: false };

	function toBlockEditor( type, data ) {
		window.parent.postMessage( Object.assign( { source: 'varz-builder', type: type }, data || {} ), window.location.origin );
	}

	function initBlockMode() {
		window.addEventListener( 'message', function ( e ) {
			if ( e.origin !== window.location.origin || ! e.data || e.data.source !== 'varz-block' ) {
				return;
			}
			if ( e.data.type === 'load' && null === BLOCK.html ) {
				BLOCK.html = V.plainHtml( String( e.data.html || '' ) );
				if ( BLOCK.waiting && S.root ) {
					BLOCK.waiting = false;
					S.root.innerHTML = BLOCK.html;
					startEditing();
				}
			}
		} );
		toBlockEditor( 'ready' );
	}

	/** Apply: the markup goes back to the block (the block editor saves the post), global settings via REST */
	function applyBlock() {
		var html = S.history[ S.hIndex ].html;
		toBlockEditor( 'apply', { html: V.siteHtml( html ) } );
		S.savedHtml = html;
		return Promise.resolve();
	}

	function closeBlock() {
		flushCommit();
		if ( ! isDirty() ) {
			toBlockEditor( 'close' );
			return;
		}
		modal( {
			title: __( 'Unapplied changes', 'varz-builder' ),
			body: h( 'p', null, __( 'Changes made since the last Apply will be lost.', 'varz-builder' ) ),
			ok: __( 'Discard and close', 'varz-builder' ),
			cancel: __( 'Keep editing', 'varz-builder' ),
		} ).then( function ( ok ) {
			if ( ok ) {
				toBlockEditor( 'close' );
			}
		} );
	}

	/** Done: apply and close */
	function doneBlock() {
		endEdit();
		flushCommit();
		var global = VZB.global.isDirty() ? VZB.global.save() : null;
		applyBlock();
		Promise.resolve( global ).then( function () {
			toBlockEditor( 'close' );
		} ).catch( function ( err ) {
			toast( err.message, 'error', 6000 );
		} );
	}

	/* ---------- canvas ---------- */

	function loadCanvas() {
		S.frame = $( '#vzb-frame' );
		S.frame.addEventListener( 'load', onCanvasLoad );
		S.frame.src = cfg.canvasUrl;
	}

	function onCanvasLoad() {
		if ( S.doc && S.doc === S.frame.contentDocument ) {
			return;
		}
		if ( S.root ) {
			//the canvas navigated away - never happens via UI, but keep the editor usable
			toast( __( 'The canvas was reloaded, unsaved changes in it are lost.', 'varz-builder' ), 'error', 5000 );
		}
		S.win = S.frame.contentWindow;
		S.doc = S.frame.contentDocument;
		S.root = S.doc.querySelector( '[data-vzb-root]' );
		S.selected = S.hovered = S.editing = null;

		var loading = $( '#vzb-loading' );
		if ( ! S.root ) {
			loading.textContent = __( 'Could not find the content area on this page. The page template has to call the_content().', 'varz-builder' );
			loading.classList.add( 'is-error' );
			return;
		}
		if ( cfg.blockMode ) {
			// block mode: the root is empty until the block editor sends the block's markup
			if ( null === BLOCK.html ) {
				BLOCK.waiting = true;
				return;
			}
			S.root.innerHTML = BLOCK.html;
		} else if ( typeof cfg.pageHtml === 'string' ) {
			// WordPress: the page's markup comes as data (the canvas prints an empty content area)
			S.root.innerHTML = cfg.pageHtml;
		}
		startEditing();
	}

	function startEditing() {
		$( '#vzb-loading' ).hidden = true;
		// standalone: no server prints the global styles into the canvas
		if ( cfg.standalone ) {
			VZB.global.apply();
		}

		buildOverlay();
		bindCanvas();
		S.history = [ { html: snapshot(), path: null } ];
		// blocks from the block editor as loaded: kept as they are on save when unchanged (convert.js)
		S.base = {};
		if ( cfg.saveAs === 'blocks' && window.VZB.convert ) {
			var loaded = d.createElement( 'div' );
			loaded.innerHTML = S.history[ 0 ].html;
			S.base = VZB.convert.baseline( loaded );
		}
		S.hIndex = 0;
		S.savedHtml = S.history[ 0 ].html;
		updateTopbar();
		updateEmptyLibrary();
		renderTree();
		renderPanels();
		hydratePosts();

		if ( cfg.converted ) {
			toast( __( 'This content was not built with VARZ Builder yet. It is shown as static HTML - saving replaces the original blocks.', 'varz-builder' ), 'warn', 9000 );
		}
	}

	function buildOverlay() {
		S.ui = S.doc.createElement( 'div' );
		S.ui.id = 'vzb-ui';
		S.ui.innerHTML =
			'<div class="vzb-ui-hover"><span class="vzb-ui-tag"></span></div>' +
			'<div class="vzb-ui-sel"><div class="vzb-ui-bar">' +
				'<span class="vzb-ui-name"></span>' +
				( window.wp && wp.media ? '<button type="button" data-act="media" class="vzb-ui-media" title="' + attr( __( 'Replace image (double-click)', 'varz-builder' ) ) + '">' + VZB.iconHtml( 'image' ) + '</button>' : '' ) +
				'<button type="button" data-act="parent" title="' + attr( __( 'Select parent (Esc)', 'varz-builder' ) ) + '">' + VZB.iconHtml( 'select-parent' ) + '</button>' +
				'<button type="button" data-act="up" title="' + attr( __( 'Move up', 'varz-builder' ) ) + '">' + VZB.iconHtml( 'arrow-upward' ) + '</button>' +
				'<button type="button" data-act="down" title="' + attr( __( 'Move down', 'varz-builder' ) ) + '">' + VZB.iconHtml( 'arrow-downward' ) + '</button>' +
				'<span class="vzb-ui-drag" title="' + attr( __( 'Drag to move (Esc cancels)', 'varz-builder' ) ) + '">' + VZB.iconHtml( 'open-with' ) + '</span>' +
				'<button type="button" data-act="duplicate" title="' + attr( __( 'Duplicate (Ctrl+D)', 'varz-builder' ) ) + '">' + VZB.iconHtml( 'duplicate' ) + '</button>' +
				'<button type="button" data-act="delete" title="' + attr( __( 'Delete (Del)', 'varz-builder' ) ) + '">' + VZB.iconHtml( 'delete' ) + '</button>' +
			'</div></div>' +
			'<div class="vzb-ui-drop"></div>' +
			'<div class="vzb-ui-multi"></div>';
		//outside of body: not affected by body transforms, never part of the content
		S.doc.documentElement.appendChild( S.ui );
		uiScale();
		S.ui.querySelector( '.vzb-ui-drag' ).addEventListener( 'pointerdown', startMoveDrag );
		requestAnimationFrame( tick );
	}

	/** the selection toolbar keeps its real size when the canvas is scaled down to fit */
	function uiScale() {
		if ( S.ui ) {
			S.ui.style.setProperty( '--vzb-ui-k', String( 1 / ( S.scale || 1 ) ) );
		}
	}

	function placeBox( box, el ) {
		if ( ! el || ! el.isConnected || S.preview ) {
			box.style.display = 'none';
			return null;
		}
		var r = el.getBoundingClientRect();
		box.style.display = 'block';
		box.style.transform = 'translate(' + r.left + 'px,' + r.top + 'px)';
		box.style.width = r.width + 'px';
		box.style.height = r.height + 'px';
		return r;
	}

	//overlay follows elements through scroll, resize, transitions, image loading etc.
	function tick() {
		if ( ! S.ui || ! S.ui.isConnected ) {
			return;
		}
		var hover = S.ui.firstChild;
		placeBox( hover, S.hovered !== S.selected && ! S.drag ? S.hovered : null );
		var sel = S.ui.children[ 1 ];
		var r = placeBox( sel, S.editing ? null : S.selected );
		if ( r ) {
			sel.classList.toggle( 'is-inside', r.top < 34 / ( S.scale || 1 ) );
		}
		var multi = S.ui.children[ 3 ];
		var extra = Array.from( S.multi );
		while ( multi.children.length < extra.length ) {
			multi.appendChild( S.doc.createElement( 'div' ) );
		}
		Array.prototype.forEach.call( multi.children, function ( box, i ) {
			placeBox( box, extra[ i ] || null );
		} );
		requestAnimationFrame( tick );
	}

	function bindCanvas() {
		var win = S.win;
		var doc = S.doc;

		// capture on window: runs before varz.js / theme handlers, stops them in edit mode
		win.addEventListener( 'click', onCanvasClick, true );
		win.addEventListener( 'dblclick', onCanvasDblClick, true );
		win.addEventListener( 'submit', function ( e ) {
			e.preventDefault();
		}, true );
		doc.addEventListener( 'mouseover', function ( e ) {
			if ( S.preview || S.drag ) {
				return;
			}
			var el = normalize( e.target );
			S.hovered = inRoot( el ) ? el : null;
			S.ui.firstChild.firstChild.textContent = S.hovered ? label( S.hovered ) : '';
			highlightTreeHover();
		} );
		doc.addEventListener( 'mouseleave', function () {
			S.hovered = null;
		} );
		doc.addEventListener( 'keydown', function ( e ) {
			onKey( e, true );
		} );
		doc.addEventListener( 'paste', onEditPaste, true );
		doc.addEventListener( 'contextmenu', function ( e ) {
			if ( S.preview || ( S.editing && S.editing.contains( e.target ) ) ) {
				return;
			}
			e.preventDefault();
			var el = normalize( e.target );
			if ( inRoot( el ) && el !== S.selected && ! S.multi.has( el ) ) {
				select( el );
			} else if ( ! inRoot( el ) ) {
				select( null );
			}
			var pt = canvasPoint( e );
			elementMenu( pt.x, pt.y );
		} );
		doc.addEventListener( 'mousedown', closeMenu );

		// drag & drop
		doc.addEventListener( 'dragstart', function ( e ) {
			if ( ! S.preview ) {
				//native drag of images / links in edit mode
				e.preventDefault();
			}
		} );
		doc.addEventListener( 'dragover', onDragOver );
		doc.addEventListener( 'drop', onDrop );
		doc.addEventListener( 'dragend', endDrag );
		doc.addEventListener( 'dragleave', function ( e ) {
			if ( ! e.relatedTarget ) {
				showDrop( null );
			}
		} );
	}

	function onCanvasClick( e ) {
		var t = e.target;
		if ( S.preview ) {
			//interactions work, navigation does not (it would unload the editor canvas)
			var a = t.closest && t.closest( 'a[href]' );
			if ( a && a.getAttribute( 'href' ).charAt( 0 ) !== '#' ) {
				e.preventDefault();
			}
			return;
		}
		if ( S.ui.contains( t ) ) {
			e.preventDefault();
			e.stopPropagation();
			var btn = t.closest( '[data-act]' );
			if ( btn ) {
				runAction( btn.getAttribute( 'data-act' ) );
			}
			return;
		}
		if ( S.editing && S.editing.contains( t ) ) {
			//caret placement inside the edited text
			e.stopPropagation();
			return;
		}
		e.preventDefault();
		e.stopPropagation();
		endEdit();
		var el = normalize( t );
		if ( ( e.metaKey || e.ctrlKey ) && inRoot( el ) ) {
			return toggleMulti( el );
		}
		select( inRoot( el ) ? el : null );
		if ( S.selected && S.tab === 'add' ) {
			showTab( 'style' );
		}
	}

	function onCanvasDblClick( e ) {
		if ( S.preview ) {
			return;
		}
		var el = normalize( e.target );
		if ( inRoot( el ) ) {
			e.preventDefault();
			e.stopPropagation();
			if ( el.tagName === 'IMG' && window.wp && wp.media ) {
				select( el );
				replaceImage( el );
				return;
			}
			startEdit( el );
		}
	}

	/* ---------- inline text editing ---------- */

	function startEdit( el ) {
		if ( isVoid( el ) || S.editing === el ) {
			return;
		}
		endEdit();
		select( el );
		S.editing = el;
		el.setAttribute( 'contenteditable', 'true' );
		// an icon inside a link / button stays out of the text editing
		el.querySelectorAll( '[data-vz-icon]' ).forEach( function ( icon ) {
			icon.setAttribute( 'contenteditable', 'false' );
		} );
		el.addEventListener( 'blur', onEditBlur );
		el.focus();
	}

	function onEditBlur() {
		endEdit();
	}

	function endEdit( silent ) {
		var el = S.editing;
		if ( ! el ) {
			return;
		}
		S.editing = null;
		el.removeEventListener( 'blur', onEditBlur );
		el.removeAttribute( 'contenteditable' );
		el.querySelectorAll( '[data-vz-icon][contenteditable]' ).forEach( function ( icon ) {
			icon.removeAttribute( 'contenteditable' );
		} );
		if ( ! silent ) {
			commit();
		}
		// the Element tab's content field shows the text typed on the canvas
		if ( el === S.selected && $( '#vzb-content' ) ) {
			renderElement();
		}
	}

	function onEditPaste( e ) {
		if ( ! S.editing || ! S.editing.contains( e.target ) ) {
			return;
		}
		//plain text only - no foreign markup/styles inside VARZ elements
		e.preventDefault();
		var text = ( e.clipboardData || S.win.clipboardData ).getData( 'text/plain' );
		S.doc.execCommand( 'insertText', false, text );
	}

	/* ---------- selection & element actions ---------- */

	function select( el, keepTab ) {
		if ( el && ! inRoot( el ) ) {
			el = null;
		}
		flushCommit();
		S.selected = el;
		S.multi.clear();
		revealForSelection( el );
		if ( el ) {
			S.ui.children[ 1 ].querySelector( '.vzb-ui-name' ).textContent = label( el );
			S.ui.children[ 1 ].classList.toggle( 'is-img', el.tagName === 'IMG' );
		}
		renderPanels();
		highlightTreeSelected();
	}

	/** Ctrl/Cmd+click: extra elements for "paste style" and "delete" */
	function toggleMulti( el ) {
		if ( ! S.selected ) {
			return select( el );
		}
		if ( el === S.selected ) {
			return;
		}
		if ( S.multi.has( el ) ) {
			S.multi.delete( el );
		} else {
			S.multi.add( el );
		}
		highlightTreeSelected();
		/* translators: %d: number of selected elements */
		toast( sprintf( _n( '%d element selected - paste style / delete apply to all', '%d elements selected - paste style / delete apply to all', S.multi.size + 1, 'varz-builder' ), S.multi.size + 1 ) );
	}

	function selection() {
		return S.selected ? [ S.selected ].concat( Array.from( S.multi ).filter( function ( el ) {
			return el.isConnected;
		} ) ) : [];
	}

	/* clipboards survive page switches (per browser), the markup is the data */
	function store( key, value ) {
		try {
			if ( value === undefined ) {
				return window.localStorage.getItem( key );
			}
			window.localStorage.setItem( key, value );
		} catch ( e ) {}
		return null;
	}

	function getClipboard() {
		return store( 'vzbClipboard' ) || S.clipboard;
	}

	function getStyleClipboard() {
		var v = store( 'vzbStyleClipboard' );
		return v !== null ? v : S.styleClipboard;
	}

	/* overlay layer of an element (the "Overlay" action) */
	var OVERLAY = {
		base: '--pos:absolute;--t:0;--r:0;--b:0;--l:0;--z:-1;--pe:none;--br:inherit;',
		presets: {
			dark: '--bgc:#000;--o:.5;',
			light: '--bgc:#fff;--o:.6;',
			gradient: '--bg:linear-gradient(to top,rgba(0,0,0,.75),rgba(0,0,0,0) 60%);',
			accent: '--bgc:var(--vz-c-accent);--o:.85;--mbm:multiply;',
			shade: '--bgc:rgba(0,0,0,.25);',
			clear: '',
		},
		// backdrop filters (the same as the VARZ section block): strength 0-100 -> the CSS value, def = the start strength
		filters: {
			blur: { def: 30, css: function ( s ) {
				return 'blur(' + Math.round( s / 5 ) + 'px)';
			}, read: function ( v ) {
				return v * 5;
			} },
			grayscale: { def: 100, css: function ( s ) {
				return 'grayscale(' + s / 100 + ')';
			}, read: function ( v ) {
				return v * 100;
			} },
			sepia: { def: 80, css: function ( s ) {
				return 'sepia(' + s / 100 + ')';
			}, read: function ( v ) {
				return v * 100;
			} },
			saturate: { def: 30, css: function ( s ) {
				return 'saturate(' + ( 1 + s / 50 ) + ')';
			}, read: function ( v ) {
				return ( v - 1 ) * 50;
			} },
			contrast: { def: 20, css: function ( s ) {
				return 'contrast(' + ( 1 + s / 100 ) + ')';
			}, read: function ( v ) {
				return ( v - 1 ) * 100;
			} },
			brightness: { def: 60, css: function ( s ) {
				return 'brightness(' + s / 50 + ')';
			}, read: function ( v ) {
				return v * 50;
			} },
			'hue-rotate': { def: 50, css: function ( s ) {
				return 'hue-rotate(' + Math.round( s * 3.6 ) + 'deg)';
			}, read: function ( v ) {
				return v / 3.6;
			} },
		},
	};

	/** The overlay's filter: { kind, strength }, kind '' for none, 'custom' for anything the buttons don't make. */
	function overlayFilter( el ) {
		var value = '';
		SA.parse( el.getAttribute( 'style' ) ).forEach( function ( d ) {
			if ( d.name === '--bfil' ) {
				value = d.value;
			}
		} );
		var m = value.match( /^([a-z-]+)\(\s*([-\d.]+)[a-z%]*\s*\)$/ );
		if ( ! value || value === 'none' ) {
			return { kind: '', strength: 0 };
		}
		if ( ! m || ! OVERLAY.filters[ m[ 1 ] ] ) {
			return { kind: 'custom', strength: 0 };
		}
		return { kind: m[ 1 ], strength: Math.max( 0, Math.min( 100, Math.round( OVERLAY.filters[ m[ 1 ] ].read( parseFloat( m[ 2 ] ) ) ) ) ) };
	}

	/** Sets (value '' removes) one declaration of the element's style attribute. */
	function setDeclaration( el, name, value ) {
		var list = SA.parse( el.getAttribute( 'style' ) );
		SA.set( list, name, value );
		el.setAttribute( 'style', SA.serialize( list ) );
	}

	function overlayOf( el ) {
		return Array.prototype.find.call( el.children || [], function ( c ) {
			return c.hasAttribute( 'data-vz-overlay' );
		} ) || null;
	}

	function runAction( act ) {
		var el = S.selected;
		if ( ! el ) {
			return;
		}
		switch ( act ) {
			case 'media':
				if ( el.tagName === 'IMG' ) {
					replaceImage( el );
				}
				break;
			case 'parent':
				if ( el.parentElement !== S.root ) {
					select( el.parentElement );
				}
				break;
			case 'up':
				if ( el.previousElementSibling ) {
					el.previousElementSibling.before( el );
					commit();
				}
				break;
			case 'down':
				if ( el.nextElementSibling ) {
					el.nextElementSibling.after( el );
					commit();
				}
				break;
			case 'duplicate':
				var clone = el.cloneNode( true );
				uniqueIds( [ clone ] );
				el.after( clone );
				select( clone );
				commit();
				break;
			case 'delete':
				var all = selection();
				var next = el.nextElementSibling || el.previousElementSibling || ( el.parentElement !== S.root ? el.parentElement : null );
				while ( next && all.some( function ( x ) {
					return x === next || x.contains( next );
				} ) ) {
					next = next.nextElementSibling || ( next.parentElement !== S.root ? next.parentElement : null );
				}
				all.forEach( function ( x ) {
					x.remove();
				} );
				S.hovered = null;
				select( next && next.isConnected ? next : null );
				commit();
				break;
			case 'overlay':
				// a layer between the element's background and its content (color, gradient, opacity, blend,
				// backdrop filter - responsive like any style): the element gets its own stacking context,
				// the overlay sits under the content at z-index -1
				var overlay = overlayOf( el );
				if ( ! overlay && ! isVoid( el ) ) {
					var parentStyle = VZB.styleAttr.read( el );
					var changes = {};
					if ( ! parentStyle[ '--pos' ] ) {
						changes[ '--pos' ] = 'relative';
					}
					if ( ! parentStyle[ '--z' ] ) {
						changes[ '--z' ] = '0';
					}
					VZB.styleAttr.write( el, changes );
					overlay = S.doc.createElement( 'span' );
					overlay.setAttribute( 'data-vz-overlay', '' );
					overlay.setAttribute( 'aria-hidden', 'true' );
					overlay.setAttribute( 'style', OVERLAY.base + OVERLAY.presets.dark );
					el.prepend( overlay );
				}
				if ( overlay ) {
					select( overlay );
					commit();
				}
				break;
			case 'wrap':
				var wrap = S.doc.createElement( 'div' );
				el.before( wrap );
				wrap.append( el );
				select( wrap );
				commit();
				break;
			case 'unwrap':
				if ( ! el.children.length && ! el.textContent.trim() ) {
					return runAction( 'delete' );
				}
				var first = el.firstElementChild;
				el.replaceWith.apply( el, Array.prototype.slice.call( el.childNodes ) );
				select( first );
				commit();
				break;
			case 'copy':
				S.clipboard = cleanHtml( el );
				store( 'vzbClipboard', S.clipboard );
				toast( __( 'Element copied', 'varz-builder' ) );
				break;
			case 'cut':
				S.clipboard = cleanHtml( el );
				store( 'vzbClipboard', S.clipboard );
				runAction( 'delete' );
				break;
			case 'copy-style':
				S.styleClipboard = el.getAttribute( 'style' ) || '';
				store( 'vzbStyleClipboard', S.styleClipboard );
				toast( __( 'Style copied', 'varz-builder' ) );
				break;
			case 'paste-style':
				var style = getStyleClipboard();
				if ( style === null ) {
					return toast( __( 'Copy a style first', 'varz-builder' ) );
				}
				selection().forEach( function ( x ) {
					if ( style ) {
						x.setAttribute( 'style', style );
					} else {
						x.removeAttribute( 'style' );
					}
				} );
				commit();
				renderStyle();
				/* translators: %d: number of elements */
				toast( S.multi.size ? sprintf( _n( 'Style pasted to %d element', 'Style pasted to %d elements', S.multi.size + 1, 'varz-builder' ), S.multi.size + 1 ) : __( 'Style pasted', 'varz-builder' ) );
				break;
			case 'edit':
				startEdit( el );
				break;
			case 'edit-html':
				editHtml( el );
				break;
			case 'save-template':
				saveTemplate( el );
				break;
		}
	}

	/**
	 * Paste the copied element: before / after / inside (start|end) the selected one, or at page start / end.
	 */
	function paste( pos ) {
		var html = getClipboard();
		if ( ! html ) {
			return toast( __( 'Copy an element first', 'varz-builder' ) );
		}
		if ( pos === 'page-start' ) {
			return insertHtml( html, S.root, 'prepend' );
		}
		if ( pos === 'page-end' || ! S.selected ) {
			return insertHtml( html, S.root, 'inside' );
		}
		if ( ( pos === 'inside' || pos === 'prepend' ) && isVoid( S.selected ) ) {
			pos = 'after';
		}
		insertHtml( html, S.selected, pos || 'after' );
	}

	function editHtml( el ) {
		askHtml( __( 'Edit HTML', 'varz-builder' ), cleanHtml( el ), __( 'Apply', 'varz-builder' ) ).then( function ( html ) {
			if ( html === null || ! el.isConnected ) {
				return;
			}
			var nodes = parseNodes( html );
			if ( ! nodes.length ) {
				return runAction( 'delete' );
			}
			el.replaceWith.apply( el, nodes );
			select( nodes.filter( function ( n ) {
				return n.nodeType === 1;
			} )[ 0 ] || null );
			commit();
		} );
	}

	/**
	 * Insert markup: next to / into the selected element or at the end of the content.
	 */
	function insertHtml( html, target, pos ) {
		var nodes = parseNodes( html );
		if ( ! nodes.length ) {
			return;
		}
		uniqueIds( nodes );
		if ( ! target ) {
			if ( S.selected ) {
				target = S.selected;
				pos = isContainer( S.selected ) && ! S.selected.children.length ? 'inside' : 'after';
			} else {
				target = S.root;
				pos = 'inside';
			}
		}
		placeNodes( nodes, target, pos );
		var first = nodes.filter( function ( n ) {
			return n.nodeType === 1;
		} )[ 0 ];
		select( first || null, true );
		commit();
		if ( first ) {
			first.scrollIntoView( { block: 'nearest', behavior: 'smooth' } );
		}
	}

	function insertItem( item, target, pos ) {
		if ( item.markdown ) {
			askMarkdown().then( function ( html ) {
				if ( html ) {
					insertHtml( html, target, pos );
				}
			} );
			return;
		}
		if ( item.html === null ) {
			askHtml( __( 'Custom HTML', 'varz-builder' ), '', __( 'Insert', 'varz-builder' ) ).then( function ( html ) {
				if ( html ) {
					insertHtml( html, target, pos );
				}
			} );
			return;
		}
		insertHtml( item.html, target, pos );
	}

	/* ---------- drag & drop ---------- */

	function isHorizontal( el ) {
		var parent = el.parentElement;
		if ( ! parent ) {
			return false;
		}
		var cs = S.win.getComputedStyle( parent );
		if ( cs.display.indexOf( 'flex' ) > -1 ) {
			return cs.flexDirection.indexOf( 'column' ) !== 0;
		}
		if ( cs.display.indexOf( 'grid' ) > -1 ) {
			return cs.gridTemplateColumns.split( ' ' ).length > 1;
		}
		return S.win.getComputedStyle( el ).display.indexOf( 'inline' ) === 0;
	}

	function dropTarget( e ) {
		var el = normalize( e.target );
		if ( ! el || S.ui.contains( el ) ) {
			return null;
		}
		if ( el === S.root ) {
			return { el: S.root, pos: 'inside' };
		}
		if ( ! inRoot( el ) ) {
			return null;
		}
		if ( S.drag.el && ( S.drag.el === el || S.drag.el.contains( el ) ) ) {
			return null;
		}
		var r = el.getBoundingClientRect();
		var horiz = isHorizontal( el );
		var rel = horiz ? ( e.clientX - r.left ) / ( r.width || 1 ) : ( e.clientY - r.top ) / ( r.height || 1 );
		var pos;
		if ( isContainer( el ) ) {
			pos = rel < 0.25 ? 'before' : ( rel > 0.75 ? 'after' : 'inside' );
		} else {
			pos = rel < 0.5 ? 'before' : 'after';
		}
		return { el: el, pos: pos, horiz: horiz };
	}

	function showDrop( drop ) {
		S.drop = drop;
		if ( ! S.ui ) {
			return;
		}
		var box = S.ui.children[ 2 ];
		if ( ! drop ) {
			box.style.display = 'none';
			return;
		}
		var r = drop.el.getBoundingClientRect();
		var x = r.left, y = r.top, w = r.width, hgt = r.height;
		box.className = 'vzb-ui-drop is-' + drop.pos;
		if ( drop.pos === 'before' || drop.pos === 'after' ) {
			if ( drop.horiz ) {
				x = drop.pos === 'before' ? r.left - 2 : r.right - 2;
				w = 4;
			} else {
				y = drop.pos === 'before' ? r.top - 2 : r.bottom - 2;
				hgt = 4;
			}
		}
		box.style.display = 'block';
		box.style.transform = 'translate(' + x + 'px,' + y + 'px)';
		box.style.width = w + 'px';
		box.style.height = hgt + 'px';
	}

	function onDragOver( e ) {
		if ( ! S.drag ) {
			return;
		}
		var drop = dropTarget( e );
		if ( drop ) {
			e.preventDefault();
			e.dataTransfer.dropEffect = S.drag.el ? 'move' : 'copy';
		}
		showDrop( drop );
	}

	function onDrop( e ) {
		if ( ! S.drag ) {
			return;
		}
		e.preventDefault();
		var drop = S.drop;
		var drag = S.drag;
		endDrag();
		if ( ! drop ) {
			return;
		}
		if ( drag.el ) {
			placeNodes( [ drag.el ], drop.el, drop.pos );
			select( drag.el );
			commit();
		} else if ( drag.item ) {
			insertItem( drag.item, drop.el, drop.pos );
		}
	}

	function endDrag() {
		S.drag = null;
		showDrop( null );
	}

	/**
	 * Moving the selected element with the toolbar handle - pointer events, not native DnD
	 * (the handle lives in the overlay of a possibly scaled iframe, where native drags don't start reliably).
	 */
	function startMoveDrag( e ) {
		if ( e.button !== 0 || ! S.selected || S.preview ) {
			return;
		}
		e.preventDefault();
		e.stopPropagation();
		var handle = e.currentTarget;
		handle.setPointerCapture( e.pointerId );
		S.drag = { el: S.selected, x: e.clientX, y: e.clientY, moved: false };

		function move( ev ) {
			var drag = S.drag;
			if ( ! drag ) {
				return;
			}
			if ( ! drag.moved && Math.abs( ev.clientX - drag.x ) + Math.abs( ev.clientY - drag.y ) < 4 ) {
				return;
			}
			if ( ! drag.moved ) {
				drag.moved = true;
				S.doc.documentElement.classList.add( 'vzb-dragging' );
			}
			//auto scroll near the canvas edges
			var edge = 48;
			if ( ev.clientY < edge ) {
				S.win.scrollBy( 0, -Math.ceil( ( edge - ev.clientY ) / 3 ) );
			} else if ( ev.clientY > S.win.innerHeight - edge ) {
				S.win.scrollBy( 0, Math.ceil( ( ev.clientY - S.win.innerHeight + edge ) / 3 ) );
			}
			var target = S.doc.elementFromPoint( ev.clientX, ev.clientY );
			showDrop( target ? dropTarget( { target: target, clientX: ev.clientX, clientY: ev.clientY } ) : null );
		}

		function finish( ev, cancel ) {
			handle.removeEventListener( 'pointermove', move );
			handle.removeEventListener( 'pointerup', up );
			handle.removeEventListener( 'pointercancel', cancelled );
			S.doc.removeEventListener( 'keydown', key, true );
			S.doc.documentElement.classList.remove( 'vzb-dragging' );
			var drag = S.drag;
			var drop = S.drop;
			endDrag();
			if ( ! cancel && drag && drag.moved && drop ) {
				placeNodes( [ drag.el ], drop.el, drop.pos );
				select( drag.el );
				commit();
			}
		}

		function up( ev ) {
			finish( ev, false );
		}

		function cancelled( ev ) {
			finish( ev, true );
		}

		function key( ev ) {
			if ( ev.key === 'Escape' ) {
				ev.preventDefault();
				ev.stopPropagation();
				finish( ev, true );
			}
		}

		handle.addEventListener( 'pointermove', move );
		handle.addEventListener( 'pointerup', up );
		handle.addEventListener( 'pointercancel', cancelled );
		S.doc.addEventListener( 'keydown', key, true );
	}

	/* ---------- keyboard ---------- */

	function isTyping( e ) {
		var t = e.target;
		return t && ( t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test( t.tagName ) );
	}

	function onKey( e, fromCanvas ) {
		var mod = e.metaKey || e.ctrlKey;
		var key = e.key.toLowerCase();

		if ( S.menu && e.key === 'Escape' ) {
			e.preventDefault();
			return closeMenu();
		}

		if ( mod && key === 's' ) {
			e.preventDefault();
			save();
			return;
		}
		if ( fromCanvas && S.editing ) {
			if ( e.key === 'Escape' ) {
				e.preventDefault();
				S.editing.blur();
			} else if ( e.key === 'Enter' && ! e.shiftKey && ! isContainer( S.editing ) ) {
				e.preventDefault();
				S.editing.blur();
			}
			return;
		}
		if ( isTyping( e ) || S.preview && key !== 'p' ) {
			return;
		}
		if ( mod && key === 'z' ) {
			e.preventDefault();
			return e.shiftKey ? redo() : undo();
		}
		if ( mod && key === 'y' ) {
			e.preventDefault();
			return redo();
		}
		if ( mod && e.altKey && e.code === 'KeyV' ) {
			e.preventDefault();
			return runAction( 'paste-style' );
		}
		if ( mod && e.altKey && e.code === 'KeyC' ) {
			e.preventDefault();
			return runAction( 'copy-style' );
		}
		if ( mod && key === 'v' ) {
			e.preventDefault();
			return paste( e.shiftKey ? 'inside' : 'after' );
		}
		if ( key === 'p' && ! mod ) {
			return togglePreview();
		}
		if ( ! S.selected ) {
			return;
		}
		if ( e.key === 'Delete' || e.key === 'Backspace' ) {
			e.preventDefault();
			runAction( 'delete' );
		} else if ( mod && key === 'd' ) {
			e.preventDefault();
			runAction( 'duplicate' );
		} else if ( mod && key === 'c' ) {
			runAction( 'copy' );
		} else if ( mod && key === 'x' ) {
			runAction( 'cut' );
		} else if ( e.key === 'Escape' ) {
			select( S.selected.parentElement !== S.root ? S.selected.parentElement : null );
		} else if ( e.key === 'Enter' ) {
			e.preventDefault();
			startEdit( S.selected );
		}
	}

	/* ---------- top bar ---------- */

	function hydrateIcons() {
		d.querySelectorAll( '[data-icon]' ).forEach( function ( el ) {
			el.prepend( VZB.icon( el.getAttribute( 'data-icon' ) ) );
		} );
	}

	function initTopbar() {
		var title = $( '#vzb-title' );
		title.value = cfg.title || '';
		title.addEventListener( 'input', function () {
			S.title = title.value;
			/* translators: %s: post title */
			d.title = sprintf( __( 'VARZ Builder: %s', 'varz-builder' ), S.title || __( '(no title)', 'varz-builder' ) );
			updateTopbar();
		} );
		title.addEventListener( 'keydown', function ( e ) {
			if ( e.key === 'Enter' ) {
				title.blur();
			}
		} );
		if ( cfg.viewUrl ) {
			$( '#vzb-view' ).href = cfg.viewUrl;
		} else {
			$( '#vzb-view' ).remove();
		}
		if ( cfg.blockMode ) {
			// one block of a post: no title, status, publishing or page links - Apply / Done instead
			$( '.vzb-doc' ).replaceChildren( h( 'span', { class: 'vzb-block-label', title: __( 'Editing one "VARZ content" block - Apply hands the markup back to the block editor', 'varz-builder' ) }, [ VZB.icon( 'dashboard' ), __( 'Block', 'varz-builder' ) ] ) );
			$( '#vzb-view' ).remove();
			$( '[data-cmd="publish"]' ).remove();
			var brand = $( '.vzb-brand' );
			brand.setAttribute( 'title', __( 'Close and return to the block editor', 'varz-builder' ) );
			brand.addEventListener( 'click', function ( e ) {
				e.preventDefault();
				closeBlock();
			} );
			$( '.vzb-actions' ).append( h( 'button', { type: 'button', class: 'vzb-btn vzb-btn-primary', 'data-cmd': 'done', title: __( 'Apply the changes to the block and close', 'varz-builder' ) }, [ VZB.icon( 'check' ), __( 'Done', 'varz-builder' ) ] ) );
		}

		var devices = $( '#vzb-devices' );
		P.breakpoints.forEach( function ( bp ) {
			devices.append( h( 'button', {
				type: 'button',
				'data-bp': bp.key,
				title: bp.title + ' ' + bp.hint + ( bp.key ? ' - ' + sprintf( /* translators: %s: breakpoint suffix, e.g. m */ __( 'edits --prop-%s', 'varz-builder' ), bp.key ) : ' - ' + __( 'base values', 'varz-builder' ) ),
				onclick: function () {
					setBp( bp.key );
				},
			}, [ VZB.icon( { '': 'desktop', g: 'computer', x: 'tablet-h', l: 'tablet-v', m: 'mobile-h', s: 'mobile-v' }[ bp.key ] ), bp.key ? h( 'span', { class: 'vzb-device-key' }, bp.key.toUpperCase() ) : null ] ) );
		} );

		d.querySelectorAll( '[data-cmd]' ).forEach( function ( btn ) {
			btn.addEventListener( 'click', function () {
				var cmd = btn.getAttribute( 'data-cmd' );
				if ( cmd === 'undo' ) {
					undo();
				} else if ( cmd === 'redo' ) {
					redo();
				} else if ( cmd === 'preview' ) {
					togglePreview();
				} else if ( cmd === 'save' ) {
					save();
				} else if ( cmd === 'more' ) {
					moreMenu();
				} else if ( cmd === 'publish' ) {
					save( 'publish' );
				} else if ( cmd === 'done' ) {
					doneBlock();
				}
			} );
		} );
		updateTopbar();
	}

	function updateTopbar() {
		var dirty = isDirty();
		$( '[data-cmd="undo"]' ).disabled = S.hIndex < 1;
		$( '[data-cmd="redo"]' ).disabled = S.hIndex >= S.history.length - 1;
		$( '[data-cmd="preview"]' ).classList.toggle( 'is-active', S.preview );
		$( '[data-cmd="save"]' ).disabled = S.saving || ! dirty;
		if ( cfg.blockMode ) {
			$( '[data-cmd="save"] .vzb-btn-label' ).textContent = S.saving ? __( 'Applying…', 'varz-builder' ) : ( dirty ? __( 'Apply', 'varz-builder' ) : __( 'Applied', 'varz-builder' ) );
		} else {
			$( '[data-cmd="save"] .vzb-btn-label' ).textContent = S.saving ? __( 'Saving…', 'varz-builder' ) : ( dirty ? __( 'Save', 'varz-builder' ) : __( 'Saved', 'varz-builder' ) );
			var pub = $( '[data-cmd="publish"]' );
			pub.hidden = S.status === 'publish' || ! cfg.canPublish;
			pub.disabled = S.saving;
			var badge = $( '#vzb-status' );
			// standalone: no post status - the badge says where the page is kept
			badge.hidden = !! cfg.standalone && ! cfg.statusLabel;
			badge.textContent = cfg.standalone ? cfg.statusLabel || '' : S.status === 'publish' ? __( 'Published', 'varz-builder' ) : ( S.status === 'future' ? __( 'Scheduled', 'varz-builder' ) : ( S.status === 'private' ? __( 'Private', 'varz-builder' ) : __( 'Draft', 'varz-builder' ) ) );
			badge.className = 'vzb-badge is-' + S.status;
		}
		d.querySelectorAll( '#vzb-devices [data-bp]' ).forEach( function ( b ) {
			b.classList.toggle( 'is-active', b.getAttribute( 'data-bp' ) === S.bp );
		} );
	}

	function setBp( key ) {
		S.bp = key;
		layoutFrame();
		updateTopbar();
		renderStyle();
		if ( S.tab === 'global' ) {
			VZB.global.render( $( '#vzb-panel-global' ) );
		}
	}

	function layoutFrame() {
		var stage = $( '#vzb-stage' );
		var device = $( '#vzb-device' );
		var bp = P.breakpoints.filter( function ( b ) {
			return b.key === S.bp;
		} )[ 0 ];
		var availW = stage.clientWidth - 32;
		var availH = stage.clientHeight - 32;
		//desktop = everything wider than the largest breakpoint, use the whole stage when it is wide enough
		var width = bp.key ? bp.width : Math.max( 1400, availW );
		var scale = Math.min( 1, availW / width );
		S.frame.style.width = width + 'px';
		S.frame.style.height = ( availH / scale ) + 'px';
		S.frame.style.transform = scale < 1 ? 'scale(' + scale + ')' : '';
		S.scale = scale;
		uiScale();
		device.style.width = ( width * scale ) + 'px';
		device.style.height = availH + 'px';
		device.title = bp.title + ' ' + bp.hint + ' · ' + width + 'px' + ( scale < 1 ? ' ' + sprintf( /* translators: %d: zoom percent */ __( '(scaled %d%%)', 'varz-builder' ), Math.round( scale * 100 ) ) : '' );
	}

	function togglePreview() {
		if ( ! S.root ) {
			return;
		}
		endEdit();
		flushCommit();
		if ( ! S.preview ) {
			// preview starts from the saved markup, not from the editing-only shown panels
			unreveal();
		}
		S.preview = ! S.preview;
		S.doc.documentElement.classList.toggle( 'vzb-preview', S.preview );
		if ( ! S.preview ) {
			//drop runtime changes made by scripts (e.g. .vz classes) - history holds the real markup
			var path = pathOf( S.selected );
			S.root.innerHTML = S.history[ S.hIndex ].html;
			select( byPath( path ), true );
		}
		S.hovered = null;
		updateTopbar();
		updateEmptyLibrary();
		toast( S.preview ? __( 'Preview mode: interactions work, editing is paused (P to exit)', 'varz-builder' ) : __( 'Edit mode', 'varz-builder' ) );
	}

	/* ---------- save ---------- */

	function savePage( status ) {
		var html = S.history[ S.hIndex ].html;
		var title = S.title;
		var body = { title: title };
		// saved in the site's form (prefixed sites: --vz-p) - the loaded blocks' baseline too, so unchanged ones
		// still compare equal and come back exactly as they were
		var site = V.siteHtml( html );
		if ( cfg.saveAs === 'blocks' && VZB.convert && wp.blocks ) {
			// VARZ blocks where they reproduce the markup exactly, "VARZ content" for the rest
			var base = {};
			Object.keys( S.base || {} ).forEach( function ( id ) {
				base[ id ] = V.siteHtml( S.base[ id ] );
			} );
			body.content = VZB.convert.htmlToBlocks( site, { raw: cfg.rawBlocks, base: base } ).content;
		} else {
			body.html = VZB.convert ? VZB.convert.stripMarks( site ) : site.replace( /<!--\s*\/?vzb-block:\d+\s*-->/g, '' );
		}
		if ( status ) {
			body.status = status;
		}
		return fetch( cfg.saveUrl, {
			method: 'POST',
			credentials: 'same-origin',
			headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': cfg.nonce },
			body: JSON.stringify( body ),
		} ).then( function ( res ) {
			return res.json().then( function ( json ) {
				if ( ! res.ok ) {
					throw new Error( json && json.message ? json.message : sprintf( /* translators: %s: HTTP status code */ __( 'Save failed (%s)', 'varz-builder' ), res.status ) );
				}
				return json;
			} );
		} ).then( function ( json ) {
			S.savedHtml = html;
			S.savedTitle = title;
			S.status = json.status;
			if ( json.link ) {
				$( '#vzb-view' ).href = json.link;
			}
			if ( json.revisions ) {
				cfg.revisionsUrl = json.revisions;
			}
		} );
	}

	/** One Save for everything: the page markup and (when changed) global settings */
	function save( status ) {
		if ( ! S.root || S.saving ) {
			return;
		}
		endEdit();
		flushCommit();
		if ( ! status && ! isDirty() ) {
			return;
		}
		S.saving = true;
		updateTopbar();

		Promise.all( [
			status || isPageDirty() ? ( cfg.blockMode ? applyBlock() : savePage( status ) ) : null,
			VZB.global.save(),
		] ).then( function () {
			toast( cfg.blockMode ? __( 'Applied to the block - update the post to save it', 'varz-builder' ) : ( status === 'publish' ? __( 'Published', 'varz-builder' ) : __( 'Saved', 'varz-builder' ) ), 'success' );
			if ( VZB.global.needsReload() ) {
				toast( __( 'Framework settings saved - reloading the editor…', 'varz-builder' ), 'success', 4000 );
				setTimeout( function () {
					window.location.reload();
				}, 700 );
			}
		} ).catch( function ( err ) {
			toast( err.message, 'error', 6000 );
		} ).then( function () {
			S.saving = false;
			updateTopbar();
		} );
	}

	/* ---------- side panels ---------- */

	function initTabs() {
		d.querySelectorAll( '.vzb-tabs [data-tab]' ).forEach( function ( btn ) {
			btn.addEventListener( 'click', function () {
				var tab = btn.getAttribute( 'data-tab' );
				// phones (the panel under the canvas): the active tab folds / unfolds the panel
				var phone = window.matchMedia( '(max-width: 782px)' ).matches;
				var folded = d.body.classList.contains( 'vzb-side-folded' );
				if ( phone && ( tab === S.tab || folded ) ) {
					d.body.classList.toggle( 'vzb-side-folded', ! folded );
					btn.setAttribute( 'aria-expanded', folded ? 'true' : 'false' );
					if ( tab === S.tab ) {
						return;
					}
				}
				showTab( tab );
			} );
		} );
		showTab( 'add' );
	}

	function showTab( tab ) {
		S.tab = tab;
		d.querySelectorAll( '.vzb-tabs [data-tab]' ).forEach( function ( b ) {
			var active = b.getAttribute( 'data-tab' ) === tab;
			b.classList.toggle( 'is-active', active );
			b.setAttribute( 'aria-selected', active ? 'true' : 'false' );
		} );
		d.querySelectorAll( '.vzb-panel' ).forEach( function ( p ) {
			p.hidden = p.getAttribute( 'data-panel' ) !== tab;
		} );
		if ( tab === 'global' ) {
			VZB.global.render( $( '#vzb-panel-global' ) );
		}
	}

	function renderPanels() {
		renderStyle();
		renderElement();
	}

	function emptyHint( text, icon ) {
		return h( 'div', { class: 'vzb-empty' }, [ VZB.icon( icon || 'touch-app', 'vzb-empty-i' ), h( 'p', null, text ) ] );
	}

	/* Add panel */

	function renderAdd() {
		var panel = $( '#vzb-panel-add' );
		var search = h( 'input', { type: 'search', class: 'vzb-search', placeholder: __( 'Search elements…', 'varz-builder' ), 'aria-label': __( 'Search elements', 'varz-builder' ) } );
		var list = h( 'div' );
		// the Library window (assets/js/library-window.js): sections, pages, patterns with live previews
		if ( cfg.library && VZB.libraryWindow ) {
			panel.append( h( 'button', { type: 'button', class: 'vzb-btn vzb-lib-open', 'aria-haspopup': 'dialog', onclick: function () {
				openLibrary();
			} }, [ VZB.icon( 'stacks' ), h( 'span', null, __( 'Library', 'varz-builder' ) ), h( 'small', null, __( 'Sections, pages, patterns', 'varz-builder' ) ) ] ) );
		}
		panel.append( h( 'div', { class: 'vzb-search-wrap' }, [ VZB.icon( 'search' ), search ] ), list, h( 'p', { class: 'vzb-help' }, __( 'Click to insert after the selected element (or into an empty container), or drag onto the page. Right click an element on the page → "Save as template" to reuse it.', 'varz-builder' ) ) );

		function tile( item ) {
			var btn = h( 'button', {
				type: 'button',
				class: 'vzb-tile',
				draggable: 'true',
				title: item.title,
				onclick: function () {
					if ( S.root ) {
						insertItem( item );
					}
				},
				ondragstart: function ( e ) {
					S.drag = { item: item };
					e.dataTransfer.effectAllowed = 'copy';
					e.dataTransfer.setData( 'text/plain', '' );
				},
				ondragend: endDrag,
			}, [ VZB.icon( item.icon || 'stacks', 'vzb-tile-icon' ), h( 'span', { class: 'vzb-tile-title' }, item.title ) ] );
			if ( ! item.templateId ) {
				return btn;
			}
			return h( 'div', { class: 'vzb-tile-wrap' }, [ btn, h( 'button', {
				type: 'button',
				class: 'vzb-tile-del',
				title: __( 'Move template to trash', 'varz-builder' ),
				/* translators: %s: template name */
				'aria-label': sprintf( __( 'Delete template %s', 'varz-builder' ), item.title ),
				onclick: function () {
					deleteTemplate( item );
				},
			}, VZB.icon( 'close' ) ) ] );
		}

		S.drawAdd = function () {
			var q = search.value.trim().toLowerCase();
			list.textContent = '';
			var groups = {};
			( S.templates || [] ).concat( VZB.library.items, cfg.patterns || [] ).forEach( function ( item ) {
				if ( q && item.title.toLowerCase().indexOf( q ) < 0 && item.group.toLowerCase().indexOf( q ) < 0 ) {
					return;
				}
				( groups[ item.group ] = groups[ item.group ] || [] ).push( item );
			} );
			Object.keys( groups ).forEach( function ( g ) {
				list.append(
					h( 'h4', { class: 'vzb-h' }, g ),
					h( 'div', { class: 'vzb-tiles' }, groups[ g ].map( tile ) )
				);
			} );
		};
		search.addEventListener( 'input', S.drawAdd );
		S.drawAdd();
		loadTemplates();
	}

	/* ---------- Library window: what it inserts goes the way of the Add panel's items (insertHtml: ids) ---------- */

	/** the page's top level element that holds el (sections go next to it, never into a card) */
	function topLevel( el ) {
		while ( el && el.parentElement && el.parentElement !== S.root ) {
			el = el.parentElement;
		}
		return el && el.parentElement === S.root ? el : null;
	}

	function openLibrary() {
		if ( ! S.root || ! VZB.libraryWindow ) {
			return;
		}
		if ( S.preview ) {
			togglePreview();
		}
		VZB.libraryWindow.open( {
			config: cfg.library,
			restRoot: cfg.restRoot,
			nonce: cfg.nonce,
			toast: toast,
			isEmpty: function () {
				return ! S.root.children.length;
			},
			// a section: after the top level element of the selection, else at the end of the page
			insertSection: function ( html ) {
				var top = S.selected && inRoot( S.selected ) ? topLevel( S.selected ) : null;
				insertHtml( html, top || S.root, top ? 'after' : 'inside' );
			},
			// a page: at the end, or instead of everything (one undo step either way)
			insertPage: function ( html, replace ) {
				if ( replace ) {
					select( null );
					S.root.textContent = '';
				}
				insertHtml( html, S.root, 'inside' );
				if ( replace ) {
					S.win.scrollTo( 0, 0 );
				}
			},
			// a pattern: like an Add panel item (after the selected element or into an empty container)
			insertPattern: function ( html ) {
				insertItem( { html: html } );
			},
		} );
	}

	/** "Add from library" over an empty page */
	function updateEmptyLibrary() {
		var btn = $( '#vzb-empty-lib' );
		if ( ! cfg.library || ! VZB.libraryWindow || ! S.root ) {
			return;
		}
		if ( ! btn ) {
			btn = h( 'button', { type: 'button', id: 'vzb-empty-lib', class: 'vzb-btn vzb-btn-primary vzb-empty-lib', 'aria-haspopup': 'dialog', onclick: openLibrary }, [ VZB.icon( 'stacks' ), h( 'span', null, __( 'Add from library', 'varz-builder' ) ) ] );
			$( '#vzb-stage' ).append( btn );
		}
		btn.hidden = !! S.root.children.length || !! S.preview;
	}

	/* ---------- templates = core reusable patterns (wp_block, not synced, "VARZ" category) ---------- */

	// saved templates: a "VARZ content" block (older ones: a Custom HTML block)
	var HTML_BLOCK = /^\s*<!-- wp:(?:html|varz\/content) -->\n?([\s\S]*?)\n?<!-- \/wp:(?:html|varz\/content) -->\s*$/;

	function api( path, opts ) {
		opts = opts || {};
		return fetch( cfg.restRoot + path, {
			method: opts.method || 'GET',
			credentials: 'same-origin',
			headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': cfg.nonce },
			body: opts.body ? JSON.stringify( opts.body ) : undefined,
		} ).then( function ( res ) {
			return res.json().then( function ( json ) {
				if ( ! res.ok ) {
					throw new Error( ( json && json.message ) || sprintf( /* translators: %s: HTTP status code */ __( 'Request failed (%s)', 'varz-builder' ), res.status ) );
				}
				return json;
			} );
		} );
	}

	function loadTemplates() {
		return api( 'wp/v2/blocks?per_page=100&context=edit&_fields=id,title,content' ).then( function ( list ) {
			S.templates = list.map( function ( b ) {
				var m = HTML_BLOCK.exec( ( b.content && b.content.raw ) || '' );
				return m ? { id: 'tpl-' + b.id, templateId: b.id, group: __( 'My templates', 'varz-builder' ), title: ( b.title && b.title.raw ) || __( 'Template', 'varz-builder' ), icon: 'bookmark', html: V.plainHtml( m[ 1 ] ) } : null;
			} ).filter( Boolean );
			if ( S.drawAdd ) {
				S.drawAdd();
			}
		} ).catch( function () {
			S.templates = [];
		} );
	}

	function templateCategory() {
		return api( 'wp/v2/wp_pattern_category?slug=varz&_fields=id' ).then( function ( terms ) {
			if ( terms.length ) {
				return terms[ 0 ].id;
			}
			return api( 'wp/v2/wp_pattern_category', { method: 'POST', body: { name: 'VARZ', slug: 'varz' } } ).then( function ( t ) {
				return t.id;
			} );
		} ).catch( function () {
			return 0;
		} );
	}

	function saveTemplate( el ) {
		flushCommit();
		var html = cleanHtml( el );
		askText( __( 'Save as template', 'varz-builder' ), __( 'Template name', 'varz-builder' ), templateName( el ) ).then( function ( title ) {
			if ( ! title ) {
				return;
			}
			return templateCategory().then( function ( cat ) {
				var body = {
					title: title,
					status: 'publish',
					content: '<!-- wp:varz/content -->\n' + V.siteHtml( html ) + '\n<!-- /wp:varz/content -->',
					meta: { wp_pattern_sync_status: 'unsynced' },
				};
				if ( cat ) {
					body.wp_pattern_category = [ cat ];
				}
				return api( 'wp/v2/blocks', { method: 'POST', body: body } );
			} ).then( function () {
				toast( __( 'Template saved - find it in Add → My templates', 'varz-builder' ), 'success' );
				return loadTemplates();
			} );
		} ).catch( function ( err ) {
			toast( err.message, 'error', 6000 );
		} );
	}

	function deleteTemplate( item ) {
		if ( ! window.confirm( sprintf( /* translators: %s: template name */ __( 'Move template "%s" to trash?', 'varz-builder' ), item.title ) ) ) {
			return;
		}
		api( 'wp/v2/blocks/' + item.templateId, { method: 'DELETE' } ).then( function () {
			toast( __( 'Template moved to trash', 'varz-builder' ) );
			return loadTemplates();
		} ).catch( function ( err ) {
			toast( err.message, 'error' );
		} );
	}

	/* Style panel */

	function bpIndex( key ) {
		for ( var i = 0; i < P.breakpoints.length; i++ ) {
			if ( P.breakpoints[ i ].key === key ) {
				return i;
			}
		}
		return 0;
	}

	/** Value the element gets at current breakpoint from wider ones (desktop-first cascade) */
	function inherited( map, key ) {
		if ( S.state ) {
			return map[ '--' + key ] ? sprintf( /* translators: %s: CSS value of the normal state */ __( 'normal: %s', 'varz-builder' ), map[ '--' + key ] ) : '';
		}
		for ( var i = bpIndex( S.bp ) - 1; i >= 0; i-- ) {
			var bp = P.breakpoints[ i ];
			var v = map[ P.varName( key, bp.key ) ];
			if ( v ) {
				return v + '  ← ' + bp.title;
			}
		}
		return '';
	}

	function prettyStyle( el ) {
		return SA.parse( el.getAttribute( 'style' ) ).map( function ( dcl ) {
			return dcl.name + ':' + dcl.value + ';';
		} ).join( '\n' );
	}

	function renderStyle() {
		closePicker();
		var panel = $( '#vzb-panel-style' );
		panel.textContent = '';
		var el = S.selected;
		if ( ! el ) {
			panel.append( emptyHint( __( 'Select an element on the page to edit its styles.', 'varz-builder' ) ) );
			return;
		}
		var bp = P.breakpoints[ bpIndex( S.bp ) ];

		//context: element, breakpoint, state
		var stateSelect = h( 'select', {
			'aria-label': __( 'State', 'varz-builder' ),
			onchange: function () {
				S.state = stateSelect.value;
				renderStyle();
			},
		}, [ h( 'option', { value: '' }, __( 'Normal state', 'varz-builder' ) ) ].concat( P.states.map( function ( st ) {
			return h( 'option', { value: st.id }, st.title + ' (' + st.hint + ')' );
		} ) ) );
		stateSelect.value = S.state;

		panel.append( h( 'div', { class: 'vzb-ctx' }, [
			h( 'div', { class: 'vzb-ctx-row' }, [
				h( 'code', { class: 'vzb-ctx-el' }, label( el ) ),
				h( 'span', { class: 'vzb-chip' + ( S.bp && ! S.state ? ' is-bp' : '' ), title: __( 'Switch breakpoints in the top bar', 'varz-builder' ) }, S.state ? __( 'all widths', 'varz-builder' ) : bp.title + ' ' + bp.hint ),
			] ),
			stateSelect,
			S.state && S.bp ? h( 'p', { class: 'vzb-help' }, __( 'State styles are not responsive - they apply on all widths.', 'varz-builder' ) ) : null,
			h( 'div', { class: 'vzb-ctx-row' }, [
				h( 'button', { type: 'button', class: 'vzb-link', title: 'Ctrl+Alt+C', onclick: function () {
					runAction( 'copy-style' );
				} }, [ VZB.icon( 'copy' ), __( 'Copy style', 'varz-builder' ) ] ),
				h( 'button', { type: 'button', class: 'vzb-link', title: __( 'Ctrl+Alt+V - also to all Ctrl+clicked elements', 'varz-builder' ), disabled: getStyleClipboard() === null, onclick: function () {
					runAction( 'paste-style' );
				} }, [ VZB.icon( 'paste-style' ), __( 'Paste style', 'varz-builder' ) ] ),
				h( 'button', { type: 'button', class: 'vzb-link', onclick: function () {
					el.removeAttribute( 'style' );
					commit();
					renderStyle();
				} }, [ VZB.icon( 'delete' ), __( 'Clear all', 'varz-builder' ) ] ),
			] ),
		] ) );

		//raw style attribute - the source of truth, editable
		var raw = h( 'textarea', { class: 'vzb-raw', rows: '4', spellcheck: 'false', 'aria-label': __( 'style attribute', 'varz-builder' ), placeholder: '--d:flex;\n--g:20px;' } );
		raw.value = prettyStyle( el );
		raw.addEventListener( 'input', function () {
			var str = SA.serialize( SA.parse( raw.value ) );
			if ( str ) {
				el.setAttribute( 'style', str );
			} else {
				el.removeAttribute( 'style' );
			}
			commitSoon();
		} );
		raw.addEventListener( 'change', function () {
			commit();
			renderStyle();
		} );
		panel.append( h( 'details', { class: 'vzb-group', open: S.openGroups.raw !== false, ontoggle: function ( e ) {
			S.openGroups.raw = e.target.open;
		} }, [ h( 'summary', null, [ VZB.icon( 'css' ), h( 'span', { class: 'vzb-summary-title' }, __( 'style attribute', 'varz-builder' ) ), h( 'span', { class: 'vzb-count' }, String( SA.parse( el.getAttribute( 'style' ) ).length ) ) ] ), raw ] ) );

		var groups;
		if ( S.state ) {
			var st = P.states.filter( function ( s ) {
				return s.id === S.state;
			} )[ 0 ];
			var props = {};
			st.keys.forEach( function ( k ) {
				props[ k ] = 1;
			} );
			groups = [ { id: 'state-' + st.id, title: st.title, props: props } ];
		} else {
			groups = P.groups;
		}

		var map = SA.read( el );
		groups.forEach( function ( group ) {
			var keys = Object.keys( group.props ).filter( function ( k ) {
				return P.byKey[ k ];
			} );
			var count = h( 'span', { class: 'vzb-count' } );
			var body = h( 'div', { class: 'vzb-fields' } );
			var det = h( 'details', {
				class: 'vzb-group',
				open: S.state ? true : !! S.openGroups[ group.id ],
				ontoggle: function () {
					S.openGroups[ group.id ] = det.open;
				},
			}, [ h( 'summary', null, [ VZB.icon( group.icon || ( S.state ? 'touch-app' : 'tune' ) ), h( 'span', { class: 'vzb-summary-title' }, group.title ), count ] ), body ] );

			function updateCount() {
				var current = SA.read( el );
				var n = keys.filter( function ( k ) {
					return current[ P.varName( k, S.bp, S.state ) ];
				} ).length;
				count.textContent = n ? String( n ) : '';
			}
			var changed = function () {
				updateCount();
				raw.value = document.activeElement === raw ? raw.value : prettyStyle( el );
			};
			// four sides in one row (when the group has all four): after their shorthand, else in place of the first
			var sets = P.compound.filter( function ( s ) {
				return s.type === 'sides' && s.keys.every( function ( k ) {
					return keys.indexOf( k ) > -1;
				} );
			} );
			var inRow = {};
			sets.forEach( function ( s ) {
				s.keys.forEach( function ( k ) {
					inRow[ k ] = true;
				} );
			} );
			keys.forEach( function ( k ) {
				sets.forEach( function ( s ) {
					if ( ! s.after && s.keys[ 0 ] === k ) {
						body.append( sidesField( el, s, map, changed ) );
					}
				} );
				if ( ! inRow[ k ] ) {
					body.append( styleField( el, k, map, changed ) );
				}
				sets.forEach( function ( s ) {
					if ( s.after === k ) {
						body.append( sidesField( el, s, map, changed ) );
					}
				} );
			} );
			updateCount();
			panel.append( det );
		} );
	}

	/** "var(--x)" -> "var(--x, fallback)" for framework tokens and global variables, so markup stays portable */
	function withFallback( value ) {
		var v = VZB.tokens.withFallback( value );
		if ( v === value ) {
			v = String( value ).replace( /^\s*var\(\s*(--vz-[a-z0-9-]+)\s*\)\s*$/, function ( all, n ) {
				var base = VZB.global.variableValue( n );
				return base ? 'var(' + n + ', ' + base + ')' : all;
			} );
		}
		return v;
	}

	/** current value of a variable inside the canvas (theme + tokens + global overrides applied) */
	function resolvedVar( value ) {
		var m = /var\(\s*(--[a-z0-9-]+)/i.exec( value || '' );
		if ( ! m || ! S.doc ) {
			return '';
		}
		return S.win.getComputedStyle( S.doc.documentElement ).getPropertyValue( m[ 1 ] ).trim();
	}

	/* ---------- compound fields (props.js "compound"): type "sides" = four sides in one row ---------- */

	var SIDE_GLYPHS = [ '↑', '→', '↓', '←' ];

	function sidesField( el, set, map, onChange ) {
		var names = [ __( 'top', 'varz-builder' ), __( 'right', 'varz-builder' ), __( 'bottom', 'varz-builder' ), __( 'left', 'varz-builder' ) ];
		var row = h( 'div', { class: 'vzb-field vzb-sides-field', role: 'group', 'aria-label': set.title } );
		var mark = function () {
			row.classList.toggle( 'is-set', !! row.querySelector( '.vzb-side.is-set' ) );
		};
		row.append(
			h( 'span', { class: 'vzb-label' }, set.title ),
			h( 'div', { class: 'vzb-sides' }, set.keys.map( function ( k, i ) {
				return styleField( el, k, map, function () {
					mark();
					onChange();
				}, { glyph: SIDE_GLYPHS[ i ], side: names[ i ] } );
			} ) )
		);
		mark();
		return row;
	}

	/* ---------- values a style field offers: variables (by name), framework values, CSS-wide keywords ---------- */

	var CUSTOM = '\u0000custom';
	var VAR_RE = /^\s*var\(\s*(--[a-z0-9_-]+)/i;
	var COMPONENT_NAMES = { btn: __( 'Button', 'varz-builder' ) };

	/** a CSS property for people: "background-color" -> "Background color" (the CSS name stays in the tooltips) */
	function propLabel( property ) {
		var text = String( property ).replace( /-/g, ' ' );
		return text.charAt( 0 ).toUpperCase() + text.slice( 1 );
	}

	/** a variable's name for people: its label (Global > Variables, palette), else from the token name */
	function varLabel( name ) {
		var known = VZB.global.variables().filter( function ( v ) {
			return v.name === name;
		} )[ 0 ];
		if ( known && known.label ) {
			return known.label;
		}
		var parts = name.replace( /^--(vz-)?/, '' ).split( '-' );
		var last = parts.length > 1 && P.byKey[ parts[ parts.length - 1 ] ];
		if ( last ) {
			parts.pop();
		}
		parts[ 0 ] = COMPONENT_NAMES[ parts[ 0 ] ] || parts[ 0 ].charAt( 0 ).toUpperCase() + parts[ 0 ].slice( 1 );
		return parts.join( ' ' ) + ( last ? ' ' + last.property.replace( /-/g, ' ' ) : '' );
	}

	/** var(--a) and var(--a, 4px) are the same choice */
	function sameValue( a, b ) {
		var x = VAR_RE.exec( a || '' );
		var y = VAR_RE.exec( b || '' );
		return x && y ? x[ 1 ] === y[ 1 ] : String( a ).trim() === String( b ).trim();
	}

	/** [ { value, label, group: 'var' | 'value' | 'css', name? } ] from the field's suggestion list */
	function fieldChoices( listId ) {
		var list = d.getElementById( listId );
		var seen = {};
		var out = [];
		( list ? Array.prototype.map.call( list.options, function ( o ) {
			return o.value;
		} ) : [] ).forEach( function ( v ) {
			if ( seen[ v ] ) {
				return;
			}
			seen[ v ] = true;
			var m = VAR_RE.exec( v );
			out.push( m ? { value: v, group: 'var', name: m[ 1 ], label: varLabel( m[ 1 ] ) } : { value: v, group: P.globals.indexOf( v ) > -1 ? 'css' : 'value', label: v } );
		} );
		return out;
	}

	var CHOICE_GROUPS = [
		[ 'recent', __( 'Recently used', 'varz-builder' ) ],
		[ 'var', __( 'Variables', 'varz-builder' ) ],
		[ 'value', __( 'Values', 'varz-builder' ) ],
		[ 'css', __( 'CSS-wide', 'varz-builder' ) ],
	];

	/* ---------- the chooser: one list under the focused text field (combobox) ---------- */

	var picker = { el: null, input: null, shown: [], active: -1, pick: null };

	function pickerList() {
		if ( ! picker.el ) {
			picker.el = h( 'ul', { id: 'vzb-picker', class: 'vzb-picker', role: 'listbox', 'aria-label': __( 'Values', 'varz-builder' ), hidden: true } );
			// mousedown: the field keeps the focus
			picker.el.addEventListener( 'mousedown', function ( e ) {
				e.preventDefault();
				var li = e.target.closest( '[role="option"]' );
				if ( li ) {
					pickerChoose( +li.getAttribute( 'data-i' ) );
				}
			} );
			d.body.append( picker.el );
			// the panel scrolls: the list would stay behind
			d.addEventListener( 'scroll', function ( e ) {
				if ( e.target !== picker.el ) {
					closePicker();
				}
			}, true );
		}
		return picker.el;
	}

	function pickerActive( i ) {
		var options = picker.el.querySelectorAll( '[role="option"]' );
		if ( ! options.length ) {
			return;
		}
		picker.active = ( i + options.length ) % options.length;
		options.forEach( function ( o, n ) {
			o.setAttribute( 'aria-selected', n === picker.active ? 'true' : 'false' );
		} );
		var cur = options[ picker.active ];
		picker.input.setAttribute( 'aria-activedescendant', cur.id );
		cur.scrollIntoView( { block: 'nearest' } );
	}

	/** filter: text typed in the field (empty = all) */
	function openPicker( input, choices, filter, isColor, pick ) {
		var list = pickerList();
		var q = String( filter || '' ).trim().toLowerCase();
		var shown = q ? choices.filter( function ( c ) {
			return c.label.toLowerCase().indexOf( q ) > -1 || c.value.toLowerCase().indexOf( q ) > -1;
		} ) : choices;
		if ( ! shown.length ) {
			closePicker();
			return;
		}
		picker.input = input;
		picker.shown = shown;
		picker.pick = pick;
		picker.active = -1;
		list.textContent = '';
		var i = 0;
		CHOICE_GROUPS.forEach( function ( g ) {
			var items = shown.filter( function ( c ) {
				return c.group === g[ 0 ];
			} );
			if ( ! items.length ) {
				return;
			}
			list.append( h( 'li', { class: 'vzb-picker-group', role: 'presentation' }, g[ 1 ] ) );
			items.forEach( function ( c ) {
				var resolved = VAR_RE.test( c.value ) ? resolvedVar( c.value ) : '';
				list.append( h( 'li', { id: 'vzb-pick-' + i, role: 'option', 'aria-selected': 'false', 'data-i': shown.indexOf( c ), title: c.value, class: sameValue( c.value, input.value ) ? 'is-current' : null }, [
					isColor ? h( 'span', { class: 'vzb-picker-swatch', style: 'background:' + ( resolved || c.value ) } ) : null,
					h( 'span', { class: 'vzb-picker-label' }, c.label ),
					resolved ? h( 'span', { class: 'vzb-picker-value' }, resolved ) : null,
				] ) );
				i++;
			} );
		} );
		var r = input.getBoundingClientRect();
		list.style.left = Math.max( 4, r.left ) + 'px';
		list.style.top = ( r.bottom + 2 ) + 'px';
		list.style.minWidth = Math.max( r.width, 200 ) + 'px';
		list.style.maxHeight = Math.max( 120, Math.min( 320, d.documentElement.clientHeight - r.bottom - 12 ) ) + 'px';
		list.hidden = false;
		input.setAttribute( 'aria-expanded', 'true' );
	}

	function closePicker() {
		if ( ! picker.el || picker.el.hidden ) {
			return;
		}
		picker.el.hidden = true;
		if ( picker.input ) {
			picker.input.setAttribute( 'aria-expanded', 'false' );
			picker.input.removeAttribute( 'aria-activedescendant' );
		}
		picker.input = null;
	}

	function pickerChoose( i ) {
		var c = picker.shown[ i ];
		var pick = picker.pick;
		closePicker();
		if ( c && pick ) {
			pick( c.value );
		}
	}

	/** colors for the gradient editor: the palette and color variables (with fallbacks), their current values */
	function gradientPalette() {
		return VZB.global.variables( 'color' ).map( function ( v ) {
			var value = 'var(' + v.name + ')';
			return { label: v.label || varLabel( v.name ), value: withFallback( value ), color: resolvedVar( value ) };
		} );
	}

	/* ---------- recently used values (this browser only): the first group of the chooser ---------- */

	var RECENT_KEY = 'vzb-recent';

	function recentAll() {
		try {
			var all = JSON.parse( window.localStorage.getItem( RECENT_KEY ) || '{}' );
			return all && typeof all === 'object' ? all : {};
		} catch ( e ) {
			return {};
		}
	}

	/** cat: "color" for all color fields, else the style key */
	function recentList( cat ) {
		var list = recentAll()[ cat ];
		return Array.isArray( list ) ? list : [];
	}

	function rememberValue( cat, v ) {
		v = String( v || '' ).trim();
		if ( ! v || v.length > 200 ) {
			return;
		}
		try {
			var all = recentAll();
			all[ cat ] = [ v ].concat( recentList( cat ).filter( function ( x ) {
				return x !== v;
			} ) ).slice( 0, 6 );
			window.localStorage.setItem( RECENT_KEY, JSON.stringify( all ) );
		} catch ( e ) {}
	}

	/** [ a, b, c, d ] (sides or corners) -> the shortest shorthand */
	function shorthand4( v ) {
		if ( v[ 0 ] === v[ 1 ] && v[ 1 ] === v[ 2 ] && v[ 2 ] === v[ 3 ] ) {
			return v[ 0 ];
		}
		if ( v[ 0 ] === v[ 2 ] && v[ 1 ] === v[ 3 ] ) {
			return v[ 0 ] + ' ' + v[ 1 ];
		}
		if ( v[ 1 ] === v[ 3 ] ) {
			return v[ 0 ] + ' ' + v[ 1 ] + ' ' + v[ 2 ];
		}
		return v.join( ' ' );
	}

	/** "a b c d" -> 4 parts; null when it is not 1-4 parts (or has a "/") */
	function parts4( v ) {
		if ( /\//.test( v || '' ) ) {
			return null;
		}
		var p = String( v || '' ).trim().split( /\s+(?![^(]*\))/ ).filter( Boolean );
		if ( p.length > 4 ) {
			return null;
		}
		return p.length ? [ p[ 0 ], p[ 1 ] || p[ 0 ], p[ 2 ] || p[ 0 ], p[ 3 ] || p[ 1 ] || p[ 0 ] ] : [ '', '', '', '' ];
	}

	var NUM_RE = /^(-?\d*\.?\d+)([a-z%]*)$/i;

	function numeric( v ) {
		var m = NUM_RE.exec( String( v || '' ).trim() );
		return m ? { n: parseFloat( m[ 1 ] ), u: m[ 2 ] } : null;
	}

	/* ---------- style fields ---------- */

	/**
	 * One property: a dropdown (keyword lists), a number, or a text field with a chooser (variables by name).
	 * side: { glyph, side } - a compact cell for a sides row (sidesField) instead of a labelled row;
	 * custom: a text field whatever the property's kind ("Custom value..." in a dropdown).
	 */
	function styleField( el, key, map, onChange, side, custom ) {
		var def = P.byKey[ key ];
		//varz naming quirk: in state groups "bs" is box-shadow (--hov-bs), in base props it is border-style
		if ( S.state && key === 'bs' ) {
			def = Object.assign( {}, P.byKey.bsh, { key: 'bs' } );
		}
		var name = P.varName( key, S.bp, S.state );
		var nice = propLabel( def.property );
		var val = map[ name ] || '';
		var id = 'vzb-f-' + name.replace( /[^a-z0-9-]/gi, '' );
		var row = h( 'div', { class: ( side ? 'vzb-input vzb-side' : 'vzb-field' ) + ( val ? ' is-set' : '' ) } );
		var choices = fieldChoices( 'vzb-dl-' + ( S.state ? S.state + '-' : '' ) + key );
		var isColor = def.type === 'color';
		var kind = custom ? 'text' : def.kind || 'text';
		if ( kind === 'number' && val && ! /^-?\d*\.?\d+$/.test( val.trim() ) ) {
			kind = 'text';
		}
		var placeholder = inherited( map, key );
		var input;
		var chip = null;
		var recentCat = isColor ? 'color' : key;
		var combo = !! ( choices.length || recentList( recentCat ).length );
		var scrub = def.scrub;
		var unitSel = null;

		function remember( v ) {
			rememberValue( recentCat, v );
		}

		/** the chooser's list: recently used values first */
		function choicesNow() {
			return recentList( recentCat ).map( function ( v ) {
				var m = VAR_RE.exec( v );
				return { value: v, group: 'recent', name: m ? m[ 1 ] : null, label: m ? varLabel( m[ 1 ] ) : v };
			} ).concat( choices );
		}

		/* numbers: drag the label, ↑ / ↓ in the field (Shift: x10) */
		function stepFor( u ) {
			return scrub.unitless ? scrub.step : ( u === 'em' || u === 'rem' ? 0.1 : 1 );
		}

		function startValue() {
			var now = numeric( input.value );
			if ( now ) {
				return now;
			}
			if ( input.value.trim() ) {
				return null;
			}
			// empty: from the inherited value, else 0
			return numeric( String( placeholder || '' ).replace( /^[^:]*:\s*/, '' ).split( /\s+/ )[ 0 ] ) || { n: 0, u: '' };
		}

		function nudge( steps, from ) {
			var u = from.u || ( scrub.unitless ? '' : ( unitSel ? unitSel.value : 'px' ) );
			var st = stepFor( u );
			var decimals = ( String( st ).split( '.' )[ 1 ] || '' ).length;
			var n = +( from.n + steps * st ).toFixed( decimals );
			if ( def.number ) {
				n = Math.max( def.number.min === undefined ? -Infinity : def.number.min, Math.min( def.number.max === undefined ? Infinity : def.number.max, n ) );
			}
			var v = String( n ) + ( scrub.unitless ? '' : u );
			setValue( v );
			apply( v );
			if ( unitSel ) {
				syncUnit();
			}
		}

		function scrubKey( e ) {
			if ( ! scrub || kind !== 'text' || ( e.key !== 'ArrowUp' && e.key !== 'ArrowDown' ) || e.altKey || picker.input === input ) {
				return false;
			}
			var from = numeric( input.value );
			if ( ! from ) {
				return false;
			}
			e.preventDefault();
			nudge( ( e.key === 'ArrowUp' ? 1 : -1 ) * ( e.shiftKey ? 10 : 1 ), from );
			commitSoon();
			return true;
		}

		function scrubDrag( handle ) {
			if ( ! scrub ) {
				return;
			}
			handle.classList.add( 'is-scrub' );
			handle.addEventListener( 'pointerdown', function ( e ) {
				var from = e.button === 0 ? startValue() : null;
				handle.vzMoved = false;
				if ( ! from ) {
					return;
				}
				var x0 = e.clientX;
				var last = 0;
				handle.setPointerCapture( e.pointerId );
				var move = function ( ev ) {
					var dx = ev.clientX - x0;
					if ( ! handle.vzMoved && Math.abs( dx ) < 3 ) {
						return;
					}
					handle.vzMoved = true;
					var steps = Math.round( dx / 3 ) * ( ev.shiftKey ? 10 : 1 );
					if ( steps !== last ) {
						last = steps;
						nudge( steps, from );
					}
				};
				var up = function () {
					handle.removeEventListener( 'pointermove', move );
					handle.removeEventListener( 'pointerup', up );
					handle.removeEventListener( 'pointercancel', up );
					if ( handle.vzMoved ) {
						remember( input.value );
						commit();
					}
				};
				handle.addEventListener( 'pointermove', move );
				handle.addEventListener( 'pointerup', up );
				handle.addEventListener( 'pointercancel', up );
			} );
			// a drag is not a click on the label (that would move the focus)
			handle.addEventListener( 'click', function ( e ) {
				if ( handle.vzMoved ) {
					e.preventDefault();
				}
			} );
		}

		function syncUnit() {
			var now = numeric( input.value );
			var u = now && now.u ? now.u : unitSel.value;
			if ( ! Array.prototype.some.call( unitSel.options, function ( o ) {
				return o.value === u;
			} ) ) {
				unitSel.append( h( 'option', { value: u }, u ) );
			}
			unitSel.value = u;
			unitSel.hidden = !! input.value.trim() && ! now;
		}

		function apply( v ) {
			if ( SA.write( el, ( function () {
				var c = {};
				c[ name ] = v;
				return c;
			}() ) ) ) {
				commitSoon();
			}
			row.classList.toggle( 'is-set', !! String( v ).trim() );
			if ( swatch && SA.hex6( v ) ) {
				swatch.value = SA.hex6( v );
			}
			updateHint( v );
			onChange();
		}

		/** the control shows v (a dropdown gets an option for a value it does not list) */
		function setValue( v ) {
			if ( kind === 'select' ) {
				var match = Array.prototype.filter.call( input.options, function ( o ) {
					return o.value !== CUSTOM && ( o.value === v || ( v && sameValue( o.value, v ) ) );
				} )[ 0 ];
				if ( ! match ) {
					match = h( 'option', { value: v }, v );
					input.insertBefore( match, input.options[ 1 ] || null );
				}
				input.value = match.value;
			} else {
				input.value = v;
			}
			if ( unitSel ) {
				syncUnit();
			}
		}

		if ( kind === 'select' ) {
			input = h( 'select', { id: id } );
			input.append( h( 'option', { value: '' }, placeholder ? '— ' + placeholder : '—' ) );
			CHOICE_GROUPS.forEach( function ( g ) {
				var items = choices.filter( function ( c ) {
					return c.group === g[ 0 ];
				} );
				if ( items.length ) {
					input.append( h( 'optgroup', { label: g[ 1 ] }, items.map( function ( c ) {
						var resolved = c.group === 'var' ? resolvedVar( c.value ) : '';
						return h( 'option', { value: c.value }, c.label + ( resolved ? ' (' + resolved + ')' : '' ) );
					} ) ) );
				}
			} );
			input.append( h( 'option', { value: CUSTOM }, __( 'Custom value…', 'varz-builder' ) ) );
			setValue( val );
			input.addEventListener( 'change', function () {
				if ( input.value === CUSTOM ) {
					var text = styleField( el, key, SA.read( el ), onChange, side, true );
					row.replaceWith( text );
					text.querySelector( 'input' ).focus();
					return;
				}
				var v = withFallback( input.value );
				apply( v );
				commit();
			} );
		} else if ( kind === 'number' ) {
			input = h( 'input', { type: 'number', id: id, value: val, placeholder: placeholder, min: def.number.min, max: def.number.max, step: def.number.step || 'any' } );
			input.addEventListener( 'input', function () {
				apply( input.value );
			} );
			input.addEventListener( 'change', function () {
				remember( input.value );
				commit();
			} );
		} else {
			input = h( 'input', {
				type: 'text',
				id: id,
				value: val,
				placeholder: placeholder,
				autocomplete: 'off',
				spellcheck: 'false',
				role: combo ? 'combobox' : null,
				'aria-autocomplete': combo ? 'list' : null,
				'aria-expanded': combo ? 'false' : null,
				'aria-controls': combo ? 'vzb-picker' : null,
			} );
			var pick = function ( v ) {
				input.value = v;
				apply( v );
				var full = withFallback( v );
				if ( full !== v ) {
					input.value = full;
					apply( full );
				}
				remember( input.value );
				commit();
			};
			var open = function ( filter ) {
				openPicker( input, choicesNow(), filter, isColor, pick );
			};
			input.addEventListener( 'input', function () {
				apply( input.value );
				if ( combo ) {
					open( input.value );
				}
			} );
			input.addEventListener( 'change', function () {
				var full = withFallback( input.value );
				if ( full !== input.value ) {
					input.value = full;
					apply( full );
				}
				remember( input.value );
				commit();
			} );
			if ( ! combo ) {
				input.addEventListener( 'keydown', scrubKey );
			}
			if ( combo ) {
				input.addEventListener( 'keydown', function ( e ) {
					if ( scrubKey( e ) ) {
						return;
					}
					var isOpen = picker.input === input;
					if ( e.key === 'ArrowDown' || e.key === 'ArrowUp' ) {
						e.preventDefault();
						if ( ! isOpen ) {
							open( '' );
						}
						pickerActive( picker.active + ( e.key === 'ArrowDown' ? 1 : -1 ) );
					} else if ( e.key === 'Enter' && isOpen && picker.active > -1 ) {
						e.preventDefault();
						var li = picker.el.querySelectorAll( '[role="option"]' )[ picker.active ];
						pickerChoose( +li.getAttribute( 'data-i' ) );
					} else if ( e.key === 'Escape' && isOpen ) {
						e.preventDefault();
						e.stopPropagation();
						closePicker();
					}
				} );
				input.addEventListener( 'blur', function () {
					if ( picker.input === input ) {
						closePicker();
					}
				} );
				// a variable shows by its name while the field is not being edited
				chip = h( 'span', { class: 'vzb-var-chip', 'aria-hidden': 'true', hidden: true } );
			}
		}

		//token / variable value: what it resolves to (and its name on the field), allow detaching to the literal value
		var hint = h( 'div', { class: 'vzb-token-hint', hidden: true } );
		function updateHint( v ) {
			var m = VAR_RE.exec( v || '' );
			var resolved = m ? resolvedVar( v ) : '';
			if ( chip ) {
				chip.hidden = ! m;
				chip.textContent = '';
				row.classList.toggle( 'has-var', !! m );
				if ( m ) {
					[
						isColor ? h( 'span', { class: 'vzb-picker-swatch', style: 'background:' + ( resolved || 'transparent' ) } ) : null,
						h( 'span', { class: 'vzb-picker-label' }, varLabel( m[ 1 ] ) ),
						resolved && ! side ? h( 'span', { class: 'vzb-picker-value' }, resolved ) : null,
					].forEach( function ( part ) {
						if ( part ) {
							chip.append( part );
						}
					} );
				}
			}
			if ( side ) {
				input.title = def.property + ' (' + side.side + ') · ' + name + ( resolved ? ' = ' + resolved : '' );
				return;
			}
			hint.hidden = ! resolved;
			hint.textContent = '';
			if ( resolved ) {
				hint.append(
					VZB.icon( 'data-object' ),
					h( 'span', { title: sprintf( /* translators: %s: CSS variable name */ __( 'Current value of %s', 'varz-builder' ), m[ 1 ] ) }, m[ 1 ] + ' = ' + resolved ),
					h( 'button', { type: 'button', class: 'vzb-link', title: __( 'Replace the variable with its current value (one-off, no longer follows the theme)', 'varz-builder' ), onclick: function () {
						setValue( resolved );
						apply( resolved );
						commit();
					} }, __( 'Detach', 'varz-builder' ) )
				);
			}
		}

		//breakpoints that have their own value for this property - click to jump there
		var marks = null;
		if ( ! S.state ) {
			var bps = P.breakpoints.filter( function ( b ) {
				return b.key && map[ P.varName( key, b.key ) ];
			} );
			if ( bps.length ) {
				marks = h( 'span', { class: 'vzb-marks' }, bps.map( function ( b ) {
					return h( 'button', {
						type: 'button',
						class: b.key === S.bp ? 'is-active' : null,
						title: '--' + key + '-' + b.key + ': ' + map[ P.varName( key, b.key ) ],
						/* translators: 1: breakpoint letter, 2: its width (e.g. ≤ 767px), 3: the value there */
						'aria-label': sprintf( __( 'Breakpoint %1$s (%2$s): %3$s', 'varz-builder' ), b.title, b.hint, map[ P.varName( key, b.key ) ] ),
						onclick: function () {
							setBp( b.key );
						},
					}, b.key );
				} ) );
			}
		}

		var swatch = null;
		var extra = null;
		var extras = [];
		if ( isColor ) {
			swatch = h( 'input', { type: 'color', class: 'vzb-swatch', 'aria-label': sprintf( /* translators: %s: CSS property */ __( '%s picker', 'varz-builder' ), nice ), value: SA.hex6( val ) || '#000000' } );
			swatch.addEventListener( 'input', function () {
				setValue( swatch.value );
				apply( swatch.value );
			} );
			swatch.addEventListener( 'change', function () {
				remember( swatch.value );
				commit();
			} );
			extra = swatch;
		} else if ( def.type === 'image' && window.wp && wp.media ) {
			extra = h( 'button', { type: 'button', class: 'vzb-mini', title: __( 'Choose from Media Library', 'varz-builder' ), onclick: function () {
				pickMedia( function ( url ) {
					setValue( 'url("' + url + '")' );
					apply( input.value );
					commit();
				} );
			} }, VZB.icon( 'image' ) );
		}
		if ( extra ) {
			extras.push( extra );
		}

		// lengths: the unit next to the number (changes the unit of the value, the number stays)
		if ( scrub && ! scrub.unitless && kind === 'text' && ! side ) {
			unitSel = h( 'select', { class: 'vzb-unit', 'aria-label': sprintf( /* translators: %s: CSS property */ __( '%s unit', 'varz-builder' ), nice ) }, [ 'px', '%', 'em', 'rem', 'vw', 'vh' ].map( function ( u ) {
				return h( 'option', { value: u }, u );
			} ) );
			unitSel.value = ( numeric( val ) || {} ).u || 'px';
			unitSel.addEventListener( 'change', function () {
				var now = numeric( input.value );
				if ( now && now.n !== 0 ) {
					var v = now.n + unitSel.value;
					setValue( v );
					apply( v );
					remember( v );
					commit();
				}
			} );
			input.addEventListener( 'input', syncUnit );
			syncUnit();
			extras.unshift( unitSel );
		}

		// border-radius: one box per corner (the shorthand "top-left top-right bottom-right bottom-left")
		if ( def.property === 'border-radius' && ! side ) {
			var cornersBox = null;
			var toggleCorners = function () {
				if ( cornersBox ) {
					cornersBox.remove();
					cornersBox = null;
					cornersBtn.setAttribute( 'aria-expanded', 'false' );
					return;
				}
				var parts = parts4( input.value );
				if ( ! parts ) {
					input.focus();
					return;
				}
				var names = [ __( 'Top left', 'varz-builder' ), __( 'Top right', 'varz-builder' ), __( 'Bottom right', 'varz-builder' ), __( 'Bottom left', 'varz-builder' ) ];
				var boxes = [];
				var cells = names.map( function ( n, i ) {
					var b = h( 'input', { type: 'text', value: parts[ i ], 'aria-label': nice + ' - ' + n, title: n, autocomplete: 'off' } );
					boxes.push( b );
					b.addEventListener( 'input', function () {
						var v = boxes.map( function ( x ) {
							return x.value.trim();
						} );
						var out = v.every( function ( x ) {
							return ! x;
						} ) ? '' : shorthand4( v.map( function ( x ) {
							return /^-?\d*\.?\d+$/.test( x ) && +x ? x + 'px' : x || '0';
						} ) );
						setValue( out );
						apply( out );
					} );
					b.addEventListener( 'change', commit );
					return h( 'span', { class: 'vzb-input vzb-side' }, [ h( 'span', { class: 'vzb-side-glyph', 'aria-hidden': 'true' }, [ '◜', '◝', '◞', '◟' ][ i ] ), b ] );
				} );
				cornersBox = h( 'div', { class: 'vzb-sides vzb-corners', role: 'group', 'aria-label': __( 'Corners', 'varz-builder' ) }, cells );
				row.append( cornersBox );
				cornersBtn.setAttribute( 'aria-expanded', 'true' );
			};
			var cornersBtn = h( 'button', { type: 'button', class: 'vzb-mini', title: __( 'Per corner', 'varz-builder' ), 'aria-label': nice + ': ' + __( 'Per corner', 'varz-builder' ), 'aria-expanded': 'false', onclick: toggleCorners }, VZB.icon( 'crop-free' ) );
			extras.push( cornersBtn );
			// different corners already: open
			var already = parts4( val );
			if ( already && already.some( function ( x ) {
				return x !== already[ 0 ];
			} ) ) {
				setTimeout( toggleCorners );
			}
		}

		// a visual editor under the field (value-editors.js): gradient (background image, background, mask),
		// shadow, transform, transition
		var visual = ( def.type === 'image' || key === 'bg' ) ? [ VZB.gradient, __( 'Gradient', 'varz-builder' ), 'palette' ] :
			def.property === 'box-shadow' ? [ VZB.shadow, __( 'Shadow editor', 'varz-builder' ), 'blur-on' ] :
			def.property === 'transform' ? [ VZB.transform, __( 'Transform editor', 'varz-builder' ), 'open-with' ] :
			def.property === 'transition' ? [ VZB.transition, __( 'Transition editor', 'varz-builder' ), 'history' ] : null;
		if ( visual && visual[ 0 ] && ! side ) {
			var visualBox = null;
			var visualBtn = h( 'button', { type: 'button', class: 'vzb-mini', title: visual[ 1 ], 'aria-label': nice + ': ' + visual[ 1 ], 'aria-expanded': 'false', onclick: function () {
				if ( visualBox ) {
					visualBox.remove();
					visualBox = null;
					visualBtn.setAttribute( 'aria-expanded', 'false' );
					return;
				}
				visualBox = visual[ 0 ].editor( { value: input.value, doc: d, palette: gradientPalette(), onChange: function ( v ) {
					setValue( v );
					apply( v );
				} } );
				// sliders, numbers, dropdowns report "change" when done: one undo step
				visualBox.addEventListener( 'change', function () {
					remember( input.value );
					commit();
				} );
				visualBox.addEventListener( 'click', function ( e ) {
					if ( e.target.closest( 'button' ) ) {
						commit();
					}
				} );
				row.append( visualBox );
				visualBtn.setAttribute( 'aria-expanded', 'true' );
			} }, VZB.icon( visual[ 2 ] ) );
			extras.push( visualBtn );
		}

		// background position: a 3 x 3 grid of the usual positions next to the field
		if ( key === 'bgp' && ! side ) {
			var POSITIONS = [ 'left top', 'top', 'right top', 'left', 'center', 'right', 'left bottom', 'bottom', 'right bottom' ];
			var NAMES = [ __( 'Top left', 'varz-builder' ), __( 'Top', 'varz-builder' ), __( 'Top right', 'varz-builder' ), __( 'Left', 'varz-builder' ), __( 'Center', 'varz-builder' ), __( 'Right', 'varz-builder' ), __( 'Bottom left', 'varz-builder' ), __( 'Bottom', 'varz-builder' ), __( 'Bottom right', 'varz-builder' ) ];
			var grid = h( 'span', { class: 'vzb-posgrid', role: 'group', 'aria-label': nice } );
			var press = function () {
				grid.querySelectorAll( 'button' ).forEach( function ( b ) {
					b.setAttribute( 'aria-pressed', sameValue( b.getAttribute( 'data-v' ), input.value ) || ( input.value === 'center center' && b.getAttribute( 'data-v' ) === 'center' ) ? 'true' : 'false' );
				} );
			};
			POSITIONS.forEach( function ( v, i ) {
				grid.append( h( 'button', { type: 'button', 'data-v': v, title: NAMES[ i ] + ' (' + v + ')', 'aria-label': NAMES[ i ], onclick: function () {
					var next = input.value === v ? '' : v;
					setValue( next );
					apply( next );
					commit();
					press();
				} } ) );
			} );
			input.addEventListener( 'input', press );
			press();
			extras.push( grid );
		}

		// text field with a chooser: the field, the variable's name over it, the arrow that opens the list
		var control = input;
		if ( chip ) {
			control = h( 'span', { class: 'vzb-combo' }, [
				input,
				chip,
				h( 'button', { type: 'button', class: 'vzb-pick', tabindex: '-1', 'aria-label': sprintf( /* translators: %s: CSS property */ __( 'Choose a %s value', 'varz-builder' ), nice.toLowerCase() ), onmousedown: function ( e ) {
					e.preventDefault();
					if ( picker.input === input ) {
						closePicker();
						return;
					}
					input.focus( { preventScroll: true } );
					openPicker( input, choicesNow(), '', isColor, pick );
				} }, VZB.icon( 'chevron' ) ),
			] );
		}

		if ( side ) {
			// one cell: the arrow, the field (named by its property), its breakpoint marks
			input.setAttribute( 'aria-label', nice );
			var glyph = h( 'span', { class: 'vzb-side-glyph', 'aria-hidden': 'true' }, side.glyph );
			scrubDrag( glyph );
			row.append( glyph, control );
			if ( marks ) {
				row.append( marks );
			}
			updateHint( val );
			return row;
		}

		var clear = h( 'button', { type: 'button', class: 'vzb-clear', title: sprintf( /* translators: %s: field name */ __( 'Remove %s', 'varz-builder' ), name ), 'aria-label': sprintf( /* translators: %s: field name */ __( 'Remove %s', 'varz-builder' ), name ), onclick: function () {
			setValue( '' );
			apply( '' );
			commit();
			input.focus();
		} }, VZB.icon( 'close' ) );

		var labelEl = h( 'label', { for: id, title: def.property + ' · ' + name + ( scrub ? ' - ' + __( 'drag to change', 'varz-builder' ) : '' ) }, nice );
		scrubDrag( labelEl );
		row.append(
			// the marks are buttons: next to the label, not in it (its name stays the property)
			h( 'span', { class: 'vzb-label' }, [ labelEl, marks ] ),
			h( 'div', { class: 'vzb-input' }, [ control ].concat( extras, [ clear ] ) ),
			hint
		);
		updateHint( val );
		return row;
	}

	/** Suggestions per style key: framework values + matching global variables. Rebuilt when variables change. */
	function buildDatalists() {
		var old = $( '#vzb-datalists' );
		var holder = h( 'div', { id: 'vzb-datalists', hidden: true } );
		Object.keys( P.byKey ).forEach( function ( key ) {
			var def = P.byKey[ key ];
			var values = VZB.global.optionsFor( key ).concat( def.options, P.globals );
			holder.append( h( 'datalist', { id: 'vzb-dl-' + key }, values.map( function ( v ) {
				return h( 'option', { value: v } );
			} ) ) );
		} );
		P.states.forEach( function ( st ) {
			st.keys.forEach( function ( key ) {
				var def = st.id && key === 'bs' ? P.byKey.bsh : P.byKey[ key ];
				var values = VZB.global.optionsFor( st.id + '-' + key, def ? def.type : '' ).concat( def ? def.options : [], P.globals );
				holder.append( h( 'datalist', { id: 'vzb-dl-' + st.id + '-' + key }, values.map( function ( v ) {
					return h( 'option', { value: v } );
				} ) ) );
			} );
		} );
		holder.append( h( 'datalist', { id: 'vzb-dl-vz-targets' }, VZ_TARGETS.map( function ( v ) {
			return h( 'option', { value: v } );
		} ) ) );
		holder.append( h( 'datalist', { id: 'vzb-dl-vz-on' }, [ 'click', 'esc', 'scroll', 'click,esc', 'click,esc,scroll' ].map( function ( v ) {
			return h( 'option', { value: v } );
		} ) ) );
		if ( old ) {
			old.replaceWith( holder );
		} else {
			d.body.append( holder );
		}
	}

	var rebuildDatalists = debounce( buildDatalists, 300 );

	/* ---------- VARZ interaction panel ---------- */

	var VZ_ATTRS = [ 'data-vz-toggle', 'data-vz-activate', 'data-vz-deactivate', 'data-vz-self-deactivation', 'data-vz-deactivate-on', 'data-vz-selector' ];
	var VZ_TARGET_SIBLINGS = { self: 'siblings', parent: 'parentSiblings', next: 'siblings', selector: 'selectorSiblings' };

	/** attributes of a simple interaction model { mode, target, alsoSelf, closeOthers, again } */
	function vzModelAttrs( m ) {
		var a = { 'data-vz-toggle': null, 'data-vz-activate': null, 'data-vz-deactivate': null, 'data-vz-self-deactivation': null };
		var self = m.alsoSelf && m.target !== 'self';
		if ( m.mode === 'toggle' ) {
			a[ 'data-vz-toggle' ] = m.target + ( self ? ',self' : '' );
		} else if ( m.mode === 'open' ) {
			a[ 'data-vz-activate' ] = ( self ? 'self,' : '' ) + m.target;
			if ( m.closeOthers ) {
				a[ 'data-vz-deactivate' ] = ( self ? 'siblings,' : '' ) + VZ_TARGET_SIBLINGS[ m.target ];
			}
			if ( m.again ) {
				a[ 'data-vz-self-deactivation' ] = 'true';
			}
		} else {
			a[ 'data-vz-deactivate' ] = m.target;
		}
		return a;
	}

	function vzListEqual( a, b ) {
		var norm = function ( v ) {
			return ( v || '' ).split( ',' ).map( function ( x ) {
				return x.trim();
			} ).filter( Boolean ).sort().join( ',' );
		};
		return norm( a ) === norm( b );
	}

	/** the element's attributes as a simple model, null when they are a custom combination */
	function vzModelOf( el ) {
		var found = null;
		[ 'toggle', 'open', 'close' ].forEach( function ( mode ) {
			Object.keys( VZ_TARGET_SIBLINGS ).forEach( function ( target ) {
				[ false, true ].forEach( function ( alsoSelf ) {
					[ false, true ].forEach( function ( closeOthers ) {
						[ false, true ].forEach( function ( again ) {
							var m = { mode: mode, target: target, alsoSelf: alsoSelf, closeOthers: closeOthers, again: again };
							var attrs = vzModelAttrs( m );
							var same = Object.keys( attrs ).every( function ( k ) {
								return k === 'data-vz-self-deactivation' ? ( !! attrs[ k ] ) === el.hasAttribute( k ) : vzListEqual( attrs[ k ], el.getAttribute( k ) );
							} );
							if ( same && ! found ) {
								found = m;
							}
						} );
					} );
				} );
			} );
		} );
		return found;
	}

	function interactionSection( el ) {
		var hasVarz = el.hasAttribute( 'data-varz' );
		var children = [
			h( 'label', { class: 'vzb-check' }, [
				h( 'input', { type: 'checkbox', checked: hasVarz, onchange: function ( e ) {
					if ( e.target.checked ) {
						el.setAttribute( 'data-varz', '' );
						if ( ! el.hasAttribute( 'data-vz-toggle' ) && ! el.hasAttribute( 'data-vz-activate' ) && ! el.hasAttribute( 'data-vz-deactivate' ) ) {
							el.setAttribute( 'data-vz-toggle', 'parent' );
						}
					} else {
						[ 'data-varz' ].concat( VZ_ATTRS ).forEach( function ( a ) {
							el.removeAttribute( a );
						} );
					}
					commit();
					revealForSelection( el );
					renderElement();
				} } ),
				' ' + __( 'Interactive: a click changes the .vz state', 'varz-builder' ),
			] ),
		];
		if ( ! hasVarz ) {
			return section( __( 'Interaction', 'varz-builder' ), children, false, 'touch-app' );
		}

		var model = vzModelOf( el );
		function apply( next ) {
			var attrs = vzModelAttrs( next );
			Object.keys( attrs ).forEach( function ( k ) {
				if ( attrs[ k ] ) {
					el.setAttribute( k, attrs[ k ] );
				} else {
					el.removeAttribute( k );
				}
			} );
			if ( next.target === 'selector' && ! el.getAttribute( 'data-vz-selector' ) ) {
				el.setAttribute( 'data-vz-selector', '#' );
			}
			if ( next.mode === 'close' ) {
				el.removeAttribute( 'data-vz-deactivate-on' );
			}
			commit();
			revealForSelection( el );
			renderElement();
		}

		if ( model ) {
			var set = function ( key, value ) {
				var next = Object.assign( {}, model );
				next[ key ] = value;
				apply( next );
			};
			var select = function ( id, label, value, options, onchange ) {
				var sel = h( 'select', { id: id, onchange: function () {
					onchange( sel.value );
				} }, Object.keys( options ).map( function ( k ) {
					return h( 'option', { value: k }, options[ k ] );
				} ) );
				sel.value = value;
				return h( 'div', { class: 'vzb-field' }, [ h( 'label', { for: id }, label ), h( 'div', { class: 'vzb-input' }, sel ) ] );
			};
			var check = function ( label, checked, onchange, title ) {
				return h( 'label', { class: 'vzb-check', title: title || null }, [ h( 'input', { type: 'checkbox', checked: checked, onchange: function ( e ) {
					onchange( e.target.checked );
				} } ), ' ' + label ] );
			};

			children.push( select( 'vzb-vz-mode', __( 'on click', 'varz-builder' ), model.mode, { toggle: __( 'Toggle (open / close)', 'varz-builder' ), open: __( 'Open', 'varz-builder' ), close: __( 'Close', 'varz-builder' ) }, function ( v ) {
				set( 'mode', v );
			} ) );
			children.push( select( 'vzb-vz-target', __( 'what', 'varz-builder' ), model.target, { self: __( 'This element', 'varz-builder' ), parent: __( 'Parent element', 'varz-builder' ), next: __( 'Next element', 'varz-builder' ), selector: __( 'Element by id', 'varz-builder' ) }, function ( v ) {
				set( 'target', v );
			} ) );
			if ( model.target === 'selector' ) {
				var ids = Array.prototype.map.call( S.root.querySelectorAll( '[id]' ), function ( x ) {
					return '#' + x.id;
				} );
				children.push( h( 'datalist', { id: 'vzb-dl-ids' }, ids.map( function ( v ) {
					return h( 'option', { value: v } );
				} ) ) );
				children.push( attrField( el, 'data-vz-selector', 'id', { list: 'vzb-dl-ids', placeholder: '#popup-1' } ) );
			}
			if ( model.mode !== 'close' && model.target !== 'self' ) {
				children.push( check( __( 'Mark this element active too (tab buttons)', 'varz-builder' ), model.alsoSelf, function ( v ) {
					set( 'alsoSelf', v );
				} ) );
			}
			if ( model.mode === 'open' ) {
				children.push( check( __( 'Close the others (one open at a time)', 'varz-builder' ), model.closeOthers, function ( v ) {
					set( 'closeOthers', v );
				} ) );
				children.push( check( __( 'A second click closes it', 'varz-builder' ), model.again, function ( v ) {
					set( 'again', v );
				} ) );
			}
			if ( model.mode !== 'close' ) {
				var on = ( el.getAttribute( 'data-vz-deactivate-on' ) || '' ).split( ',' ).filter( Boolean );
				var closesOn = h( 'div', { class: 'vzb-checks' } );
				children.push( h( 'div', { class: 'vzb-field' }, [ fieldLabel( __( 'also closes on', 'varz-builder' ), closesOn ), closesOn ] ) );
				closesOn.append.apply( closesOn, [ [ 'click', __( 'Click outside', 'varz-builder' ) ], [ 'esc', __( 'Esc key', 'varz-builder' ) ], [ 'scroll', __( 'Page scroll', 'varz-builder' ) ], [ 'focusout', __( 'Focus moves out', 'varz-builder' ) ] ].map( function ( o ) {
					return check( o[ 1 ], on.indexOf( o[ 0 ] ) > -1, function ( v ) {
						var next = on.filter( function ( x ) {
							return x !== o[ 0 ];
						} );
						if ( v ) {
							next.push( o[ 0 ] );
						}
						if ( next.length ) {
							el.setAttribute( 'data-vz-deactivate-on', next.join( ',' ) );
						} else {
							el.removeAttribute( 'data-vz-deactivate-on' );
						}
						commit();
						renderElement();
					} );
				} ) );

				// default state of the page: which targets have class="vz" in the saved markup
				var targets = activatorTargets( el );
				if ( targets.length ) {
					children.push( check( __( 'Open when the page loads', 'varz-builder' ), targets.every( savedVz ), function ( v ) {
						var own = targets.concat( model.alsoSelf ? [ el ] : [] );
						// one open at a time: the others are no longer open by default
						if ( v && model.closeOthers ) {
							own.forEach( function ( t ) {
								Array.prototype.forEach.call( t.parentElement.children, function ( sib ) {
									if ( own.indexOf( sib ) < 0 && savedVz( sib ) ) {
										sib.removeAttribute( VZ_ADDED );
										sib.removeAttribute( VZ_REMOVED );
										sib.classList.remove( 'vz' );
										if ( sib.getAttribute( 'class' ) === '' ) {
											sib.removeAttribute( 'class' );
										}
									}
								} );
							} );
						}
						own.forEach( function ( t ) {
							t.removeAttribute( VZ_ADDED );
							t.removeAttribute( VZ_REMOVED );
							t.classList.toggle( 'vz', v );
							if ( t.getAttribute( 'class' ) === '' ) {
								t.removeAttribute( 'class' );
							}
						} );
						commit();
						revealForSelection( el );
						renderElement();
					}, __( 'Adds class="vz" to what this opens', 'varz-builder' ) ) );
				}
			}
		} else {
			children.push( h( 'p', { class: 'vzb-help' }, __( 'Custom combination - edit the attributes under Advanced.', 'varz-builder' ) ) );
		}

		children.push( h( 'details', { class: 'vzb-advanced', open: ! model }, [
			h( 'summary', null, __( 'Advanced (data-vz-* attributes)', 'varz-builder' ) ),
			attrField( el, 'data-vz-toggle', 'toggle', { list: 'vzb-dl-vz-targets', placeholder: 'parent', idSuffix: '-adv' } ),
			attrField( el, 'data-vz-activate', 'activate', { list: 'vzb-dl-vz-targets', placeholder: 'self,selector', idSuffix: '-adv' } ),
			attrField( el, 'data-vz-deactivate', 'deactivate', { list: 'vzb-dl-vz-targets', placeholder: 'siblings', idSuffix: '-adv' } ),
			attrField( el, 'data-vz-deactivate-on', 'deactivate on', { list: 'vzb-dl-vz-on', placeholder: 'click,esc,scroll', idSuffix: '-adv' } ),
			attrField( el, 'data-vz-selector', 'selector', { placeholder: '#popup-1', idSuffix: '-adv' } ),
			attrField( el, 'data-vz-self-deactivation', 'self deactivation', { placeholder: 'true', idSuffix: '-adv' } ),
			h( 'p', { class: 'vzb-help' }, __( 'Targets: self, parent, grandparent, child, children, prev, next, siblings, parentSiblings, selector, selectorSiblings. Style the active result with .vz state props (Style → state).', 'varz-builder' ) ),
		] ) );
		return section( __( 'Interaction', 'varz-builder' ), children, true, 'touch-app' );
	}

	/* Element panel */

	/* Icon element: <span data-vz-icon="name"> with an inline SVG of 1em - size = font size, color = text color */
	var ICON_LOOKS = {
		plain: '',
		circle: '--p:.5em;--br:50%;--bgc:color-mix(in srgb, currentColor 12%, transparent);',
		square: '--p:.5em;--br:.3em;--bgc:color-mix(in srgb, currentColor 12%, transparent);',
		outline: '--p:.45em;--br:50%;--bw:2px;--bs:solid;--bc:currentColor;',
	};

	/** A searchable icon grid: [ search field, grid ] - onPick( name, svg ) */
	function iconPicker( current, onPick ) {
		var icons = cfg.icons || {};
		var grid = h( 'div', { class: 'vzb-icon-grid', role: 'group', 'aria-label': __( 'Icons', 'varz-builder' ) } );
		function fill( query ) {
			query = ( query || '' ).toLowerCase().trim();
			grid.textContent = '';
			Object.keys( icons ).forEach( function ( name ) {
				if ( query && ( name + ' ' + icons[ name ][ 0 ] ).toLowerCase().indexOf( query ) === -1 ) {
					return;
				}
				var b = h( 'button', { type: 'button', class: 'vzb-icon-pick', title: icons[ name ][ 0 ], 'aria-label': icons[ name ][ 0 ], 'aria-pressed': name === current ? 'true' : 'false', onclick: function () {
					onPick( name, icons[ name ][ 1 ] );
				} } );
				b.innerHTML = icons[ name ][ 1 ];
				grid.append( b );
			} );
		}
		fill( '' );
		var search = h( 'input', { type: 'search', placeholder: __( 'Search icons', 'varz-builder' ), 'aria-label': __( 'Search icons', 'varz-builder' ), autocomplete: 'off', oninput: function ( e ) {
			fill( e.target.value );
		} } );
		var out = [ h( 'div', { class: 'vzb-field' }, [ h( 'div', { class: 'vzb-input' }, search ) ] ), grid ];
		// where own icons are added (a new tab - leaving would drop unsaved changes); none in the standalone builder
		if ( cfg.iconsAddUrl ) {
			out.push( h( 'p', { class: 'vzb-help' }, h( 'a', { href: cfg.iconsAddUrl, target: '_blank', rel: 'noopener' }, __( 'Add your own icon', 'varz-builder' ) + ' \u2197' ) ) );
		}
		return out;
	}

	/** The icon picker, the screen reader name and the looks of an Icon element. */
	function iconSection( el ) {
		var picker = iconPicker( el.getAttribute( 'data-vz-icon' ), function ( name, svg ) {
			el.setAttribute( 'data-vz-icon', name );
			Array.prototype.slice.call( el.children ).forEach( function ( c ) {
				if ( c.localName === 'svg' ) {
					c.remove();
				}
			} );
			el.insertAdjacentHTML( 'afterbegin', svg );
			commit();
			renderElement();
		} );

		// decorative (aria-hidden) or meaningful on its own (role=img + a name)
		var name = h( 'input', { type: 'text', id: 'vzb-icon-name', value: el.getAttribute( 'aria-label' ) || '', placeholder: __( 'Empty: decorative', 'varz-builder' ), oninput: function ( e ) {
			var v = e.target.value.trim();
			if ( v ) {
				el.setAttribute( 'role', 'img' );
				el.setAttribute( 'aria-label', v );
				el.removeAttribute( 'aria-hidden' );
			} else {
				el.removeAttribute( 'role' );
				el.removeAttribute( 'aria-label' );
				el.setAttribute( 'aria-hidden', 'true' );
			}
			commitSoon();
		}, onchange: commit } );

		var looks = {
			plain: __( 'Plain', 'varz-builder' ),
			circle: __( 'Circle', 'varz-builder' ),
			square: __( 'Square', 'varz-builder' ),
			outline: __( 'Outline', 'varz-builder' ),
		};
		return section( __( 'Icon', 'varz-builder' ), picker.concat( [
			h( 'div', { class: 'vzb-field' }, [ h( 'label', { for: 'vzb-icon-name' }, __( 'Name for screen readers', 'varz-builder' ) ), h( 'div', { class: 'vzb-input' }, name ) ] ),
			h( 'p', { class: 'vzb-help' }, __( 'Look - then size (font size), color, background and more in the Style tab:', 'varz-builder' ) ),
			h( 'div', { class: 'vzb-btns' }, Object.keys( looks ).map( function ( k ) {
				return h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
					[ '--p', '--br', '--bgc', '--bw', '--bs', '--bc' ].forEach( function ( prop ) {
						setDeclaration( el, prop, '' );
					} );
					ICON_LOOKS[ k ].split( ';' ).filter( Boolean ).forEach( function ( dcl ) {
						var i = dcl.indexOf( ':' );
						setDeclaration( el, dcl.slice( 0, i ), dcl.slice( i + 1 ) );
					} );
					commit();
					renderPanels();
				} }, looks[ k ] );
			} ) ),
		] ), true, 'auto-awesome' );
	}

	/** Link / button: one icon before or after the text, or the icon only (the text becomes aria-label) - VZB.buttonIcon */
	function buttonIconSection( el ) {
		var BI = VZB.buttonIcon;
		var now = BI.read( el );
		var icons = cfg.icons || {};
		function update( changes ) {
			var next = Object.assign( {}, now, changes );
			if ( next.pos && ! next.name ) {
				next.name = icons[ 'arrow-right' ] ? 'arrow-right' : Object.keys( icons )[ 0 ];
			}
			BI.apply( el, { name: next.name, svg: icons[ next.name ] ? icons[ next.name ][ 1 ] : '', pos: next.pos, nudge: next.nudge } );
			commit();
			renderElement();
		}
		var positions = {
			'': __( 'None', 'varz-builder' ),
			before: __( 'Before text', 'varz-builder' ),
			after: __( 'After text', 'varz-builder' ),
			only: __( 'Icon only', 'varz-builder' ),
		};
		var children = [ h( 'div', { class: 'vzb-btns' }, Object.keys( positions ).map( function ( k ) {
			return h( 'button', { type: 'button', class: 'vzb-btn', 'aria-pressed': now.pos === k ? 'true' : 'false', onclick: function () {
				update( { pos: k } );
			} }, positions[ k ] );
		} ) ) ];
		if ( now.pos ) {
			children = children.concat( iconPicker( now.name, function ( name ) {
				update( { name: name } );
			} ) );
		}
		if ( now.pos === 'after' ) {
			children.push( h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: now.nudge, onchange: function ( e ) {
				update( { nudge: e.target.checked } );
			} } ), ' ' + __( 'Nudge on hover', 'varz-builder' ) ] ) );
		}
		if ( now.pos === 'only' ) {
			children.push( h( 'p', { class: 'vzb-help' }, __( 'The text is kept as the name for screen readers (aria-label) - edit it under Attributes.', 'varz-builder' ) ) );
		} else if ( now.pos ) {
			children.push( h( 'p', { class: 'vzb-help' }, __( 'Click the icon on the page to style it: size (font size), color, spacing.', 'varz-builder' ) ) );
		}
		return section( __( 'Icon', 'varz-builder' ), children, !! now.pos, 'auto-awesome' );
	}

	function attrField( el, attr, title, opts ) {
		opts = opts || {};
		var id = 'vzb-a-' + attr + ( opts.idSuffix || '' );
		var input = h( 'input', {
			type: 'text',
			id: id,
			value: attr === 'class' ? savedClass( el ) : ( el.getAttribute( attr ) || '' ),
			list: opts.list || null,
			placeholder: opts.placeholder || '',
			autocomplete: 'off',
			spellcheck: 'false',
		} );
		input.addEventListener( 'input', function () {
			if ( attr === 'class' ) {
				// typed classes are the saved state - editing-only .vz markers no longer apply
				el.removeAttribute( VZ_ADDED );
				el.removeAttribute( VZ_REMOVED );
			}
			if ( input.value === '' && ! opts.keepEmpty ) {
				el.removeAttribute( attr );
			} else {
				el.setAttribute( attr, input.value );
			}
			if ( attr === 'id' || attr === 'class' ) {
				S.ui.querySelector( '.vzb-ui-name' ).textContent = label( el );
			}
			commitSoon();
		} );
		input.addEventListener( 'change', commit );
		return h( 'div', { class: 'vzb-field' }, [
			h( 'label', { for: id }, title ),
			h( 'div', { class: 'vzb-input' }, [ input, opts.extra || null ] ),
		] );
	}

	// attributes that take one of a few known values: a dropdown (an unknown value set in HTML stays as an option)
	var ATTR_CHOICES = {
		target: [ '_self', '_blank', '_parent', '_top' ],
		loading: [ 'lazy', 'eager' ],
		decoding: [ 'async', 'sync', 'auto' ],
		fetchpriority: [ 'high', 'low', 'auto' ],
	};

	function choiceField( el, attr, title, opts ) {
		opts = opts || {};
		var id = 'vzb-a-' + attr + ( opts.idSuffix || '' );
		var now = el.getAttribute( attr );
		var values = ATTR_CHOICES[ attr ];
		if ( now && values.indexOf( now ) < 0 ) {
			values = [ now ].concat( values );
		}
		var input = h( 'select', { id: id }, [ h( 'option', { value: '' }, opts.empty || '-' ) ].concat( values.map( function ( v ) {
			return h( 'option', { value: v }, v );
		} ) ) );
		input.value = now || '';
		input.addEventListener( 'change', function () {
			if ( input.value === '' && ! opts.keepEmpty ) {
				el.removeAttribute( attr );
			} else {
				el.setAttribute( attr, input.value );
			}
			commit();
		} );
		return h( 'div', { class: 'vzb-field' }, [
			h( 'label', { for: id }, title ),
			h( 'div', { class: 'vzb-input' }, [ input, opts.extra || null ] ),
		] );
	}

	// an element holding only text (an icon of a link / button aside): its text, editable in the panel too
	function isTextOnly( el ) {
		if ( isVoid( el ) || [ 'svg', 'iframe', 'video', 'audio', 'select', 'textarea', 'script', 'style' ].indexOf( el.localName ) > -1 ) {
			return false;
		}
		// icon only: its text is the screen reader name (Icon section)
		if ( el.querySelector( ':scope > [data-vz-icon]' ) && 'only' === VZB.buttonIcon.read( el ).pos ) {
			return false;
		}
		return Array.prototype.every.call( el.childNodes, function ( n ) {
			// an icon: a VARZ one, or a decorative one without text (the patterns' arrows)
			return n.nodeType === 3 || n.nodeType === 8 || ( n.nodeType === 1 && ( n.hasAttribute( 'data-vz-icon' ) || ( 'true' === n.getAttribute( 'aria-hidden' ) && ! n.textContent.trim() ) ) );
		} );
	}

	function contentField( el ) {
		var texts = function () {
			return Array.prototype.filter.call( el.childNodes, function ( n ) {
				return n.nodeType === 3 && n.data.trim() !== '';
			} );
		};
		var input = h( 'textarea', { id: 'vzb-content', rows: 2, spellcheck: 'true' } );
		input.value = texts().map( function ( n ) {
			return n.data.trim();
		} ).join( ' ' );
		input.addEventListener( 'input', function () {
			var nodes = texts();
			if ( nodes.length ) {
				// the first text keeps its place next to the icon, the rest is merged into it
				// (its spacing before / after stays: the gap to the icon)
				var space = nodes[ 0 ].data.match( /^(\s*)[\s\S]*?(\s*)$/ );
				nodes[ 0 ].data = space[ 1 ] + input.value + space[ 2 ];
				nodes.slice( 1 ).forEach( function ( n ) {
					n.remove();
				} );
			} else {
				// no text yet: after an icon placed before it, otherwise first
				var icon = el.firstElementChild;
				var text = S.doc.createTextNode( input.value );
				if ( icon && icon === el.firstChild ) {
					el.append( text );
				} else {
					el.prepend( text );
				}
			}
			commitSoon();
		} );
		input.addEventListener( 'change', commit );
		return h( 'div', { class: 'vzb-field' }, [
			h( 'label', { for: 'vzb-content' }, __( 'content', 'varz-builder' ) ),
			h( 'div', { class: 'vzb-input' }, input ),
		] );
	}

	function section( title, children, open, icon ) {
		return h( 'details', { class: 'vzb-group', open: open !== false }, [ h( 'summary', null, [ icon ? VZB.icon( icon ) : null, h( 'span', { class: 'vzb-summary-title' }, title ) ] ), h( 'div', { class: 'vzb-fields' }, children ) ] );
	}

	/* TOC, breadcrumbs, share, follow: settings in data-varz-{type} (only what differs from the defaults -
	   the same defaults as varz_builder_dynamic_defaults() in includes/dynamic-elements.php) */

	function dynamicSection( el ) {
		var type = dynamicType( el );
		var defaults = {
			toc: { label: __( 'Contents', 'varz-builder' ), levels: 'h2-h3', numbered: false, spy: true },
			breadcrumbs: { home: __( 'Home', 'varz-builder' ), separator: '/', current: true },
			share: { label: __( 'Share', 'varz-builder' ), networks: [ 'x', 'facebook', 'linkedin', 'whatsapp', 'telegram', 'email', 'copy' ], text: false },
			follow: { links: 'https://x.com/\nhttps://www.facebook.com/\nhttps://www.instagram.com/\nhttps://www.youtube.com/', shape: 'round', brand: false },
		}[ type ];
		var now = Object.assign( {}, defaults, jsonAttr( el, 'data-varz-' + type ) );
		var save = function ( key, value ) {
			now[ key ] = value;
			var out = {};
			Object.keys( defaults ).forEach( function ( k ) {
				if ( JSON.stringify( now[ k ] ) !== JSON.stringify( defaults[ k ] ) ) {
					out[ k ] = now[ k ];
				}
			} );
			el.setAttribute( 'data-varz-' + type, JSON.stringify( out ) );
			commit();
		};
		var field = function ( label, control, help ) {
			return h( 'div', { class: 'vzb-field' }, [ fieldLabel( label, control ), h( 'div', { class: 'vzb-input' }, control ), help ? h( 'p', { class: 'vzb-help' }, help ) : null ] );
		};
		var txt = function ( key, label, help ) {
			return field( label, h( 'input', { type: 'text', value: now[ key ], onchange: function ( e ) {
				save( key, e.target.value );
			} } ), help );
		};
		var sel = function ( key, label, options ) {
			var s = h( 'select', { onchange: function ( e ) {
				save( key, e.target.value );
			} }, options.map( function ( o ) {
				return h( 'option', { value: o[ 0 ] }, o[ 1 ] );
			} ) );
			s.value = now[ key ];
			return field( label, s );
		};
		var chk = function ( key, label ) {
			return h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: !! now[ key ], onchange: function ( e ) {
				save( key, e.target.checked );
			} } ), ' ' + label ] );
		};
		var fields = [];
		var title = '';
		if ( 'toc' === type ) {
			title = __( 'Table of contents', 'varz-builder' );
			fields = [
				txt( 'label', __( 'Label', 'varz-builder' ), __( 'Shown above the list and read out as the navigation name.', 'varz-builder' ) ),
				sel( 'levels', __( 'Headings', 'varz-builder' ), [ [ 'h2', 'H2' ], [ 'h2-h3', 'H2 - H3' ], [ 'h2-h4', 'H2 - H4' ] ] ),
				chk( 'numbered', __( 'Numbered list', 'varz-builder' ) ),
				chk( 'spy', __( 'Highlight the section in view', 'varz-builder' ) ),
				h( 'p', { class: 'vzb-help' }, __( 'Built from the headings of the page on every view; headings without an ID get one.', 'varz-builder' ) ),
			];
		} else if ( 'breadcrumbs' === type ) {
			title = __( 'Breadcrumbs', 'varz-builder' );
			fields = [
				txt( 'home', __( 'Home label', 'varz-builder' ) ),
				sel( 'separator', __( 'Separator', 'varz-builder' ), [ '/', '›', '»', '→', '·', '|' ].map( function ( x ) {
					return [ x, x ];
				} ) ),
				chk( 'current', __( 'Show the current page', 'varz-builder' ) ),
				h( 'p', { class: 'vzb-help' }, __( 'The trail to the page being viewed (pages, posts, archives), with schema.org markup for search engines.', 'varz-builder' ) ),
			];
		} else if ( 'share' === type ) {
			title = __( 'Share links', 'varz-builder' );
			var networks = [ [ 'x', 'X' ], [ 'facebook', 'Facebook' ], [ 'linkedin', 'LinkedIn' ], [ 'whatsapp', 'WhatsApp' ], [ 'telegram', 'Telegram' ], [ 'reddit', 'Reddit' ], [ 'email', __( 'Email', 'varz-builder' ) ], [ 'copy', __( 'Copy link', 'varz-builder' ) ] ];
			fields = [ txt( 'label', __( 'Label', 'varz-builder' ) ) ].concat( networks.map( function ( n ) {
				return h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: now.networks.indexOf( n[ 0 ] ) > -1, onchange: function ( e ) {
					var list = now.networks.filter( function ( x ) {
						return x !== n[ 0 ];
					} );
					// in the order of the list above
					save( 'networks', networks.map( function ( x ) {
						return x[ 0 ];
					} ).filter( function ( x ) {
						return x === n[ 0 ] ? e.target.checked : list.indexOf( x ) > -1;
					} ) );
				} } ), ' ' + n[ 1 ] ] );
			} ), [
				chk( 'text', __( 'Show the names', 'varz-builder' ) ),
				h( 'p', { class: 'vzb-help' }, __( 'Plain links with the address of the page being viewed - no scripts from other sites.', 'varz-builder' ) ),
			] );
		} else {
			title = __( 'Follow', 'varz-builder' );
			var links = h( 'textarea', { rows: '6', spellcheck: 'false', onchange: function ( e ) {
				save( 'links', e.target.value.trim() );
			} } );
			links.value = now.links;
			fields = [
				field( __( 'Profile links', 'varz-builder' ), links, __( 'One address per line - the icon comes from the address (mailto: and tel: too).', 'varz-builder' ) ),
				sel( 'shape', __( 'Shape', 'varz-builder' ), [ [ 'round', __( 'Round', 'varz-builder' ) ], [ 'square', __( 'Square', 'varz-builder' ) ], [ 'plain', __( 'Icons only', 'varz-builder' ) ] ] ),
				chk( 'brand', __( 'Brand colors', 'varz-builder' ) ),
			];
		}
		return section( title, fields, true, 'auto-awesome' );
	}

	/* Posts element: settings in data-varz-posts (only what differs from the defaults) */

	function postsSection( el ) {
		var PD = window.varzBuilderPosts || { types: [], defaults: {} };
		var now = Object.assign( {}, PD.defaults, jsonAttr( el, 'data-varz-posts' ) );
		var save = function ( patch, rerender ) {
			Object.assign( now, patch );
			var out = {};
			Object.keys( now ).forEach( function ( k ) {
				if ( JSON.stringify( now[ k ] ) !== JSON.stringify( PD.defaults[ k ] ) ) {
					out[ k ] = now[ k ];
				}
			} );
			el.setAttribute( 'data-varz-posts', JSON.stringify( out ) );
			commit();
			if ( rerender ) {
				renderElement();
			}
		};
		var field = function ( label, control, help ) {
			return h( 'div', { class: 'vzb-field' }, [ fieldLabel( label, control ), h( 'div', { class: 'vzb-input' }, control ), help ? h( 'p', { class: 'vzb-help' }, help ) : null ] );
		};
		var sel = function ( key, label, options, rerender ) {
			var s = h( 'select', { onchange: function ( e ) {
				var v = e.target.value;
				var patch = {};
				patch[ key ] = 'number' === typeof PD.defaults[ key ] ? Number( v ) : v;
				if ( 'postType' === key ) {
					patch.taxonomy = '';
					patch.terms = [];
				}
				if ( 'taxonomy' === key ) {
					patch.terms = [];
				}
				save( patch, rerender );
			} }, options.map( function ( o ) {
				return h( 'option', { value: o[ 0 ] }, o[ 1 ] );
			} ) );
			s.value = String( now[ key ] );
			return field( label, s );
		};
		var num = function ( key, label, min, max ) {
			return field( label, h( 'input', { type: 'number', min: String( min ), max: String( max ), value: String( now[ key ] ), onchange: function ( e ) {
				var patch = {};
				patch[ key ] = Math.max( min, Math.min( max, parseInt( e.target.value, 10 ) || min ) );
				save( patch );
			} } ) );
		};
		var txt = function ( key, label, help ) {
			return field( label, h( 'input', { type: 'text', value: now[ key ] || '', onchange: function ( e ) {
				var patch = {};
				patch[ key ] = e.target.value;
				save( patch );
			} } ), help );
		};
		var chk = function ( key, label, rerender ) {
			return h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: !! now[ key ], onchange: function ( e ) {
				var patch = {};
				patch[ key ] = e.target.checked;
				save( patch, rerender );
			} } ), ' ' + label ] );
		};
		var type = PD.types.filter( function ( t ) {
			return t.slug === now.postType;
		} )[ 0 ] || PD.types[ 0 ] || { taxonomies: [] };
		var tax = type.taxonomies.filter( function ( t ) {
			return t.slug === now.taxonomy;
		} )[ 0 ];
		var carousel = 'carousel' === now.layout;
		var terms = h( 'div', { class: 'vzb-fields' } );
		if ( tax && tax.restOk ) {
			fetch( cfg.restRoot + 'wp/v2/' + tax.rest + '?per_page=100&_fields=id,name', { credentials: 'same-origin', headers: { 'X-WP-Nonce': cfg.nonce } } ).then( function ( r ) {
				return r.json();
			} ).then( function ( list ) {
				( Array.isArray( list ) ? list : [] ).forEach( function ( term ) {
					terms.append( h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: ( now.terms || [] ).indexOf( term.id ) > -1, onchange: function ( e ) {
						var ids = ( now.terms || [] ).filter( function ( id ) {
							return id !== term.id;
						} );
						save( { terms: e.target.checked ? ids.concat( [ term.id ] ) : ids } );
					} } ), ' ' + term.name ] ) );
				} );
			} );
		}
		return section( __( 'Posts', 'varz-builder' ), [
			h( 'p', { class: 'vzb-help' }, __( 'Filled on the server on every page view - this is a preview. Wrapper styles: the Style panel.', 'varz-builder' ) ),
			sel( 'postType', __( 'Content type', 'varz-builder' ), PD.types.map( function ( t ) {
				return [ t.slug, t.label ];
			} ), true ),
			num( 'number', __( 'Number of items', 'varz-builder' ), 1, 24 ),
			sel( 'orderBy', __( 'Order by', 'varz-builder' ), [ [ 'date', __( 'Date', 'varz-builder' ) ], [ 'modified', __( 'Last modified', 'varz-builder' ) ], [ 'title', __( 'Title', 'varz-builder' ) ], [ 'menu_order', __( 'Page order', 'varz-builder' ) ], [ 'comment_count', __( 'Comments', 'varz-builder' ) ], [ 'rand', __( 'Random', 'varz-builder' ) ] ] ),
			sel( 'order', __( 'Order', 'varz-builder' ), [ [ 'desc', __( 'Newest / Z-A first', 'varz-builder' ) ], [ 'asc', __( 'Oldest / A-Z first', 'varz-builder' ) ] ] ),
			num( 'offset', __( 'Skip the first', 'varz-builder' ), 0, 20 ),
			chk( 'excludeCurrent', __( 'Leave out the page being viewed', 'varz-builder' ) ),
			type.taxonomies.length ? sel( 'taxonomy', __( 'Only from', 'varz-builder' ), [ [ '', __( 'All items', 'varz-builder' ) ] ].concat( type.taxonomies.map( function ( t ) {
				return [ t.slug, t.label ];
			} ) ), true ) : null,
			tax ? terms : null,
			sel( 'layout', __( 'Layout', 'varz-builder' ), [ [ 'grid', __( 'Grid of cards', 'varz-builder' ) ], [ 'list', __( 'List - image on the side', 'varz-builder' ) ], [ 'carousel', __( 'Carousel', 'varz-builder' ) ] ], true ),
			'list' === now.layout ? null : num( 'columns', carousel ? __( 'Cards in view - desktop', 'varz-builder' ) : __( 'Columns - desktop', 'varz-builder' ), 1, 6 ),
			'list' === now.layout ? null : num( 'columnsTablet', __( 'Tablet', 'varz-builder' ), 1, 4 ),
			'list' === now.layout ? null : num( 'columnsPhone', __( 'Phone', 'varz-builder' ), 1, 2 ),
			txt( 'gap', __( 'Space between cards', 'varz-builder' ) ),
			carousel ? chk( 'arrows', __( 'Arrows', 'varz-builder' ) ) : null,
			carousel ? chk( 'dots', __( 'Dots', 'varz-builder' ) ) : null,
			carousel ? num( 'autoplay', __( 'Autoplay (seconds, 0: off)', 'varz-builder' ), 0, 15 ) : null,
			carousel ? chk( 'loop', __( 'Loop', 'varz-builder' ) ) : null,
			chk( 'showImage', __( 'Featured image', 'varz-builder' ), true ),
			now.showImage ? sel( 'imageRatio', __( 'Image shape', 'varz-builder' ), [ [ '3/2', '3:2' ], [ '4/3', '4:3' ], [ '16/9', '16:9' ], [ '1', '1:1' ], [ '3/4', '3:4' ], [ 'auto', __( 'As uploaded', 'varz-builder' ) ] ] ) : null,
			chk( 'showTerm', __( 'Category', 'varz-builder' ) ),
			chk( 'showTitle', __( 'Title', 'varz-builder' ), true ),
			now.showTitle ? sel( 'titleTag', __( 'Title tag', 'varz-builder' ), [ [ 'h2', 'H2' ], [ 'h3', 'H3' ], [ 'h4', 'H4' ], [ 'p', __( 'Paragraph', 'varz-builder' ) ] ] ) : null,
			chk( 'showExcerpt', __( 'Excerpt', 'varz-builder' ), true ),
			now.showExcerpt ? num( 'excerptWords', __( 'Excerpt words', 'varz-builder' ), 5, 60 ) : null,
			chk( 'showDate', __( 'Date', 'varz-builder' ) ),
			chk( 'showAuthor', __( 'Author', 'varz-builder' ) ),
			chk( 'showReading', __( 'Reading time', 'varz-builder' ) ),
			txt( 'readMore', __( '"Read more" link', 'varz-builder' ), __( 'Empty: no link.', 'varz-builder' ) ),
			txt( 'emptyText', __( 'Text when there are no items', 'varz-builder' ) ),
			txt( 'cardStyle', __( 'Card styles', 'varz-builder' ), __( 'VARZ variables, e.g. --bgc:var(--vz-c-bg);--br:8px', 'varz-builder' ) ),
			txt( 'titleStyle', __( 'Title styles', 'varz-builder' ), __( 'E.g. --fs:24px;--fs-m:20px', 'varz-builder' ) ),
		], true, 'grid-view' );
	}

	/* Form: data-varz-form-to (a recipient's key), data-varz-form-success / -error */

	function formSection( el ) {
		var setAttr = function ( name, value ) {
			if ( value ) {
				el.setAttribute( name, value );
			} else {
				el.removeAttribute( name );
			}
			commit();
		};
		var to = h( 'select', { onchange: function ( e ) {
			setAttr( 'data-varz-form-to', e.target.value );
		} }, [ h( 'option', { value: '' }, __( 'Default recipient', 'varz-builder' ) ) ].concat( ( cfg.formRecipients || [] ).map( function ( r ) {
			return h( 'option', { value: r.key }, r.label );
		} ) ) );
		to.value = el.getAttribute( 'data-varz-form-to' ) || '';
		var text = function ( attr, label, placeholder ) {
			var input = h( 'input', { type: 'text', value: el.getAttribute( attr ) || '', placeholder: placeholder, onchange: function ( e ) {
				setAttr( attr, e.target.value.trim() );
			} } );
			return h( 'div', { class: 'vzb-field' }, [ fieldLabel( label, input ), h( 'div', { class: 'vzb-input' }, input ) ] );
		};
		return section( __( 'Form', 'varz-builder' ), [
			h( 'div', { class: 'vzb-field' }, [ fieldLabel( __( 'Send to', 'varz-builder' ), to ), h( 'div', { class: 'vzb-input' }, to ) ] ),
			h( 'p', { class: 'vzb-help' }, [ __( 'Recipients, subject, default messages and demo mode:', 'varz-builder' ) + ' ', h( 'a', { href: cfg.formsUrl, target: '_blank', rel: 'noopener' }, __( 'VARZ > Settings > Forms', 'varz-builder' ) ) ] ),
			text( 'data-varz-form-success', __( 'Message after sending', 'varz-builder' ), __( 'Empty: the default', 'varz-builder' ) ),
			text( 'data-varz-form-error', __( 'Message when sending fails', 'varz-builder' ), __( 'Empty: the default', 'varz-builder' ) ),
		], true, 'publish' );
	}

	/* Videos: "Video embed" (an iframe, usually in a 16/9 box) and "Video (click to play)" (a[data-varz-video]) */

	/** A YouTube / Vimeo / video file address in any form -> its parts (the same rules as varz.media.parse) */
	function videoInfo( raw ) {
		var u;
		try {
			u = new URL( String( raw || '' ).trim(), document.baseURI );
		} catch ( e ) {
			return null;
		}
		if ( ! /^https?:$/.test( u.protocol ) ) {
			return null;
		}
		var host = u.hostname.replace( /^(www|m)\./, '' );
		var id = '';
		if ( host === 'youtu.be' ) {
			id = u.pathname.slice( 1 ).split( '/' )[ 0 ];
		} else if ( /^(youtube\.com|youtube-nocookie\.com)$/.test( host ) ) {
			id = u.searchParams.get( 'v' ) || ( u.pathname.match( /^\/(?:embed|shorts|live)\/([^/?#]+)/ ) || [] )[ 1 ] || '';
		}
		if ( id && /^[\w-]{6,}$/.test( id ) ) {
			var t = ( u.searchParams.get( 't' ) || u.searchParams.get( 'start' ) || '' ).match( /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/ );
			return { type: 'youtube', id: id, start: t ? ( +( t[ 1 ] || 0 ) * 3600 ) + ( +( t[ 2 ] || 0 ) * 60 ) + +( t[ 3 ] || 0 ) : 0, tall: /^\/shorts\//.test( u.pathname ) };
		}
		if ( /^(player\.)?vimeo\.com$/.test( host ) ) {
			var v = u.pathname.match( /^\/(?:video\/)?(\d+)(?:\/([\da-f]+))?/ );
			if ( v ) {
				return { type: 'vimeo', id: v[ 1 ], hash: v[ 2 ] || u.searchParams.get( 'h' ) || '' };
			}
		}
		if ( /\.(mp4|webm|ogv|mov)$/i.test( u.pathname ) ) {
			return { type: 'file', url: u.href };
		}
		return null;
	}

	/** the address people copy (shown in the field, used by click to play) */
	function videoPageUrl( v ) {
		if ( v.type === 'youtube' ) {
			return 'https://www.youtube.com/watch?v=' + v.id + ( v.start ? '&t=' + v.start + 's' : '' );
		}
		return v.type === 'vimeo' ? 'https://vimeo.com/' + v.id + ( v.hash ? '/' + v.hash : '' ) : v.url;
	}

	/** the player address for an iframe (privacy-enhanced YouTube) */
	function videoEmbedUrl( v ) {
		if ( v.type === 'youtube' ) {
			return 'https://www.youtube-nocookie.com/embed/' + v.id + '?enablejsapi=1' + ( v.start ? '&start=' + v.start : '' );
		}
		return v.type === 'vimeo' ? 'https://player.vimeo.com/video/' + v.id + ( v.hash ? '?h=' + v.hash : '' ) : '';
	}

	/** the video the selected element belongs to: { kind: 'click', link } | { kind: 'embed', frame, box } | null */
	function videoOf( el ) {
		var link = el.closest && el.closest( 'a[data-varz-video]' );
		if ( link && inRoot( link ) ) {
			return { kind: 'click', link: link, box: link };
		}
		var isPlayer = function ( n ) {
			return n && n.localName === 'iframe' && !! videoInfo( n.getAttribute( 'src' ) );
		};
		if ( isPlayer( el ) ) {
			var parent = el.parentElement;
			return { kind: 'embed', frame: el, box: parent && parent !== S.root && parent.children.length === 1 ? parent : el };
		}
		if ( el.children && el.children.length === 1 && isPlayer( el.firstElementChild ) ) {
			return { kind: 'embed', frame: el.firstElementChild, box: el };
		}
		return null;
	}

	function videoSection( el ) {
		var vid = videoOf( el );
		if ( ! vid ) {
			return null;
		}
		var click = vid.kind === 'click';
		var img = click ? vid.link.querySelector( 'img' ) : null;
		var now = videoInfo( click ? vid.link.getAttribute( 'href' ) : vid.frame.getAttribute( 'src' ) );
		var hint = h( 'p', { class: 'vzb-help' } );
		var say = function ( text, bad ) {
			hint.textContent = text;
			hint.style.color = bad ? '#e5484d' : '';
		};
		var field = function ( label, control, extra ) {
			return h( 'div', { class: 'vzb-field' }, [ fieldLabel( label, control ), h( 'div', { class: 'vzb-input' }, [ control, extra || null ] ) ] );
		};

		// the address: any form people copy; the embed gets the player address
		var url = h( 'input', { type: 'url', value: now ? videoPageUrl( now ) : ( click ? vid.link.getAttribute( 'href' ) : vid.frame.getAttribute( 'src' ) ) || '', placeholder: 'https://www.youtube.com/watch?v=…', autocomplete: 'off', spellcheck: 'false' } );
		url.addEventListener( 'change', function () {
			var v = videoInfo( url.value );
			if ( ! v ) {
				say( __( 'Paste a YouTube or Vimeo link (or a video file address).', 'varz-builder' ), true );
				return;
			}
			if ( ! click && v.type === 'file' ) {
				say( __( 'A video file plays on click only - untick "Load at once" below.', 'varz-builder' ), true );
				return;
			}
			if ( click ) {
				vid.link.setAttribute( 'href', v.type === 'file' ? v.url : videoPageUrl( v ) );
			} else {
				vid.frame.setAttribute( 'src', videoEmbedUrl( v ) );
			}
			if ( v.tall ) {
				setDeclaration( vid.box, '--ar', '9/16' );
			}
			commit();
			renderElement();
		} );
		url.addEventListener( 'focus', function () {
			url.select();
		} );

		// the title: the player's accessible name (embed) / the cover's alt text (click to play)
		var titled = click ? img : vid.frame;
		var title = h( 'input', { type: 'text', value: titled ? titled.getAttribute( click ? 'alt' : 'title' ) || '' : '' } );
		title.addEventListener( 'change', function () {
			if ( titled ) {
				titled.setAttribute( click ? 'alt' : 'title', title.value.trim() );
				commit();
			}
		} );

		var rows = [ field( __( 'Video link', 'varz-builder' ), url ), hint, field( __( 'Title', 'varz-builder' ), title ) ];
		say( click ? __( 'YouTube (also youtu.be, Shorts, a start time), Vimeo, or a video file.', 'varz-builder' ) : __( 'YouTube (also youtu.be, Shorts, a start time) or Vimeo.', 'varz-builder' ), false );

		// click to play: the cover image
		if ( click && img ) {
			var poster = h( 'input', { type: 'text', value: img.getAttribute( 'src' ) || '', spellcheck: 'false' } );
			var setPoster = function ( src ) {
				img.setAttribute( 'src', src );
				img.removeAttribute( 'srcset' );
				img.removeAttribute( 'sizes' );
				commit();
				renderElement();
			};
			poster.addEventListener( 'change', function () {
				setPoster( poster.value.trim() );
			} );
			var buttons = [];
			if ( now && now.type === 'youtube' ) {
				buttons.push( h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
					setPoster( 'https://i.ytimg.com/vi/' + now.id + '/hqdefault.jpg' );
				} }, __( 'Use the YouTube thumbnail', 'varz-builder' ) ) );
			}
			if ( window.wp && wp.media ) {
				buttons.push( h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
					pickMedia( function ( src ) {
						setPoster( src );
					} );
				} }, __( 'Choose image', 'varz-builder' ) ) );
			}
			rows.push( field( __( 'Cover image', 'varz-builder' ), poster ), h( 'div', { class: 'vzb-btns' }, buttons ) );
		}

		// the shape
		var ratio = h( 'select', null, [ [ '', __( 'As set in Style', 'varz-builder' ) ], [ '16/9', '16:9' ], [ '4/3', '4:3' ], [ '1/1', '1:1' ], [ '9/16', __( '9:16 (Shorts, Reels)', 'varz-builder' ) ] ].map( function ( o ) {
			return h( 'option', { value: o[ 0 ] }, o[ 1 ] );
		} ) );
		var arNow = ( SA.toMap( SA.parse( vid.box.getAttribute( 'style' ) ) )[ '--ar' ] || '' ).replace( /\s/g, '' );
		ratio.value = [ '16/9', '4/3', '1/1', '9/16' ].indexOf( arNow ) > -1 ? arNow : '';
		ratio.addEventListener( 'change', function () {
			if ( ratio.value ) {
				setDeclaration( vid.box, '--ar', ratio.value );
				commit();
			}
		} );
		rows.push( field( __( 'Shape', 'varz-builder' ), ratio ) );

		// load at once (Video embed) <-> click to play: the link, title and shape go along
		rows.push( h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: ! click, onchange: function ( e ) {
			var v = videoInfo( click ? vid.link.getAttribute( 'href' ) : vid.frame.getAttribute( 'src' ) );
			if ( ! v || ( click && v.type === 'file' ) ) {
				say( click && v ? __( 'A video file plays on click only.', 'varz-builder' ) : __( 'Set a YouTube or Vimeo link first.', 'varz-builder' ), true );
				e.target.checked = ! click;
				return;
			}
			var name = title.value.trim() || __( 'Video', 'varz-builder' );
			var html = click
				? '<div style="--pos:relative;--ar:16/9;"><iframe src="' + videoEmbedUrl( v ) + '" title="" style="--pos:absolute;--t:0;--l:0;--w:100%;--h:100%;--bw:0;" allowfullscreen loading="lazy"></iframe></div>'
				: VZB.components.video.html( { url: videoPageUrl( v ), poster: v.type === 'youtube' ? 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg' : String( cfg.varzJs || '' ).replace( /vendor\/varz\.js.*$/, 'img/placeholder.svg' ), title: '' } );
			var next = parseNodes( html )[ 0 ];
			var inner = click ? next.querySelector( 'iframe' ) : next.querySelector( 'img' );
			inner.setAttribute( click ? 'title' : 'alt', name );
			var ar = SA.toMap( SA.parse( vid.box.getAttribute( 'style' ) ) )[ '--ar' ];
			if ( ar ) {
				setDeclaration( next, '--ar', ar );
			}
			vid.box.replaceWith( next );
			select( next );
			commit();
		} } ), __( 'Load at once (no click to play)', 'varz-builder' ) ] ) );
		rows.push( h( 'p', { class: 'vzb-help' }, click
			? __( 'Nothing loads from the video site until the visitor clicks play.', 'varz-builder' )
			: __( 'The player loads with the page (its scripts and cookies too) - when it comes into view.', 'varz-builder' ) ) );

		return section( click ? __( 'Video (click to play)', 'varz-builder' ) : __( 'Video embed', 'varz-builder' ), rows, true, 'smart-display' );
	}

	/* Map (click to load): a [data-vz-map] box - the settings are its attributes (VZB.components.map) */

	function mapSection( el ) {
		var M = VZB.components.map;
		var box = el.closest && el.closest( '[data-vz-map]' );
		if ( ! box || ! inRoot( box ) ) {
			return null;
		}
		var o = M.read( box );
		var eager = ! box.querySelector( 'button[data-varz-map]' ) && !! box.querySelector( 'iframe' );
		var texts = function ( provider ) {
			return { show: __( 'Show map', 'varz-builder' ), open: provider === 'google' ? __( 'Open in Google Maps', 'varz-builder' ) : __( 'Open in OpenStreetMap', 'varz-builder' ) };
		};
		var frameTitle = function () {
			/* translators: %s: address */
			return o.address ? sprintf( __( 'Map: %s', 'varz-builder' ), o.address ) : __( 'Map', 'varz-builder' );
		};
		var hint = h( 'p', { class: 'vzb-help' } );
		var say = function () {
			var missing = o.provider === 'google' ? ! o.address && ( o.lat === '' || o.lon === '' ) : o.lat === '' || o.lon === '';
			hint.textContent = missing
				? ( o.provider === 'google' ? __( 'Enter an address (or the latitude and longitude).', 'varz-builder' ) : __( 'OpenStreetMap needs the latitude and longitude - "Find" looks them up from the address.', 'varz-builder' ) )
				: ( o.provider === 'google' ? __( 'Google Maps shows the address (the coordinates when it is empty).', 'varz-builder' ) : __( 'OpenStreetMap shows a marker at the latitude and longitude; the address is the text on the cover.', 'varz-builder' ) );
			hint.style.color = missing ? '#e5484d' : '';
		};
		var field = function ( label, control, extra ) {
			return h( 'div', { class: 'vzb-field' }, [ fieldLabel( label, control ), h( 'div', { class: 'vzb-input' }, [ control, extra || null ] ) ] );
		};

		// the settings -> the box: its attributes, then the iframe or the button, link and address text
		var apply = function () {
			[ [ 'data-vz-map', o.provider ], [ 'data-vz-lat', o.lat ], [ 'data-vz-lon', o.lon ], [ 'data-vz-zoom', Math.round( o.zoom ) ], [ 'data-vz-address', o.address ] ].forEach( function ( a ) {
				box.setAttribute( a[ 0 ], String( a[ 1 ] ) );
			} );
			var frame = box.querySelector( 'iframe' );
			var button = box.querySelector( 'button[data-varz-map]' );
			if ( eager && frame ) {
				frame.setAttribute( 'src', M.embedUrl( o ) );
				frame.setAttribute( 'title', frameTitle() );
			}
			if ( button ) {
				button.setAttribute( 'data-varz-map', M.embedUrl( o ) );
				var panel = button.parentElement;
				var link = panel.querySelector( 'a[href]' );
				if ( link ) {
					link.setAttribute( 'href', M.openUrl( o ) );
					// the default text follows the provider; a text of one's own stays
					if ( [ texts( 'osm' ).open, texts( 'google' ).open ].indexOf( link.textContent.trim() ) > -1 ) {
						link.textContent = texts( o.provider ).open;
					}
				}
				var p = panel.querySelector( 'p' );
				if ( o.address && ! p ) {
					p = parseNodes( '<p style="' + M.address + '"></p>' )[ 0 ];
					panel.insertBefore( p, panel.firstChild );
				}
				if ( p && ! o.address ) {
					p.remove();
				} else if ( p ) {
					p.textContent = o.address;
				}
			}
			say();
			commit();
		};

		var provider = h( 'select', null, [ [ 'osm', 'OpenStreetMap' ], [ 'google', 'Google Maps' ] ].map( function ( x ) {
			return h( 'option', { value: x[ 0 ] }, x[ 1 ] );
		} ) );
		provider.value = o.provider;
		provider.addEventListener( 'change', function () {
			o.provider = provider.value;
			apply();
		} );

		var address = h( 'input', { type: 'text', value: o.address } );
		address.addEventListener( 'change', function () {
			o.address = address.value.trim();
			apply();
		} );

		var number = function ( key, min, max, step ) {
			var input = h( 'input', { type: 'number', value: o[ key ], min: min, max: max, step: step } );
			input.addEventListener( 'change', function () {
				var n = parseFloat( input.value );
				o[ key ] = isFinite( n ) ? Math.min( max, Math.max( min, n ) ) : ( key === 'zoom' ? 15 : '' );
				input.value = o[ key ];
				apply();
			} );
			return input;
		};
		var lat = number( 'lat', -85, 85, 'any' );
		var lon = number( 'lon', -180, 180, 'any' );
		var zoom = number( 'zoom', 1, 19, 1 );

		// the coordinates of the address: one request to OpenStreetMap's search (Nominatim), only on this click
		var find = h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
			if ( ! o.address ) {
				hint.textContent = __( 'Enter an address first.', 'varz-builder' );
				hint.style.color = '#e5484d';
				return;
			}
			find.disabled = true;
			fetch( 'https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent( o.address ) ).then( function ( r ) {
				return r.json();
			} ).then( function ( list ) {
				if ( ! list || ! list[ 0 ] ) {
					throw new Error( 'none' );
				}
				o.lat = Math.round( parseFloat( list[ 0 ].lat ) * 1e6 ) / 1e6;
				o.lon = Math.round( parseFloat( list[ 0 ].lon ) * 1e6 ) / 1e6;
				lat.value = o.lat;
				lon.value = o.lon;
				apply();
			} ).catch( function () {
				hint.textContent = __( 'Address not found - enter the coordinates (openstreetmap.org: right-click the place, "Show address").', 'varz-builder' );
				hint.style.color = '#e5484d';
			} ).then( function () {
				find.disabled = false;
			} );
		} }, __( 'Find', 'varz-builder' ) );

		var rows = [
			field( __( 'Map', 'varz-builder' ), provider ),
			field( __( 'Address', 'varz-builder' ), address ),
			h( 'div', { class: 'vzb-btns' }, find ),
			field( __( 'Latitude', 'varz-builder' ), lat ),
			field( __( 'Longitude', 'varz-builder' ), lon ),
			field( __( 'Zoom', 'varz-builder' ), zoom ),
			hint,
		];
		say();

		// cover image (a map screenshot, a photo of the place), as for the video - none: the address on the box color
		if ( ! eager ) {
			var img = box.querySelector( ':scope > img' );
			var image = h( 'input', { type: 'text', value: img ? img.getAttribute( 'src' ) || '' : '', spellcheck: 'false' } );
			var setImage = function ( src ) {
				image.value = src;
				if ( ! src ) {
					if ( img ) {
						img.remove();
						img = null;
					}
				} else {
					if ( ! img ) {
						img = parseNodes( '<img src="" alt="" loading="lazy" style="' + M.image + '">' )[ 0 ];
						box.insertBefore( img, box.firstChild );
					}
					img.setAttribute( 'src', src );
					img.removeAttribute( 'srcset' );
					img.removeAttribute( 'sizes' );
				}
				commit();
			};
			image.addEventListener( 'change', function () {
				setImage( image.value.trim() );
			} );
			var imageButtons = [ h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				setImage( '' );
			} }, __( 'No image', 'varz-builder' ) ) ];
			if ( window.wp && wp.media ) {
				imageButtons.unshift( h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
					pickMedia( function ( src ) {
						setImage( src );
					} );
				} }, __( 'Choose image', 'varz-builder' ) ) );
			}
			rows.push( field( __( 'Cover image', 'varz-builder' ), image ), h( 'div', { class: 'vzb-btns' }, imageButtons ) );
		}

		// the shape
		var ratio = h( 'select', null, [ [ '', __( 'As set in Style', 'varz-builder' ) ], [ '16/9', '16:9' ], [ '4/3', '4:3' ], [ '1/1', '1:1' ], [ '21/9', '21:9' ] ].map( function ( x ) {
			return h( 'option', { value: x[ 0 ] }, x[ 1 ] );
		} ) );
		var arNow = ( SA.toMap( SA.parse( box.getAttribute( 'style' ) ) )[ '--ar' ] || '' ).replace( /\s/g, '' );
		ratio.value = [ '16/9', '4/3', '1/1', '21/9' ].indexOf( arNow ) > -1 ? arNow : '';
		ratio.addEventListener( 'change', function () {
			if ( ratio.value ) {
				setDeclaration( box, '--ar', ratio.value );
				commit();
			}
		} );
		rows.push( field( __( 'Shape', 'varz-builder' ), ratio ) );

		// load at once: the plain iframe (lazy) instead of the button - the box and its style stay
		rows.push( h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: eager, onchange: function ( e ) {
			var button = box.querySelector( 'button[data-varz-map]' );
			var link = button && button.parentElement.querySelector( 'a[href]' );
			var img = box.querySelector( ':scope > img' );
			var t = texts( o.provider );
			var next = parseNodes( M.html( Object.assign( {}, o, {
				eager: e.target.checked,
				title: frameTitle(),
				image: img ? img.getAttribute( 'src' ) : '',
				button: box.getAttribute( 'data-vz-button-style' ) || '',
				texts: t,
			} ) ) )[ 0 ];
			next.setAttribute( 'style', box.getAttribute( 'style' ) || '' );
			// the button's look and texts come back when the plain iframe turns into the button again
			if ( button ) {
				next.setAttribute( 'data-vz-button-style', button.getAttribute( 'style' ) || '' );
				next.setAttribute( 'data-vz-texts', JSON.stringify( { show: button.textContent.trim(), open: link ? link.textContent.trim() : t.open } ) );
			} else {
				var saved = jsonAttr( box, 'data-vz-texts' );
				var nb = next.querySelector( 'button[data-varz-map]' );
				var nl = nb && nb.parentElement.querySelector( 'a[href]' );
				var label = nb && ( nb.querySelector( ':scope > span:not([data-vz-icon])' ) || nb );
				if ( label && saved.show ) {
					label.textContent = saved.show;
				}
				if ( nl && saved.open ) {
					nl.textContent = saved.open;
				}
				next.removeAttribute( 'data-vz-button-style' );
				next.removeAttribute( 'data-vz-texts' );
			}
			box.replaceWith( next );
			select( next );
			commit();
		} } ), __( 'Load at once (no "Show map" step)', 'varz-builder' ) ] ) );
		rows.push( h( 'p', { class: 'vzb-help' }, eager
			? __( 'The map site loads with the page (its cookies too) - when the map comes into view.', 'varz-builder' )
			: __( 'Nothing loads from the map site until the visitor clicks "Show map".', 'varz-builder' ) ) );

		return section( __( 'Map (click to load)', 'varz-builder' ), rows, true, 'map' );
	}

	/* Audio, PDF (click to load), Cookie / notice bar: [data-vz-audio], [data-vz-pdf], [data-vz-notice] (VZB.components, library.js) */

	/** a file from the Media Library: type 'audio', 'application/pdf' ... -> done( attachment ) */
	function pickFile( type, title, done ) {
		var frame = wp.media( { title: title, library: { type: type }, multiple: false } );
		frame.on( 'select', function () {
			done( frame.state().get( 'selection' ).first().toJSON() );
		} );
		frame.open();
	}

	function panelField( label, control, extra ) {
		return h( 'div', { class: 'vzb-field' }, [ fieldLabel( label, control ), h( 'div', { class: 'vzb-input' }, [ control, extra || null ] ) ] );
	}

	function audioSection( el ) {
		var A = VZB.components.audio;
		var box = el.closest && el.closest( 'figure[data-vz-audio]' );
		var player = box && box.querySelector( 'audio' );
		if ( ! player || ! inRoot( box ) ) {
			return null;
		}
		var cap = box.querySelector( ':scope > figcaption' );
		var part = function ( kind ) {
			return cap ? cap.querySelector( kind === 'title' ? 'strong' : 'span' ) : null;
		};
		// the title is the player's accessible name too
		var setText = function ( kind, value ) {
			if ( value && ! cap ) {
				cap = parseNodes( '<figcaption style="' + A.caption + '"></figcaption>' )[ 0 ];
				box.insertBefore( cap, box.firstChild );
			}
			var node = part( kind );
			if ( ! value && node ) {
				node.remove();
			} else if ( value ) {
				if ( ! node ) {
					node = parseNodes( kind === 'title' ? '<strong style="' + A.title + '"></strong>' : '<span style="' + A.text + '"></span>' )[ 0 ];
					cap.insertBefore( node, kind === 'title' ? cap.firstChild : null );
				}
				node.textContent = value;
			}
			if ( kind === 'title' ) {
				if ( value ) {
					player.setAttribute( 'aria-label', value );
				} else {
					player.removeAttribute( 'aria-label' );
				}
			}
			if ( cap && ! cap.children.length ) {
				cap.remove();
				cap = null;
			}
			commit();
		};
		var text = function ( kind ) {
			var node = part( kind );
			var input = h( 'input', { type: 'text', value: node ? node.textContent.trim() : '' } );
			input.addEventListener( 'change', function () {
				setText( kind, input.value.trim() );
			} );
			return input;
		};
		var title = text( 'title' );
		var caption = text( 'caption' );

		var src = h( 'input', { type: 'text', value: player.getAttribute( 'src' ) || '', placeholder: 'https://…/file.mp3', spellcheck: 'false' } );
		var setSrc = function ( value ) {
			src.value = value;
			if ( value ) {
				player.setAttribute( 'src', value );
			} else {
				player.removeAttribute( 'src' );
			}
			commit();
		};
		src.addEventListener( 'change', function () {
			setSrc( src.value.trim() );
		} );
		var rows = [ panelField( __( 'Audio file', 'varz-builder' ), src ) ];
		if ( window.wp && wp.media ) {
			rows.push( h( 'div', { class: 'vzb-btns' }, h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				pickFile( 'audio', __( 'Select audio', 'varz-builder' ), function ( att ) {
					setSrc( att.url );
					if ( ! title.value.trim() && att.title ) {
						title.value = att.title;
						setText( 'title', att.title );
					}
				} );
			} }, __( 'Choose audio', 'varz-builder' ) ) ) );
		}
		rows.push(
			panelField( __( 'Title', 'varz-builder' ), title ),
			panelField( __( 'Caption', 'varz-builder' ), caption ),
			h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: player.hasAttribute( 'loop' ), onchange: function ( e ) {
				player.toggleAttribute( 'loop', e.target.checked );
				commit();
			} } ), __( 'Loop', 'varz-builder' ) ] ),
			h( 'p', { class: 'vzb-help' }, __( 'The file loads only when the visitor presses play. MP3 plays in every browser; for speech, link a transcript in the caption.', 'varz-builder' ) )
		);
		return section( __( 'Audio', 'varz-builder' ), rows, true, 'music-note' );
	}

	function pdfSection( el ) {
		var P = VZB.components.pdf;
		var box = el.closest && el.closest( 'figure[data-vz-pdf]' );
		var frameBox = box && box.querySelector( ':scope > div' );
		if ( ! frameBox || ! inRoot( box ) ) {
			return null;
		}
		var eager = !! frameBox.querySelector( 'object' );
		var o = { src: box.getAttribute( 'data-vz-pdf' ) || '', title: box.getAttribute( 'data-vz-title' ) || '' };
		var hint = h( 'p', { class: 'vzb-help' } );
		var say = function () {
			hint.textContent = o.src ? ( /\.pdf([?#]|$)/i.test( o.src ) ? '' : __( 'This address does not end in .pdf - browsers may download it instead of showing it.', 'varz-builder' ) ) : __( 'Choose a PDF from the Media Library (or enter its address).', 'varz-builder' );
			hint.style.color = hint.textContent ? '#e5484d' : '';
		};
		var apply = function () {
			box.setAttribute( 'data-vz-pdf', o.src );
			if ( o.title ) {
				box.setAttribute( 'data-vz-title', o.title );
			} else {
				box.removeAttribute( 'data-vz-title' );
			}
			box.querySelectorAll( 'a[download]' ).forEach( function ( a ) {
				a.setAttribute( 'href', o.src );
			} );
			var obj = frameBox.querySelector( 'object' );
			if ( obj ) {
				obj.setAttribute( 'data', o.src );
				if ( o.title ) {
					obj.setAttribute( 'title', o.title );
				} else {
					obj.removeAttribute( 'title' );
				}
			}
			var button = frameBox.querySelector( 'button[data-varz-pdf]' );
			if ( button ) {
				var panel = button.parentElement;
				var p = panel.querySelector( ':scope > p' );
				if ( o.title && ! p ) {
					p = parseNodes( '<p style="' + P.title + '"></p>' )[ 0 ];
					panel.insertBefore( p, panel.firstChild );
				}
				if ( p && ! o.title ) {
					p.remove();
				} else if ( p ) {
					p.textContent = o.title;
				}
			}
			say();
			commit();
		};

		var src = h( 'input', { type: 'text', value: o.src, placeholder: 'https://…/file.pdf', spellcheck: 'false' } );
		src.addEventListener( 'change', function () {
			o.src = src.value.trim();
			apply();
		} );
		var title = h( 'input', { type: 'text', value: o.title } );
		title.addEventListener( 'change', function () {
			o.title = title.value.trim();
			apply();
		} );
		var rows = [ panelField( __( 'PDF file', 'varz-builder' ), src ) ];
		if ( window.wp && wp.media ) {
			rows.push( h( 'div', { class: 'vzb-btns' }, h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				pickFile( 'application/pdf', __( 'Select PDF', 'varz-builder' ), function ( att ) {
					o.src = src.value = att.url;
					if ( ! o.title && att.title ) {
						o.title = title.value = att.title;
					}
					apply();
				} );
			} }, __( 'Choose PDF', 'varz-builder' ) ) ) );
		}
		rows.push( hint, panelField( __( 'Title', 'varz-builder' ), title ) );
		say();

		// the shape of the viewer box (its height stays under 85% of the screen: --mah)
		var shapes = [ [ '', __( 'As set in Style', 'varz-builder' ) ], [ '1/1.414', __( 'A4 portrait', 'varz-builder' ) ], [ '1.414/1', __( 'A4 landscape', 'varz-builder' ) ], [ '4/3', '4:3' ], [ '16/9', '16:9' ] ];
		var ratio = h( 'select', null, shapes.map( function ( x ) {
			return h( 'option', { value: x[ 0 ] }, x[ 1 ] );
		} ) );
		var arNow = ( SA.toMap( SA.parse( frameBox.getAttribute( 'style' ) ) )[ '--ar' ] || '' ).replace( /\s/g, '' );
		ratio.value = shapes.some( function ( x ) {
			return x[ 0 ] && x[ 0 ] === arNow;
		} ) ? arNow : '';
		ratio.addEventListener( 'change', function () {
			if ( ratio.value ) {
				setDeclaration( frameBox, '--ar', ratio.value );
				commit();
			}
		} );
		rows.push( panelField( __( 'Shape', 'varz-builder' ), ratio ) );

		// load at once: an <object> with the download link inside instead of the button - the box style stays
		rows.push( h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: eager, onchange: function ( e ) {
			var link = box.querySelector( ':scope > figcaption a[download]' );
			var button = frameBox.querySelector( 'button[data-varz-pdf]' );
			var saved = jsonAttr( box, 'data-vz-texts' );
			var label = button && ( button.querySelector( ':scope > span:not([data-vz-icon])' ) || button );
			var next = parseNodes( P.html( {
				src: o.src,
				title: attr( o.title ),
				eager: e.target.checked,
				button: box.getAttribute( 'data-vz-button-style' ) || '',
				texts: { show: attr( saved.show || __( 'Show PDF', 'varz-builder' ) ), download: attr( link ? link.textContent.trim() : __( 'Download PDF', 'varz-builder' ) ) },
			} ) )[ 0 ];
			next.setAttribute( 'style', box.getAttribute( 'style' ) || '' );
			next.querySelector( ':scope > div' ).setAttribute( 'style', frameBox.getAttribute( 'style' ) || '' );
			// the button's look and text come back when the object turns into the button again
			if ( button ) {
				next.setAttribute( 'data-vz-button-style', button.getAttribute( 'style' ) || '' );
				next.setAttribute( 'data-vz-texts', JSON.stringify( { show: label.textContent.trim() } ) );
			}
			box.replaceWith( next );
			select( next );
			commit();
		} } ), __( 'Load at once (no "Show PDF" step)', 'varz-builder' ) ] ) );
		rows.push( h( 'p', { class: 'vzb-help' }, eager
			? __( 'The PDF loads with the page. Use a file from the Media Library: for users without the unfiltered HTML permission WordPress keeps only those.', 'varz-builder' )
			: __( 'Nothing of the file loads until the visitor clicks "Show PDF". The download link always works (phones often show only the first page).', 'varz-builder' ) ) );

		return section( __( 'PDF (click to load)', 'varz-builder' ), rows, true, 'pdf' );
	}

	function noticeSection( el ) {
		if ( cfg.standalone ) {
			return null; // the trigger script is the plugin's
		}
		var bar = el.closest && el.closest( '[data-vz-notice]' );
		if ( ! bar || ! inRoot( bar ) ) {
			return null;
		}
		var link = bar.querySelector( 'a[href]' );
		var rows = [];
		if ( link ) {
			var url = h( 'input', { type: 'text', value: link.getAttribute( 'href' ) || '', placeholder: 'https://', spellcheck: 'false' } );
			var setUrl = function ( value ) {
				url.value = value;
				link.setAttribute( 'href', value || '#' );
				commit();
			};
			url.addEventListener( 'change', function () {
				setUrl( url.value.trim() );
			} );
			rows.push( panelField( __( 'Link', 'varz-builder' ), url ) );
			if ( cfg.privacyUrl ) {
				rows.push( h( 'div', { class: 'vzb-btns' }, h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
					setUrl( cfg.privacyUrl );
				} }, __( 'Use the privacy policy page', 'varz-builder' ) ) ) );
			}
		}

		var delayNow = /delay:\s*([\d.]+)/.exec( bar.getAttribute( 'data-vz-open' ) || '' );
		var delay = h( 'input', { type: 'number', min: '0', step: '1', value: delayNow ? +delayNow[ 1 ] : 0, style: 'width:72px;' } );
		var rep = bar.getAttribute( 'data-vz-open-repeat' ) || 'closed';
		var days = /^days:([\d.]+)$/.exec( rep );
		var labels = { closed: __( 'Until OK is clicked', 'varz-builder' ), days: __( 'Again after N days', 'varz-builder' ), session: __( 'Once per visit (browser session)', 'varz-builder' ) };
		var repeat = h( 'select', null, Object.keys( labels ).map( function ( k ) {
			return h( 'option', { value: k, selected: k === ( days ? 'days' : rep ) }, labels[ k ] );
		} ) );
		var daysN = h( 'input', { type: 'number', min: '1', step: '1', value: days ? +days[ 1 ] : 180, style: 'width:72px;' } );
		var daysRow = panelField( __( 'Days', 'varz-builder' ), daysN );
		var apply = function () {
			bar.setAttribute( 'data-vz-open', 'delay:' + Math.max( 0, +delay.value || 0 ) );
			if ( ! bar.getAttribute( 'data-vz-open-key' ) ) {
				bar.setAttribute( 'data-vz-open-key', 'notice' );
			}
			var r = repeat.value === 'days' ? 'days:' + Math.max( 1, +daysN.value || 1 ) : repeat.value;
			if ( r === 'closed' ) {
				bar.removeAttribute( 'data-vz-open-repeat' );
			} else {
				bar.setAttribute( 'data-vz-open-repeat', r );
			}
			daysRow.hidden = repeat.value !== 'days';
			commit();
		};
		[ delay, repeat, daysN ].forEach( function ( c ) {
			c.addEventListener( 'change', apply );
		} );
		daysRow.hidden = ! days;
		var again = h( 'p', { class: 'vzb-help' } );
		rows.push(
			h( 'label', { class: 'vzb-check' }, [ __( 'Show after seconds on the page:', 'varz-builder' ) + ' ', delay ] ),
			panelField( __( 'Show', 'varz-builder' ), repeat ),
			daysRow,
			// a new memory name: everyone sees it again (after a change of the text, a new policy)
			h( 'div', { class: 'vzb-btns' }, h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				bar.setAttribute( 'data-vz-open-key', 'notice-' + Date.now().toString( 36 ) );
				commit();
				again.textContent = __( 'Done - visitors who clicked OK see it again (after you save).', 'varz-builder' );
			} }, __( 'Show it again to everyone', 'varz-builder' ) ) ),
			again,
			h( 'p', { class: 'vzb-help' }, __( 'A notice, not a consent manager: it does not block scripts or cookies. When the law asks for consent before tracking, use a consent plugin. OK is remembered in the browser for the whole site (localStorage, no cookies). Not run in the builder - test on the page.', 'varz-builder' ) )
		);
		return section( __( 'Cookie / notice bar', 'varz-builder' ), rows, true, 'notice-bar' );
	}

	/* Popup / Side panel: opens by itself too (data-vz-open, data-vz-open-repeat - assets/vendor/src/varz-popup.js) */

	function popupSection( el ) {
		if ( cfg.standalone ) {
			return null; // the trigger script is the plugin's: nothing would read the attributes
		}
		var box = el.closest && el.closest( '[role="dialog"][id]' );
		if ( ! box && el.matches && el.matches( '.varz-modal, .varz-offcanvas' ) ) {
			box = el.querySelector( ':scope > [role="dialog"][id]' );
		}
		if ( ! box || ! inRoot( box ) ) {
			return null;
		}
		var now = { delay: null, scroll: null, exit: false };
		( box.getAttribute( 'data-vz-open' ) || '' ).split( ',' ).forEach( function ( part ) {
			var m = /^\s*(delay|scroll|exit)(?::\s*([\d.]+))?\s*$/.exec( part );
			if ( m ) {
				now[ m[ 1 ] ] = m[ 1 ] === 'exit' ? true : +m[ 2 ] || 0;
			}
		} );
		var rep = box.getAttribute( 'data-vz-open-repeat' ) || 'closed';
		var days = /^days:([\d.]+)$/.exec( rep );
		var repeat = days ? 'days' : rep;

		var num = function ( value, fallback, max ) {
			return h( 'input', { type: 'number', min: '0', max: max || null, step: '1', value: value === null ? fallback : value, style: 'width:72px;' } );
		};
		var delayOn = h( 'input', { type: 'checkbox', checked: now.delay !== null } );
		var delayN = num( now.delay, 5 );
		var scrollOn = h( 'input', { type: 'checkbox', checked: now.scroll !== null } );
		var scrollN = num( now.scroll, 50, 100 );
		var exitOn = h( 'input', { type: 'checkbox', checked: now.exit } );
		var labels = { closed: __( 'Until it is closed', 'varz-builder' ), page: __( 'Every page view', 'varz-builder' ), session: __( 'Once per visit (browser session)', 'varz-builder' ), days: __( 'Once every N days', 'varz-builder' ) };
		var repeatSel = h( 'select', null, Object.keys( labels ).map( function ( k ) {
			return h( 'option', { value: k, selected: k === repeat }, labels[ k ] );
		} ) );
		var daysN = num( days ? +days[ 1 ] : null, 7 );
		var daysRow = h( 'div', { class: 'vzb-field' }, [ fieldLabel( __( 'Days', 'varz-builder' ), daysN ), h( 'div', { class: 'vzb-input' }, [ daysN ] ) ] );

		var apply = function () {
			var parts = [];
			if ( delayOn.checked ) {
				parts.push( 'delay:' + Math.max( 0, +delayN.value || 0 ) );
			}
			if ( scrollOn.checked ) {
				parts.push( 'scroll:' + Math.min( 100, Math.max( 0, +scrollN.value || 0 ) ) );
			}
			if ( exitOn.checked ) {
				parts.push( 'exit' );
			}
			daysRow.hidden = repeatSel.value !== 'days';
			if ( parts.length ) {
				box.setAttribute( 'data-vz-open', parts.join( ',' ) );
				var r = repeatSel.value === 'days' ? 'days:' + Math.max( 1, +daysN.value || 1 ) : repeatSel.value;
				if ( r === 'closed' ) {
					box.removeAttribute( 'data-vz-open-repeat' );
				} else {
					box.setAttribute( 'data-vz-open-repeat', r );
				}
			} else {
				box.removeAttribute( 'data-vz-open' );
				box.removeAttribute( 'data-vz-open-repeat' );
			}
			commit();
		};
		[ delayOn, delayN, scrollOn, scrollN, exitOn, repeatSel, daysN ].forEach( function ( c ) {
			c.addEventListener( 'change', apply );
		} );
		daysRow.hidden = repeat !== 'days';
		var check = function ( input, text, extra ) {
			return h( 'label', { class: 'vzb-check' }, [ input, text, extra || null ] );
		};
		var rows = [
			check( delayOn, __( 'After seconds on the page:', 'varz-builder' ) + ' ', delayN ),
			check( scrollOn, __( 'After scrolling this % of the page:', 'varz-builder' ) + ' ', scrollN ),
			check( exitOn, __( 'When the pointer leaves the window (exit intent, desktop)', 'varz-builder' ) ),
			h( 'div', { class: 'vzb-field' }, [ fieldLabel( __( 'Show', 'varz-builder' ), repeatSel ), h( 'div', { class: 'vzb-input' }, [ repeatSel ] ) ] ),
			daysRow,
			h( 'p', { class: 'vzb-help' }, __( 'Its button opens it too. Not in the builder - test on the page. Never two at once; remembered in the browser (no cookies).', 'varz-builder' ) ),
		];
		return section( __( 'Open automatically', 'varz-builder' ), rows, !! box.getAttribute( 'data-vz-open' ), 'popup' );
	}

	/* Counter, countdown, before / after: their settings are attributes and parts of the box (VZB.components) */

	function boxField( label, control, extra ) {
		return h( 'div', { class: 'vzb-field' }, [ fieldLabel( label, control ), h( 'div', { class: 'vzb-input' }, [ control, extra || null ] ) ] );
	}

	function textInput( value, onChange ) {
		var input = h( 'input', { type: 'text', value: value } );
		input.addEventListener( 'change', function () {
			onChange( input.value.trim(), input );
			commit();
		} );
		return input;
	}

	/** counter: the number is the text of [data-vz-count], prefix / suffix the spans next to it */
	function counterSection( el ) {
		var box = el.closest && el.closest( '[data-varz-counter]' );
		var count = box && box.querySelector( '[data-vz-count]' );
		if ( ! count || ! inRoot( box ) ) {
			return null;
		}
		var side = function ( before ) {
			var s = before ? count.previousElementSibling : count.nextElementSibling;
			return s && s.tagName === 'SPAN' ? s : null;
		};
		var setSide = function ( before, value ) {
			var s = side( before );
			if ( ! value ) {
				if ( s ) {
					s.remove();
				}
				return;
			}
			if ( ! s ) {
				s = count.ownerDocument.createElement( 'span' );
				count.parentNode.insertBefore( s, before ? count : count.nextSibling );
			}
			s.textContent = value;
		};
		var duration = h( 'input', { type: 'number', min: 0.1, max: 10, step: 0.1, value: ( parseInt( box.getAttribute( 'data-vz-duration' ), 10 ) || 2000 ) / 1000 } );
		duration.addEventListener( 'change', function () {
			var n = Math.min( 10, Math.max( 0.1, parseFloat( duration.value ) || 2 ) );
			duration.value = n;
			box.setAttribute( 'data-vz-duration', String( Math.round( n * 1000 ) ) );
			commit();
		} );
		return section( __( 'Counter', 'varz-builder' ), [
			boxField( __( 'Number', 'varz-builder' ), textInput( count.textContent, function ( v, input ) {
				count.textContent = v || '0';
				input.value = count.textContent;
			} ) ),
			boxField( __( 'Prefix', 'varz-builder' ), textInput( side( true ) ? side( true ).textContent : '', function ( v ) {
				setSide( true, v );
			} ) ),
			boxField( __( 'Suffix', 'varz-builder' ), textInput( side( false ) ? side( false ).textContent : '', function ( v ) {
				setSide( false, v );
			} ) ),
			boxField( __( 'Duration (seconds)', 'varz-builder' ), duration ),
			h( 'p', { class: 'vzb-help' }, __( 'The number on the page is the real one: it counts up from 0 when it comes into view (not for visitors who prefer reduced motion). Thousands and decimal marks stay as written: 1,200 / 1.200 / 4.5.', 'varz-builder' ) ),
		], true, 'stats' );
	}

	/** countdown: data-varz-countdown = the moment with its offset, data-vz-zone = "site" or the offset */
	function countdownSection( el ) {
		var CD = VZB.components.countdown;
		var box = el.closest && el.closest( '[data-varz-countdown]' );
		if ( ! box || ! inRoot( box ) ) {
			return null;
		}
		var value = box.getAttribute( 'data-varz-countdown' ) || '';
		var now = {
			date: /^\d{4}-\d\d-\d\d/.test( value ) ? value.slice( 0, 10 ) : new Date().toISOString().slice( 0, 10 ),
			time: /T\d\d:\d\d/.test( value ) ? value.slice( 11, 16 ) : '00:00',
			zone: box.getAttribute( 'data-vz-zone' ) || 'site',
		};
		var siteZone = window.varzBuilderTimezone || 'UTC';
		var apply = function () {
			var offset = CD.offset( now.zone === 'site' ? siteZone : now.zone, now.date, now.time );
			box.setAttribute( 'data-varz-countdown', now.date + 'T' + now.time + ':00' + offset );
			box.setAttribute( 'data-vz-zone', now.zone );
			/* translators: %s: date and time */
			box.setAttribute( 'aria-label', sprintf( __( 'Countdown to %s', 'varz-builder' ), now.date + ' ' + now.time ) );
			commit();
		};
		var input = function ( type, key ) {
			var i = h( 'input', { type: type, value: now[ key ], required: true } );
			i.addEventListener( 'change', function () {
				if ( i.value ) {
					now[ key ] = i.value.slice( 0, type === 'time' ? 5 : 10 );
					apply();
				}
			} );
			return i;
		};
		// fixed offsets: every hour, plus the half / three-quarter hours in use
		var offsets = [];
		for ( var m = -12 * 60; m <= 14 * 60; m += 60 ) {
			offsets.push( m );
		}
		offsets = offsets.concat( [ -570, -210, 210, 270, 330, 345, 390, 525, 570, 630, 765, 825 ] ).sort( function ( a, b ) {
			return a - b;
		} );
		var zone = h( 'select', null, [ h( 'option', { value: 'site' }, sprintf( /* translators: %s: time zone, e.g. Europe/Kyiv */ __( 'Site time zone (%s)', 'varz-builder' ), siteZone ) ) ].concat( offsets.map( function ( min ) {
			var a = Math.abs( min );
			var o = ( min < 0 ? '-' : '+' ) + String( Math.floor( a / 60 ) ).padStart( 2, '0' ) + ':' + String( a % 60 ).padStart( 2, '0' );
			return h( 'option', { value: o }, 'UTC' + o );
		} ) ) );
		zone.value = now.zone;
		if ( zone.value !== now.zone ) {
			zone.append( h( 'option', { value: now.zone }, 'UTC' + now.zone ) );
			zone.value = now.zone;
		}
		zone.addEventListener( 'change', function () {
			now.zone = zone.value;
			apply();
		} );

		var end = box.querySelector( '[data-vz-countdown-end]' );
		var endText = textInput( end ? end.textContent : '', function ( v ) {
			if ( ! end ) {
				end = parseNodes( '<p data-vz-countdown-end style="' + CD.end + '"></p>' )[ 0 ];
				box.append( end );
			}
			end.textContent = v;
		} );

		// units: a unit left out rolls into the next larger one (no days: 50 hours)
		var labels = { days: __( 'Days', 'varz-builder' ), hours: __( 'Hours', 'varz-builder' ), minutes: __( 'Minutes', 'varz-builder' ), seconds: __( 'Seconds', 'varz-builder' ) };
		var unitOf = function ( u ) {
			var n = box.querySelector( '[data-vz-unit="' + u + '"]' );
			return n ? n.parentElement : null;
		};
		var units = h( 'div', { class: 'vzb-btns' }, CD.units.map( function ( u ) {
			return h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: !! unitOf( u ), onchange: function ( e ) {
				var shown = CD.units.filter( unitOf );
				if ( ! e.target.checked ) {
					// at least one stays
					if ( shown.length < 2 ) {
						e.target.checked = true;
						return;
					}
					unitOf( u ).remove();
				} else if ( ! unitOf( u ) ) {
					var next = CD.units.slice( CD.units.indexOf( u ) + 1 ).map( unitOf ).filter( Boolean )[ 0 ];
					var row = ( unitOf( shown[ 0 ] ) || {} ).parentElement;
					var part = parseNodes( CD.unitHtml( u, labels[ u ] ) )[ 0 ];
					if ( next ) {
						row.insertBefore( part, next );
					} else {
						row.append( part );
					}
				}
				// the selection may have been in the removed unit
				select( box, true );
				commit();
			} } ), labels[ u ] ] );
		} ) );

		return section( __( 'Countdown', 'varz-builder' ), [
			boxField( __( 'Date', 'varz-builder' ), input( 'date', 'date' ) ),
			boxField( __( 'Time', 'varz-builder' ), input( 'time', 'time' ) ),
			boxField( __( 'Time zone', 'varz-builder' ), zone ),
			boxField( __( 'Text at the end', 'varz-builder' ), endText ),
			h( 'p', { class: 'vzb-help' }, __( 'Shown instead of the numbers when the time is up (empty: the zeros stay). Hidden while editing.', 'varz-builder' ) ),
			boxField( __( 'Show', 'varz-builder' ), units ),
			h( 'p', { class: 'vzb-help' }, __( 'Every visitor counts to the same moment, whatever their own time zone. Screen readers read the time left when they reach it - it is not announced every second.', 'varz-builder' ) ),
		], true, 'timer' );
	}

	/** before / after: the two images, their labels and where the divider starts (--vzb-split) */
	function compareSection( el ) {
		var box = el.closest && el.closest( '[data-varz-compare]' );
		if ( ! box || ! inRoot( box ) ) {
			return null;
		}
		var rows = [];
		[ [ 'before', __( 'Before image', 'varz-builder' ) ], [ 'after', __( 'After image', 'varz-builder' ) ] ].forEach( function ( x ) {
			var img = box.querySelector( 'img[data-vz-' + x[ 0 ] + ']' );
			if ( ! img ) {
				return;
			}
			var src = textInput( img.getAttribute( 'src' ) || '', function ( v ) {
				img.setAttribute( 'src', v );
				img.removeAttribute( 'srcset' );
				img.removeAttribute( 'sizes' );
			} );
			src.spellcheck = false;
			var pick = window.wp && wp.media ? h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				pickMedia( function ( url ) {
					src.value = url;
					img.setAttribute( 'src', url );
					img.removeAttribute( 'srcset' );
					img.removeAttribute( 'sizes' );
					commit();
				} );
			} }, __( 'Choose image', 'varz-builder' ) ) : null;
			rows.push( boxField( x[ 1 ], src ) );
			if ( pick ) {
				rows.push( h( 'div', { class: 'vzb-btns' }, pick ) );
			}
			rows.push( boxField( __( 'Alt text', 'varz-builder' ), textInput( img.getAttribute( 'alt' ) || '', function ( v ) {
				img.setAttribute( 'alt', v );
			} ) ) );
		} );
		[ [ 'before', __( 'Before label', 'varz-builder' ) ], [ 'after', __( 'After label', 'varz-builder' ) ] ].forEach( function ( x ) {
			var label = box.querySelector( '[data-vz-label="' + x[ 0 ] + '"]' );
			if ( label ) {
				rows.push( boxField( x[ 1 ], textInput( label.textContent, function ( v ) {
					label.textContent = v;
				} ) ) );
			}
		} );
		var split = parseFloat( SA.toMap( SA.parse( box.getAttribute( 'style' ) ) )[ '--vzb-split' ] );
		var start = h( 'input', { type: 'number', min: 0, max: 100, step: 1, value: isFinite( split ) ? split : 50 } );
		start.addEventListener( 'change', function () {
			var n = Math.min( 100, Math.max( 0, Math.round( parseFloat( start.value ) ) || 0 ) );
			start.value = n;
			setDeclaration( box, '--vzb-split', n + '%' );
			commit();
		} );
		rows.push( boxField( __( 'Divider at (%)', 'varz-builder' ), start ) );
		rows.push( boxField( __( 'Slider name', 'varz-builder' ), textInput( box.getAttribute( 'data-vz-label' ) || '', function ( v ) {
			box.setAttribute( 'data-vz-label', v );
		} ) ) );
		rows.push( h( 'p', { class: 'vzb-help' }, __( 'Use two images of the same size. Visitors drag the divider or move it with the arrow keys; screen readers announce the slider by its name.', 'varz-builder' ) ) );
		return section( __( 'Before / after', 'varz-builder' ), rows, true, 'compare' );
	}

	/* Display conditions: data-varz-show (the rule types: VZB.conditions, assets/js/conditions.js) */

	function conditionsSection( el ) {
		var C = VZB.conditions;
		if ( ! C ) {
			return null;
		}
		var c = Object.assign( { mode: 'all', action: 'show', rules: [] }, jsonAttr( el, 'data-varz-show' ) );
		var save = function ( next, rerender ) {
			Object.assign( c, next );
			if ( c.rules && c.rules.length ) {
				el.setAttribute( 'data-varz-show', JSON.stringify( c ) );
			} else {
				el.removeAttribute( 'data-varz-show' );
			}
			commit();
			if ( rerender !== false ) {
				renderElement();
			}
		};
		var children = [];
		if ( c.rules.length ) {
			var action = h( 'select', { 'aria-label': __( 'Show or hide', 'varz-builder' ), onchange: function ( e ) {
				save( { action: e.target.value } );
			} }, [ h( 'option', { value: 'show' }, __( 'Show only when', 'varz-builder' ) ), h( 'option', { value: 'hide' }, __( 'Hide when', 'varz-builder' ) ) ] );
			action.value = c.action;
			children.push( h( 'div', { class: 'vzb-input' }, action ) );
			if ( c.rules.length > 1 ) {
				var mode = h( 'select', { 'aria-label': __( 'Which rules have to match', 'varz-builder' ), onchange: function ( e ) {
					save( { mode: e.target.value } );
				} }, [ h( 'option', { value: 'all' }, __( 'all rules match', 'varz-builder' ) ), h( 'option', { value: 'any' }, __( 'any rule matches', 'varz-builder' ) ) ] );
				mode.value = c.mode;
				children.push( h( 'div', { class: 'vzb-input' }, mode ) );
			}
		} else {
			children.push( h( 'p', { class: 'vzb-help' }, __( 'Shown to everyone. Add a rule to show or hide it by visitor, page, time or address - decided on the server, the editor always shows it.', 'varz-builder' ) ) );
		}
		c.rules.forEach( function ( rule, i ) {
			var type = C.types[ rule.type ];
			var setRule = function ( key, value, rerender ) {
				var rules = c.rules.slice();
				rules[ i ] = Object.assign( {}, rule );
				rules[ i ][ key ] = value;
				if ( 'taxonomy' === key ) {
					rules[ i ].value = [];
				}
				save( { rules: rules }, rerender );
			};
			var box = [ h( 'div', { class: 'vzb-cond-head' }, [
				h( 'strong', null, type ? type.label : rule.type ),
				h( 'button', { type: 'button', class: 'vzb-clear', title: __( 'Remove rule', 'varz-builder' ), 'aria-label': __( 'Remove rule', 'varz-builder' ), onclick: function () {
					save( { rules: c.rules.filter( function ( r, j ) {
						return j !== i;
					} ) } );
				} }, VZB.icon( 'close' ) ),
			] ), h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: !! rule.not, onchange: function ( e ) {
				setRule( 'not', e.target.checked );
			} } ), ' ' + __( 'Not (the opposite)', 'varz-builder' ) ] ) ];
			( type ? type.fields : [] ).forEach( function ( f ) {
				var fid = 'vzb-cond-' + i + '-' + f.key;
				var label = f.label ? h( 'label', { for: fid }, f.label ) : null;
				// a field without a label of its own is named by its rule (e.g. "Logged in / out")
				var unnamed = f.label ? null : ( type ? type.label : rule.type );
				var value = rule[ f.key ];
				if ( 'select' === f.kind ) {
					var s = h( 'select', { id: fid, 'aria-label': unnamed, onchange: function ( e ) {
						setRule( f.key, e.target.value );
					} }, [ h( 'option', { value: '' }, '-' ) ].concat( f.options.map( function ( o ) {
						return h( 'option', { value: o.value }, o.label );
					} ) ) );
					s.value = value || '';
					box.push( h( 'div', { class: 'vzb-field' }, [ label, h( 'div', { class: 'vzb-input' }, s ) ] ) );
				} else if ( 'checks' === f.kind || 'terms' === f.kind ) {
					// a group of checkboxes: named by the field's title (no label of its own)
					label = f.label ? h( 'span', { class: 'vzb-label', id: fid } , f.label ) : null;
					var list = h( 'div', { class: 'vzb-cond-checks' + ( f.inline ? ' is-inline' : '' ), role: 'group', 'aria-labelledby': f.label ? fid : null, 'aria-label': unnamed } );
					var addCheck = function ( v, text ) {
						var on = ( value || [] ).map( String ).indexOf( String( v ) ) > -1;
						list.append( h( 'label', { class: 'vzb-check' }, [ h( 'input', { type: 'checkbox', checked: on, onchange: function ( e ) {
							var rest = ( value || [] ).filter( function ( x ) {
								return String( x ) !== String( v );
							} );
							setRule( f.key, e.target.checked ? rest.concat( [ v ] ) : rest );
						} } ), ' ' + text ] ) );
					};
					if ( 'checks' === f.kind ) {
						f.options.forEach( function ( o ) {
							addCheck( o.value, o.label );
						} );
					} else {
						var taxonomy = ( C.data.taxonomies || [] ).filter( function ( t ) {
							return t.value === rule.taxonomy;
						} )[ 0 ];
						if ( taxonomy ) {
							fetch( cfg.restRoot + 'wp/v2/' + taxonomy.rest + '?per_page=100&_fields=id,name', { credentials: 'same-origin', headers: { 'X-WP-Nonce': cfg.nonce } } ).then( function ( r ) {
								return r.json();
							} ).then( function ( terms ) {
								( Array.isArray( terms ) ? terms : [] ).forEach( function ( t ) {
									addCheck( t.id, t.name );
								} );
							} );
						}
					}
					box.push( h( 'div', { class: 'vzb-field' }, [ label, f.help ? h( 'p', { class: 'vzb-help' }, f.help ) : null, list ] ) );
				} else {
					var input = h( 'input', {
						id: fid,
						'aria-label': unnamed,
						type: 'datetime' === f.kind ? 'datetime-local' : ( 'time' === f.kind ? 'time' : 'text' ),
						value: Array.isArray( value ) ? value.join( ', ' ) : ( value || '' ),
						onchange: function ( e ) {
							var v = e.target.value;
							setRule( f.key, 'posts' === rule.type || 'language' === rule.type ? v.split( ',' ).map( function ( x ) {
								return x.trim();
							} ).filter( Boolean ) : v, false );
						},
					} );
					box.push( h( 'div', { class: 'vzb-field' }, [ label, h( 'div', { class: 'vzb-input' }, input ), f.help ? h( 'p', { class: 'vzb-help' }, f.help ) : null ] ) );
				}
			} );
			children.push( h( 'div', { class: 'vzb-cond-rule' }, box ) );
		} );
		var groups = {};
		Object.keys( C.types ).forEach( function ( key ) {
			( groups[ C.types[ key ].group ] = groups[ C.types[ key ].group ] || [] ).push( key );
		} );
		children.push( h( 'div', { class: 'vzb-field' }, [ h( 'label', { for: 'vzb-cond-add' }, __( 'Add a rule', 'varz-builder' ) ), h( 'div', { class: 'vzb-input' }, h( 'select', { id: 'vzb-cond-add', onchange: function ( e ) {
			if ( C.types[ e.target.value ] ) {
				save( { rules: c.rules.concat( [ C.newRule( e.target.value ) ] ) } );
			}
		} }, [ h( 'option', { value: '' }, __( 'Choose...', 'varz-builder' ) ) ].concat( Object.keys( groups ).map( function ( g ) {
			return h( 'optgroup', { label: g }, groups[ g ].map( function ( key ) {
				return h( 'option', { value: key }, C.types[ key ].label );
			} ) );
		} ) ) ) ) ] ) );
		if ( c.rules.some( function ( r ) {
			return C.types[ r.type ] && C.types[ r.type ].cache;
		} ) ) {
			children.push( h( 'p', { class: 'vzb-help' }, __( 'Time, address, cookie and language rules can be served stale by a full-page cache.', 'varz-builder' ) ) );
		}
		return section( __( 'Display conditions', 'varz-builder' ), children, c.rules.length > 0, 'eye' );
	}

	function renderElement() {
		var panel = $( '#vzb-panel-element' );
		panel.textContent = '';
		var el = S.selected;
		if ( ! el ) {
			panel.append( emptyHint( __( 'Select an element on the page to edit its tag, attributes and VARZ interactions.', 'varz-builder' ) ) );
			return;
		}
		var tag = el.localName;

		//tag
		var tagSelect = h( 'select', { id: 'vzb-tag', disabled: isVoid( el ) }, ( TAGS.indexOf( tag ) < 0 ? [ tag ] : [] ).concat( TAGS ).map( function ( t ) {
			return h( 'option', { value: t }, t );
		} ) );
		tagSelect.value = tag;
		tagSelect.addEventListener( 'change', function () {
			var repl = S.doc.createElement( tagSelect.value );
			Array.prototype.forEach.call( el.attributes, function ( a ) {
				repl.setAttribute( a.name, a.value );
			} );
			while ( el.firstChild ) {
				repl.append( el.firstChild );
			}
			el.replaceWith( repl );
			select( repl );
			commit();
		} );

		var general = [
			h( 'div', { class: 'vzb-field' }, [ h( 'label', { for: 'vzb-tag' }, 'tag' ), h( 'div', { class: 'vzb-input' }, tagSelect ) ] ),
			attrField( el, 'id', 'id' ),
			attrField( el, 'class', 'class', { placeholder: __( 'vz for active state', 'varz-builder' ) } ),
		];
		if ( tag === 'a' ) {
			general.push(
				attrField( el, 'href', 'href', { placeholder: 'https://', keepEmpty: true } ),
				choiceField( el, 'target', 'target' ),
				attrField( el, 'rel', 'rel', { placeholder: 'noopener' } )
			);
		}
		if ( isTextOnly( el ) ) {
			general.splice( 1, 0, contentField( el ) );
		}
		if ( [ 'img', 'iframe', 'video', 'audio', 'source', 'embed' ].indexOf( tag ) > -1 ) {
			var srcField = attrField( el, 'src', 'src', { keepEmpty: true, extra: tag === 'img' && window.wp && wp.media ? h( 'button', { type: 'button', class: 'vzb-mini', title: __( 'Choose from Media Library', 'varz-builder' ), onclick: function () {
				replaceImage( el );
			} }, VZB.icon( 'image' ) ) : null } );
			general.push( srcField );
		}
		if ( tag === 'img' ) {
			general.push( attrField( el, 'alt', 'alt', { keepEmpty: true } ) );
		}
		// a video, map, audio, PDF or notice bar (or a part of one): its settings first
		var videoPanel = videoSection( el ) || mapSection( el ) || audioSection( el ) || pdfSection( el ) || noticeSection( el ) || counterSection( el ) || countdownSection( el ) || compareSection( el );
		if ( videoPanel ) {
			panel.append( videoPanel );
		}
		panel.append( section( __( 'Element', 'varz-builder' ), general, ! videoPanel, 'code' ) );

		// dynamic: the posts element's settings (its wrapper styles: the Style panel)
		if ( el.hasAttribute( 'data-varz-posts' ) ) {
			panel.append( postsSection( el ) );
		}
		// TOC, breadcrumbs, share, follow
		if ( dynamicType( el ) ) {
			panel.append( dynamicSection( el ) );
		}
		// a form: where it sends to, its messages (VARZ > Settings > Forms)
		if ( el.matches( 'form[data-varz-form]' ) ) {
			// standalone (no WordPress): forms have nowhere to send to
			if ( ! cfg.standalone ) {
				panel.append( formSection( el ) );
			}
		}
		// display conditions (includes/conditions.php) - decided on the server, always shown here
		// none in the online builder (no WordPress): append( null ) would print "null"
		var conditions = conditionsSection( el );
		if ( conditions ) {
			panel.append( conditions );
		}

		// a popup / side panel: timer, scroll, exit intent
		var auto = popupSection( el );
		if ( auto ) {
			panel.append( auto );
		}

		//VARZ interactions (varz.js): a simple model over the data-vz-* attributes, raw fields under Advanced
		panel.append( interactionSection( el ) );

		//other attributes
		var rows = Array.prototype.filter.call( el.attributes, function ( a ) {
			return OWN_ATTRS.indexOf( a.name ) < 0 && a.name.indexOf( 'data-vzb-' ) !== 0;
		} ).map( function ( a ) {
			return ( ATTR_CHOICES[ a.name ] ? choiceField : attrField )( el, a.name, a.name, { keepEmpty: true, extra: h( 'button', { type: 'button', class: 'vzb-clear', title: __( 'Remove attribute', 'varz-builder' ), onclick: function () {
				el.removeAttribute( a.name );
				commit();
				renderElement();
			} }, VZB.icon( 'close' ) ) } );
		} );
		var newName = h( 'input', { type: 'text', placeholder: 'name', 'aria-label': __( 'New attribute name', 'varz-builder' ) } );
		var newVal = h( 'input', { type: 'text', placeholder: 'value', 'aria-label': __( 'New attribute value', 'varz-builder' ) } );
		rows.push( h( 'div', { class: 'vzb-add-attr' }, [ newName, newVal, h( 'button', { type: 'button', class: 'vzb-mini', onclick: function () {
			var n = newName.value.trim();
			try {
				if ( n ) {
					el.setAttribute( n, newVal.value );
					commit();
					renderElement();
				}
			} catch ( err ) {
				toast( __( 'Invalid attribute name', 'varz-builder' ), 'error' );
			}
		} }, __( 'Add', 'varz-builder' ) ) ] ) );
		panel.append( section( __( 'Attributes', 'varz-builder' ), rows, rows.length > 1, 'sell' ) );

		//structure
		if ( el.hasAttribute( 'data-vz-icon' ) ) {
			panel.append( iconSection( el ) );
		}
		if ( tag === 'a' || tag === 'button' ) {
			panel.append( buttonIconSection( el ) );
		}
		// overlay selected: one-click looks (then fine-tune in Background / Effects - per breakpoint)
		if ( el.hasAttribute( 'data-vz-overlay' ) ) {
			var looks = {
				dark: __( 'Dark', 'varz-builder' ),
				shade: __( 'Soft shade', 'varz-builder' ),
				light: __( 'Light', 'varz-builder' ),
				gradient: __( 'Gradient', 'varz-builder' ),
				accent: __( 'Accent tint', 'varz-builder' ),
				clear: __( 'No color', 'varz-builder' ),
			};
			var filterNames = {
				'': __( 'None', 'varz-builder' ),
				blur: __( 'Blur', 'varz-builder' ),
				grayscale: __( 'Black & white', 'varz-builder' ),
				sepia: __( 'Sepia', 'varz-builder' ),
				saturate: __( 'Vivid colors', 'varz-builder' ),
				contrast: __( 'More contrast', 'varz-builder' ),
				brightness: __( 'Brighter / darker', 'varz-builder' ),
				'hue-rotate': __( 'Shift colors', 'varz-builder' ),
			};
			var filter = overlayFilter( el );
			var strength = OVERLAY.filters[ filter.kind ] ? h( 'input', { type: 'range', min: '0', max: '100', step: '5', value: String( filter.strength ), 'aria-label': __( 'Filter strength', 'varz-builder' ), style: 'width:100%;', oninput: function ( e ) {
				setDeclaration( el, '--bfil', OVERLAY.filters[ filter.kind ].css( parseInt( e.target.value, 10 ) ) );
			}, onchange: function () {
				commit();
			} } ) : null;
			panel.append( section( __( 'Overlay', 'varz-builder' ), [
				h( 'p', { class: 'vzb-help' }, __( 'Start from a look and a filter, then fine-tune them in Background (color, gradient) and Effects (opacity, blend mode, backdrop filter) - per breakpoint like any style.', 'varz-builder' ) ),
				h( 'div', { class: 'vzb-btns' }, Object.keys( looks ).map( function ( k ) {
					return h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
						// a new look keeps the filter
						var keep = filter.kind ? SA.parse( el.getAttribute( 'style' ) ).filter( function ( d ) {
							return d.name === '--bfil';
						} ) : [];
						el.setAttribute( 'style', OVERLAY.base + OVERLAY.presets[ k ] + keep.map( function ( d ) {
							return d.name + ':' + d.value + ';';
						} ).join( '' ) );
						commit();
						renderPanels();
					} }, looks[ k ] );
				} ) ),
				h( 'p', { class: 'vzb-help' }, __( 'Filter - changes the background behind the overlay:', 'varz-builder' ) ),
				h( 'div', { class: 'vzb-btns' }, Object.keys( filterNames ).map( function ( k ) {
					return h( 'button', { type: 'button', class: 'vzb-btn', 'aria-pressed': filter.kind === k ? 'true' : 'false', onclick: function () {
						setDeclaration( el, '--bfil', k ? OVERLAY.filters[ k ].css( OVERLAY.filters[ k ].def ) : '' );
						commit();
						renderPanels();
					} }, filterNames[ k ] );
				} ) ),
				strength,
			], true, 'blur-on' ) );
		}

		panel.append( section( __( 'Structure', 'varz-builder' ), [ h( 'div', { class: 'vzb-btns' }, [
			h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				runAction( 'wrap' );
			} }, __( 'Wrap in div', 'varz-builder' ) ),
			h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				runAction( 'unwrap' );
			} }, __( 'Unwrap', 'varz-builder' ) ),
			isVoid( el ) || el.hasAttribute( 'data-vz-overlay' ) ? null : h( 'button', { type: 'button', class: 'vzb-btn', title: __( 'A layer between the background and the content: color, gradient, opacity, blend mode, backdrop filters', 'varz-builder' ), onclick: function () {
				runAction( 'overlay' );
			} }, overlayOf( el ) ? __( 'Select overlay', 'varz-builder' ) : __( 'Add overlay', 'varz-builder' ) ),
			h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				editHtml( el );
			} }, __( 'Edit HTML', 'varz-builder' ) ),
			h( 'button', { type: 'button', class: 'vzb-btn', onclick: function () {
				saveTemplate( el );
			} }, __( 'Save as template', 'varz-builder' ) ),
			h( 'button', { type: 'button', class: 'vzb-btn vzb-btn-danger', onclick: function () {
				runAction( 'delete' );
			} }, __( 'Delete', 'varz-builder' ) ),
		] ) ] ) );
	}

	/* Navigator */

	function scheduleTree() {
		clearTimeout( S.treeTimer );
		S.treeTimer = setTimeout( renderTree, 150 );
	}

	function nodeText( el ) {
		var t = '';
		el.childNodes.forEach( function ( n ) {
			if ( n.nodeType === 3 ) {
				t += n.textContent;
			}
		} );
		t = t.trim().replace( /\s+/g, ' ' );
		return t.length > 28 ? t.slice( 0, 28 ) + '…' : t;
	}

	function renderTree() {
		if ( ! S.root ) {
			return;
		}
		var panel = $( '#vzb-panel-tree' );
		var scroll = panel.scrollTop;
		panel.textContent = '';
		S.treeRows = new Map();
		if ( ! S.root.children.length ) {
			panel.append( emptyHint( __( 'The page is empty. Add elements from the Add tab.', 'varz-builder' ) ) );
			return;
		}
		var list = h( 'div', { class: 'vzb-tree', role: 'tree' } );

		( function walk( parent, depth ) {
			Array.prototype.forEach.call( parent.children, function ( el ) {
				if ( el.matches( PREVIEW ) ) {
					return; // a dynamic element's preview: not part of the page
				}
				var hasKids = el.children.length && el.localName !== 'svg';
				var collapsed = S.collapsed.has( el );
				var row = h( 'div', {
					class: 'vzb-tree-row',
					role: 'treeitem',
					draggable: 'true',
					ondragstart: function ( e ) {
						S.drag = { el: el };
						e.dataTransfer.effectAllowed = 'move';
						e.dataTransfer.setData( 'text/plain', '' );
					},
					ondragover: function ( e ) {
						var drop = treeDrop( e, el, row );
						row.classList.remove( 'is-drop-before', 'is-drop-after', 'is-drop-inside' );
						if ( drop ) {
							e.preventDefault();
							row.classList.add( 'is-drop-' + drop );
						}
					},
					ondragleave: function () {
						row.classList.remove( 'is-drop-before', 'is-drop-after', 'is-drop-inside' );
					},
					ondrop: function ( e ) {
						var drop = treeDrop( e, el, row );
						var drag = S.drag;
						endDrag();
						if ( ! drop || ! drag ) {
							return;
						}
						e.preventDefault();
						if ( drag.el ) {
							placeNodes( [ drag.el ], el, drop );
							select( drag.el );
							commit();
						} else if ( drag.item ) {
							insertItem( drag.item, el, drop );
						}
					},
					oncontextmenu: function ( e ) {
						e.preventDefault();
						if ( el !== S.selected ) {
							select( el );
						}
						elementMenu( e.clientX, e.clientY );
					},
					style: 'padding-left:' + ( depth * 12 + 4 ) + 'px',
					onclick: function ( e ) {
						if ( e.metaKey || e.ctrlKey ) {
							return toggleMulti( el );
						}
						select( el );
						el.scrollIntoView( { block: 'nearest', behavior: 'smooth' } );
					},
					onmouseenter: function () {
						S.hovered = el;
					},
					onmouseleave: function () {
						S.hovered = null;
					},
				}, [
					h( 'button', { type: 'button', class: 'vzb-tree-caret', tabindex: '-1', disabled: ! hasKids, 'aria-label': collapsed ? __( 'Expand', 'varz-builder' ) : __( 'Collapse', 'varz-builder' ), onclick: function ( e ) {
						e.stopPropagation();
						if ( collapsed ) {
							S.collapsed.delete( el );
						} else {
							S.collapsed.add( el );
						}
						renderTree();
					} }, hasKids ? VZB.icon( 'chevron', collapsed ? 'is-collapsed' : '' ) : '' ),
					h( 'code', null, label( el ) ),
					h( 'span', { class: 'vzb-tree-text' }, nodeText( el ) ),
				] );
				S.treeRows.set( el, row );
				list.append( row );
				if ( hasKids && ! collapsed ) {
					walk( el, depth + 1 );
				}
			} );
		}( S.root, 0 ) );

		panel.append( list );
		panel.scrollTop = scroll;
		highlightTreeSelected();
	}

	/** Navigator drop position: top / bottom third = before / after, middle = inside (containers) */
	function treeDrop( e, el, row ) {
		if ( ! S.drag || ( S.drag.el && ( S.drag.el === el || S.drag.el.contains( el ) ) ) ) {
			return null;
		}
		var r = row.getBoundingClientRect();
		var rel = ( e.clientY - r.top ) / r.height;
		if ( isContainer( el ) && ! isVoid( el ) && rel > 0.3 && rel < 0.7 ) {
			return 'inside';
		}
		return rel < 0.5 ? 'before' : 'after';
	}

	function highlightTreeSelected() {
		S.treeRows.forEach( function ( row, el ) {
			row.classList.toggle( 'is-selected', el === S.selected );
			row.classList.toggle( 'is-multi', S.multi.has( el ) );
		} );
		var row = S.selected && S.treeRows.get( S.selected );
		if ( row && S.tab === 'tree' ) {
			row.scrollIntoView( { block: 'nearest' } );
		}
	}

	function highlightTreeHover() {
		S.treeRows.forEach( function ( row, el ) {
			row.classList.toggle( 'is-hovered', el === S.hovered );
		} );
	}

	/* ---------- dialogs & media ---------- */

	/**
	 * Modal dialog, same anatomy as the VARZ demo modal: header with close button, scrollable body,
	 * footer with Cancel + primary action. Native <dialog>: focus trap, Esc, top layer.
	 * Resolves true when the primary action was used (Enter in a text field submits it too).
	 */
	function modal( opts ) {
		return new Promise( function ( resolve ) {
			var dlg;
			function close() {
				dlg.close( 'cancel' );
			}
			var foot = [];
			if ( opts.cancel !== false ) {
				foot.push( h( 'button', { type: 'button', class: 'vzb-dialog-cancel', onclick: close }, opts.cancel || __( 'Cancel', 'varz-builder' ) ) );
			}
			if ( opts.ok ) {
				foot.push( h( 'button', { value: 'ok', class: 'vzb-dialog-ok' }, opts.ok ) );
			}
			dlg = h( 'dialog', { class: 'vzb-dialog' + ( opts.size ? ' vzb-dialog-' + opts.size : '' ), 'aria-labelledby': 'vzb-dialog-title' }, [
				h( 'form', { method: 'dialog' }, [
					h( 'div', { class: 'vzb-dialog-head' }, [
						h( 'h5', { id: 'vzb-dialog-title' }, opts.title ),
						h( 'button', { type: 'button', class: 'vzb-dialog-x', 'aria-label': __( 'Close', 'varz-builder' ), onclick: close }, VZB.icon( 'close' ) ),
					] ),
					h( 'div', { class: 'vzb-dialog-body' }, opts.body ),
					h( 'div', { class: 'vzb-dialog-foot' }, foot ),
				] ),
			] );
			//click on the blurred overlay closes, like the demo modal
			dlg.addEventListener( 'click', function ( e ) {
				if ( e.target === dlg ) {
					close();
				}
			} );
			dlg.addEventListener( 'close', function () {
				resolve( dlg.returnValue === 'ok' );
				dlg.remove();
			} );
			d.body.append( dlg );
			dlg.showModal();
			if ( opts.focus ) {
				opts.focus.focus();
				if ( opts.focus.localName === 'input' ) {
					opts.focus.select();
				} else {
					opts.focus.setSelectionRange( 0, 0 );
					opts.focus.scrollTop = 0;
				}
			}
		} );
	}

	function askHtml( title, value, okLabel ) {
		var ta = h( 'textarea', { class: 'vzb-code', rows: '16', spellcheck: 'false', 'aria-label': 'HTML' } );
		ta.value = value || '';
		return modal( { title: title, body: ta, ok: okLabel || __( 'OK', 'varz-builder' ), size: 'lg', focus: ta } ).then( function ( ok ) {
			return ok ? ta.value : null;
		} );
	}

	/** Markdown -> page elements (one box holding them), converted once: the page stays plain HTML */
	function askMarkdown() {
		var toc = h( 'input', { type: 'checkbox', checked: true } );
		var back = h( 'input', { type: 'checkbox', checked: true } );
		var ta = h( 'textarea', { class: 'vzb-code', rows: '16', spellcheck: 'false', id: 'vzb-ask-md', placeholder: '# ' + __( 'Heading', 'varz-builder' ) + '\n\n' + __( 'Some **bold** text and a [link](https://example.com).', 'varz-builder' ) + '\n\n- ' + __( 'List item', 'varz-builder' ) } );
		return modal( {
			title: __( 'Insert Markdown', 'varz-builder' ),
			body: [
				h( 'label', { class: 'vzb-dialog-label', for: 'vzb-ask-md' }, __( 'Paste Markdown: headings, lists, links, images, tables, quotes and code blocks become page elements you can edit and style. HTML in the text is shown as text.', 'varz-builder' ) ),
				ta,
				h( 'label', { class: 'vzb-check' }, [ toc, ' ' + __( 'Table of contents from the headings (a [TOC] line places it)', 'varz-builder' ) ] ),
				h( 'label', { class: 'vzb-check' }, [ back, ' ' + __( 'A link back to the contents by every section heading', 'varz-builder' ) ] ),
			],
			ok: __( 'Insert', 'varz-builder' ),
			size: 'lg',
			focus: ta,
		} ).then( function ( ok ) {
			var html = ok && ta.value.trim() ? VZB.markdown( ta.value, { toc: toc.checked, back: back.checked, label: __( 'Contents', 'varz-builder' ), backLabel: __( 'Back to contents', 'varz-builder' ) } ) : '';
			return html ? '<div>' + html + '</div>' : null;
		} );
	}

	function askText( title, fieldLabel, value ) {
		var input = h( 'input', { type: 'text', class: 'vzb-search', id: 'vzb-ask-text', value: value || '', required: true } );
		return modal( {
			title: title,
			body: [ h( 'label', { class: 'vzb-dialog-label', for: 'vzb-ask-text' }, fieldLabel ), input ],
			ok: __( 'Save', 'varz-builder' ),
			focus: input,
		} ).then( function ( ok ) {
			return ok ? input.value.trim() : null;
		} );
	}

	/** A readable default name for a template: its first heading, otherwise the tag label */
	function templateName( el ) {
		var heading = el.matches( 'h1,h2,h3,h4,h5,h6' ) ? el : el.querySelector( 'h1,h2,h3,h4,h5,h6' );
		var text = heading ? heading.textContent.trim().replace( /\s+/g, ' ' ) : '';
		return text ? text.slice( 0, 40 ) : label( el );
	}

	/**
	 * Popup menu. items: { label, hint, run, disabled } | { header } | { sep: true } | { row: [ items ] }
	 */
	function openMenu( x, y, items ) {
		closeMenu();
		function button( it ) {
			return h( 'button', { type: 'button', role: 'menuitem', title: it.title || null, disabled: !! it.disabled, onclick: function () {
				closeMenu();
				it.run();
			} }, [ it.icon ? VZB.icon( it.icon ) : null, h( 'span', null, it.label ), it.hint ? h( 'kbd', null, it.hint ) : null ] );
		}
		var menu = h( 'div', { class: 'vzb-menu', role: 'menu' }, items.filter( function ( it ) {
			return ! it.hidden;
		} ).map( function ( it ) {
			if ( it.sep ) {
				return h( 'hr' );
			}
			if ( it.row ) {
				return h( 'div', { class: 'vzb-menu-row' }, it.row.map( button ) );
			}
			if ( it.header ) {
				return h( 'div', { class: 'vzb-menu-h' }, it.header );
			}
			return button( it );
		} ) );
		d.body.append( menu );
		var r = menu.getBoundingClientRect();
		menu.style.left = Math.max( 4, Math.min( x, window.innerWidth - r.width - 4 ) ) + 'px';
		menu.style.top = Math.max( 4, Math.min( y, window.innerHeight - r.height - 4 ) ) + 'px';
		S.menu = menu;
		var first = menu.querySelector( 'button:not(:disabled)' );
		if ( first ) {
			first.focus();
		}
	}

	function closeMenu() {
		if ( S.menu ) {
			S.menu.remove();
			S.menu = null;
		}
	}

	/** Canvas point -> editor viewport point (canvas may be scaled) */
	function canvasPoint( e ) {
		var r = S.frame.getBoundingClientRect();
		var scale = r.width / S.frame.offsetWidth;
		return { x: r.left + e.clientX * scale, y: r.top + e.clientY * scale };
	}

	function elementMenu( x, y ) {
		var el = S.selected;
		var hasClip = !! getClipboard();
		var mod = /Mac/.test( navigator.platform ) ? '⌘' : 'Ctrl+';
		var items = [];
		if ( el ) {
			items.push(
				{ header: label( el ) + ( S.multi.size ? '  +' + S.multi.size : '' ) },
				{ icon: 'edit', label: __( 'Edit text', 'varz-builder' ), hint: 'Enter', disabled: isVoid( el ), run: function () {
					runAction( 'edit' );
				} },
				{ icon: 'code', label: __( 'Edit HTML', 'varz-builder' ), run: function () {
					runAction( 'edit-html' );
				} },
				{ icon: 'select-parent', label: __( 'Select parent', 'varz-builder' ), hint: 'Esc', disabled: el.parentElement === S.root, run: function () {
					runAction( 'parent' );
				} },
				{ sep: true },
				{ icon: 'copy', label: __( 'Copy', 'varz-builder' ), hint: mod + 'C', run: function () {
					runAction( 'copy' );
				} },
				{ icon: 'cut', label: __( 'Cut', 'varz-builder' ), hint: mod + 'X', run: function () {
					runAction( 'cut' );
				} },
				{ icon: 'duplicate', label: __( 'Duplicate', 'varz-builder' ), hint: mod + 'D', run: function () {
					runAction( 'duplicate' );
				} },
				{ header: __( 'Paste element', 'varz-builder' ) + '  ·  ' + sprintf( /* translators: 1: shortcut for paste after, 2: shortcut for paste inside */ __( '%1$s after, %2$s inside', 'varz-builder' ), mod + 'V', mod + '⇧V' ) }
			);
		}
		var noClip = ! hasClip;
		items.push( { row: [
			{ label: __( 'Before', 'varz-builder' ), disabled: noClip || ! el, run: function () {
				paste( 'before' );
			} },
			{ label: __( 'After', 'varz-builder' ), disabled: noClip || ! el, run: function () {
				paste( 'after' );
			} },
			{ label: __( 'In ↑', 'varz-builder' ), title: __( 'Inside, at the start', 'varz-builder' ), disabled: noClip || ! el || isVoid( el ), run: function () {
				paste( 'prepend' );
			} },
			{ label: __( 'In ↓', 'varz-builder' ), title: __( 'Inside, at the end', 'varz-builder' ), disabled: noClip || ! el || isVoid( el ), run: function () {
				paste( 'inside' );
			} },
		] }, { row: [
			{ label: __( 'Page start', 'varz-builder' ), disabled: noClip, run: function () {
				paste( 'page-start' );
			} },
			{ label: __( 'Page end', 'varz-builder' ), disabled: noClip, run: function () {
				paste( 'page-end' );
			} },
		] } );
		if ( el ) {
			items.push(
				{ header: __( 'Style', 'varz-builder' ) },
				{ icon: 'copy', label: __( 'Copy style', 'varz-builder' ), hint: mod + 'Alt+C', run: function () {
					runAction( 'copy-style' );
				} },
				{ icon: 'paste-style', label: S.multi.size ? sprintf( /* translators: %d: number of elements */ _n( 'Paste style to %d element', 'Paste style to %d elements', S.multi.size + 1, 'varz-builder' ), S.multi.size + 1 ) : __( 'Paste style', 'varz-builder' ), hint: mod + 'Alt+V', disabled: getStyleClipboard() === null, run: function () {
					runAction( 'paste-style' );
				} },
				{ sep: true },
				{ icon: 'wrap', label: __( 'Wrap in div', 'varz-builder' ), run: function () {
					runAction( 'wrap' );
				} },
				{ icon: 'blur-on', label: overlayOf( el ) ? __( 'Select overlay', 'varz-builder' ) : __( 'Add overlay', 'varz-builder' ), disabled: isVoid( el ) || el.hasAttribute( 'data-vz-overlay' ), run: function () {
					runAction( 'overlay' );
				} },
				{ icon: 'layers-clear', label: __( 'Unwrap', 'varz-builder' ), run: function () {
					runAction( 'unwrap' );
				} },
				{ icon: 'bookmark-add', label: __( 'Save as template', 'varz-builder' ), run: function () {
					runAction( 'save-template' );
				} },
				{ sep: true },
				{ icon: 'delete', label: S.multi.size ? sprintf( /* translators: %d: number of elements */ _n( 'Delete %d element', 'Delete %d elements', S.multi.size + 1, 'varz-builder' ), S.multi.size + 1 ) : __( 'Delete', 'varz-builder' ), hint: 'Del', run: function () {
					runAction( 'delete' );
				} }
			);
		}
		openMenu( x, y, items );
	}

	/** the page as a standalone HTML file: framework, design tokens, fonts, global styles, the components it uses */
	function pageHtmlDocument() {
		var g = VZB.global;
		var fonts = g.fontsUrl();
		var html = S.history[ S.hIndex ].html;
		var scripts = '<script src="' + cfg.varzJs + '"></script>\n';
		var styles = '';
		var inline = function ( code ) {
			return code ? '<script>' + code + '</script>\n' : '';
		};
		// the scripts and styles of the components the page uses (the same list the site loads them by)
		( cfg.exportAssets || [] ).forEach( function ( a ) {
			if ( new RegExp( a.marker + '(?![\\w-])' ).test( html ) ) {
				a.scripts.forEach( function ( js ) {
					scripts += inline( js.before ) + '<script src="' + js.src + '"></script>\n' + inline( js.after );
				} );
				a.styles.forEach( function ( href ) {
					styles += '<link rel="stylesheet" href="' + href + '">\n';
				} );
			}
		} );
		// WordPress-only parts: they need the site (a note for whoever opens the file)
		var needsWp = /data-varz-(posts|form|toc|breadcrumbs|share|follow)\b/.test( html ) ? '<!-- ' + __( 'Exported from VARZ Builder. Post lists, contact forms, tables of contents, breadcrumbs, share and follow links work only on the WordPress site.', 'varz-builder' ).replace( /--/g, '-' ) + ' -->\n' : '';
		return '<!doctype html>\n<html lang="' + ( d.documentElement.lang || 'en' ) + '">\n<head>\n<meta charset="UTF-8">\n' +
			'<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
			'<title>' + ( S.title || '' ).replace( /</g, '&lt;' ) + '</title>\n' + needsWp +
			'<link rel="stylesheet" href="' + cfg.varzCss + '">\n' +
			( cfg.tokensUrl ? '<link rel="stylesheet" href="' + cfg.tokensUrl + '">\n' : '' ) +
			( fonts ? '<link rel="stylesheet" href="' + fonts + '">\n' : '' ) +
			styles +
			( g.compile() ? '<style>' + g.compile() + '</style>\n' : '' ) +
			'</head>\n<body style="--bgc:var(--vz-c-bg);--c:var(--vz-c-font);">\n' + html + '\n' + scripts + '</body>\n</html>\n';
	}

	function moreMenu() {
		var btn = $( '[data-cmd="more"]' ).getBoundingClientRect();
		// standalone: its own items first (new page, open a file ... - cfg.menu, run with VZB.editor)
		var extra = ( cfg.menu || [] ).concat( cfg.menu && cfg.menu.length ? [ { sep: true } ] : [] );
		openMenu( btn.right - 220, btn.bottom + 4, extra.concat( [
			{ icon: 'download', label: __( 'Download page HTML', 'varz-builder' ), run: function () {
				flushCommit();
				var a = h( 'a', { href: URL.createObjectURL( new Blob( [ pageHtmlDocument() ], { type: 'text/html' } ) ), download: ( S.title || 'page' ).toLowerCase().replace( /[^a-z0-9]+/g, '-' ) + '.html' } );
				a.click();
				setTimeout( function () {
					URL.revokeObjectURL( a.href );
				}, 1000 );
			} },
			{ icon: 'copy', label: __( 'Copy page HTML', 'varz-builder' ), run: function () {
				flushCommit();
				navigator.clipboard.writeText( S.history[ S.hIndex ].html ).then( function () {
					toast( __( 'Page HTML copied', 'varz-builder' ) );
				} );
			} },
			{ icon: 'history', label: __( 'Revisions', 'varz-builder' ), title: __( 'Compare and restore saved versions (WordPress revisions)', 'varz-builder' ), hidden: cfg.blockMode || cfg.standalone, disabled: ! cfg.revisionsUrl, run: function () {
				window.location.href = cfg.revisionsUrl;
			} },
			{ icon: 'edit-document', label: __( 'Edit in WordPress editor', 'varz-builder' ), hidden: cfg.blockMode || cfg.standalone, disabled: ! cfg.editUrl, run: function () {
				window.location.href = cfg.editUrl;
			} },
			{ sep: true },
			{ icon: 'keyboard', label: __( 'Keyboard shortcuts', 'varz-builder' ), run: showShortcuts },
		] ) );
	}

	function showShortcuts() {
		var mod = /Mac/.test( navigator.platform ) ? '⌘' : 'Ctrl+';
		var rows = [
			[ mod + 'S', __( 'Save', 'varz-builder' ) ], [ mod + 'Z / ' + mod + '⇧Z', __( 'Undo / Redo', 'varz-builder' ) ], [ __( 'Enter / double click', 'varz-builder' ), __( 'Edit text', 'varz-builder' ) ],
			[ 'Esc', __( 'Select parent', 'varz-builder' ) ], [ 'Del', __( 'Delete', 'varz-builder' ) ], [ mod + 'D', __( 'Duplicate', 'varz-builder' ) ], [ mod + 'C / ' + mod + 'X', __( 'Copy / Cut element', 'varz-builder' ) ],
			[ mod + 'V / ' + mod + '⇧V', __( 'Paste after / inside', 'varz-builder' ) ], [ mod + 'Alt+C / V', __( 'Copy / Paste style', 'varz-builder' ) ],
			[ mod + 'click', __( 'Add element to selection (paste style, delete)', 'varz-builder' ) ], [ __( 'Right click', 'varz-builder' ), __( 'Element menu', 'varz-builder' ) ], [ 'P', __( 'Preview mode', 'varz-builder' ) ],
		];
		modal( {
			title: __( 'Keyboard shortcuts', 'varz-builder' ),
			body: h( 'table', { class: 'vzb-keys' }, rows.map( function ( r ) {
				return h( 'tr', null, [ h( 'td', null, h( 'kbd', null, r[ 0 ] ) ), h( 'td', null, r[ 1 ] ) ] );
			} ) ),
			cancel: __( 'Close', 'varz-builder' ),
		} );
	}

	/** an <img> gets a Media Library image: new src (srcset/sizes dropped), its alt if it has none */
	function replaceImage( el ) {
		pickMedia( function ( url, att ) {
			el.setAttribute( 'src', url );
			el.removeAttribute( 'srcset' );
			el.removeAttribute( 'sizes' );
			if ( att.alt && ! el.getAttribute( 'alt' ) ) {
				el.setAttribute( 'alt', att.alt );
			}
			commit();
			renderPanels();
		} );
	}

	function pickMedia( done ) {
		var frame = wp.media( { title: __( 'Select image', 'varz-builder' ), library: { type: 'image' }, multiple: false } );
		frame.on( 'select', function () {
			var att = frame.state().get( 'selection' ).first().toJSON();
			done( att.url, att );
		} );
		frame.open();
	}

	/* ---------- boot ---------- */

	function init() {
		//3-breakpoint framework variant (varz-slim.css): hide breakpoints it does not have
		var allowed = cfg.breakpoints || [];
		for ( var i = P.breakpoints.length - 1; i >= 0; i-- ) {
			if ( P.breakpoints[ i ].key && allowed.indexOf( P.breakpoints[ i ].key ) < 0 ) {
				P.breakpoints.splice( i, 1 );
			}
		}
		// desktop starts above the widest breakpoint left (slim: X ≤ 1199px -> ≥ 1200px)
		if ( P.breakpoints[ 1 ] ) {
			P.breakpoints[ 0 ].hint = '≥ ' + ( parseInt( P.breakpoints[ 1 ].hint.replace( /^\D+/, '' ), 10 ) + 1 ) + 'px';
		}
		VZB.global.init( {
			h: h,
			doc: function () {
				return S.doc;
			},
			bp: function () {
				return S.bp;
			},
			toast: toast,
			openGroups: S.openGroups,
			onChange: function () {
				updateTopbar();
				rebuildDatalists();
			},
		} );
		buildDatalists();
		hydrateIcons();
		initTopbar();
		initTabs();
		renderAdd();
		renderPanels();
		if ( cfg.blockMode ) {
			initBlockMode();
		}
		loadCanvas();
		layoutFrame();

		window.addEventListener( 'resize', debounce( layoutFrame, 100 ) );
		// the stage changes size without a window resize too (the folded panel on phones): the canvas follows
		if ( window.ResizeObserver ) {
			new window.ResizeObserver( debounce( layoutFrame, 50 ) ).observe( $( '#vzb-stage' ) );
		}
		d.addEventListener( 'keydown', function ( e ) {
			onKey( e, false );
		} );
		d.addEventListener( 'dragend', endDrag );
		d.addEventListener( 'mousedown', function ( e ) {
			if ( S.menu && ! S.menu.contains( e.target ) ) {
				closeMenu();
			}
		} );
		window.addEventListener( 'blur', function () {
			//clicks inside the canvas iframe blur the editor window
			setTimeout( function () {
				if ( S.menu && d.activeElement === S.frame ) {
					closeMenu();
				}
			} );
		} );
		window.addEventListener( 'beforeunload', function ( e ) {
			flushCommit();
			// block mode: closing goes through closeBlock(), which asks about unapplied changes
			if ( ! cfg.blockMode && isDirty() ) {
				e.preventDefault();
				e.returnValue = '';
			}
		} );
	}

	/**
	 * For the standalone page (standalone/standalone.js): the page markup and title, replacing the page,
	 * the toast and modal of the editor.
	 */
	VZB.editor = {
		html: function () {
			flushCommit();
			return S.history.length ? S.history[ S.hIndex ].html : '';
		},
		title: function () {
			return S.title || '';
		},
		documentHtml: function () {
			flushCommit();
			return pageHtmlDocument();
		},
		/** a new page: markup and title, nothing to undo; unsaved: Save is on (it replaces what was saved) */
		load: function ( html, title, unsaved ) {
			select( null );
			S.root.innerHTML = html || '';
			S.history = [ { html: snapshot(), path: null } ];
			S.hIndex = 0;
			S.savedHtml = unsaved ? null : S.history[ 0 ].html;
			S.title = title || '';
			S.savedTitle = unsaved ? null : S.title;
			$( '#vzb-title' ).value = S.title;
			renderTree();
			renderPanels();
			updateTopbar();
		},
		isDirty: function () {
			return isDirty();
		},
		save: function () {
			return save();
		},
		toast: toast,
		modal: modal,
		h: h,
	};

	if ( d.readyState === 'loading' ) {
		d.addEventListener( 'DOMContentLoaded', init );
	} else {
		init();
	}
}() );
