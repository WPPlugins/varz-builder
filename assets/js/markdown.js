/**
 * Markdown to HTML for the builder's "Markdown" item: pasted text becomes ordinary page elements, so the
 * page stays plain HTML (nothing is parsed when the page is shown).
 *
 * Covers what documentation and AI-written text use: ATX and setext headings (with ids for anchor links),
 * paragraphs, emphasis, strikethrough, inline code, fenced code blocks, block quotes, nested and task lists,
 * tables (GFM, with column alignment), horizontal rules, links, images, autolinks and hard line breaks.
 * HTML inside the Markdown is shown as text, never run.
 *
 * VZB.markdown( text, { toc, label } ) -> HTML string (toc: a table of contents from the h2 / h3 headings;
 * a "[TOC]" line places it).
 */
( function () {
	'use strict';
	window.VZB = window.VZB || {};

	var FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)[^`]*$/;
	var HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*#*[ \t]*$/;
	var RULE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
	var QUOTE = /^ {0,3}> ?/;
	var ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])([ \t]+|$)(.*)$/;
	var TABLE_RULE = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

	function esc( s ) {
		return String( s ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );
	}

	/** a link / image address: web, mail, phone, anchors and relative paths - never javascript: and the like */
	function safeUrl( url ) {
		var plain = url.replace( /&amp;/g, '&' ).trim();
		if ( /^[a-z][a-z0-9+.-]*:/i.test( plain ) && ! /^(https?|mailto|tel):/i.test( plain ) ) {
			return '#';
		}
		return esc( plain );
	}

	function isBlank( line ) {
		return /^\s*$/.test( line );
	}

	function indentOf( line ) {
		var m = /^[ \t]*/.exec( line )[ 0 ];
		return m.replace( /\t/g, '    ' ).length;
	}

	/** removes up to n columns of indentation */
	function dedent( line, n ) {
		var i = 0;
		var col = 0;
		while ( i < line.length && col < n && ( line[ i ] === ' ' || line[ i ] === '\t' ) ) {
			col += line[ i ] === '\t' ? 4 : 1;
			i++;
		}
		return line.slice( i );
	}

	/* ---------- inline ---------- */

	function inline( text ) {
		var stash = [];
		function keep( html ) {
			stash.push( html );
			return '\u0000' + ( stash.length - 1 ) + '\u0000';
		}
		var s = text;
		// backslash escapes
		s = s.replace( /\\([\\`*_{}\[\]()#+\-.!|~<>])/g, function ( m, ch ) {
			return keep( esc( ch ) );
		} );
		// code spans
		s = s.replace( /(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, function ( m, ticks, code ) {
			var inner = code.replace( /\n/g, ' ' );
			if ( /^ .* $/.test( inner ) && inner.trim() ) {
				inner = inner.slice( 1, -1 );
			}
			return keep( '<code>' + esc( inner ) + '</code>' );
		} );
		// autolinks <https://...> <name@example.com>
		s = s.replace( /<((?:https?:\/\/|mailto:)[^\s<>]+|[^\s<>@]+@[^\s<>@]+\.[a-z]{2,})>/gi, function ( m, url ) {
			var href = url.indexOf( '@' ) > -1 && ! /^mailto:/i.test( url ) && ! /^https?:/i.test( url ) ? 'mailto:' + url : url;
			return keep( '<a href="' + safeUrl( href ) + '">' + esc( url.replace( /^mailto:/i, '' ) ) + '</a>' );
		} );
		s = esc( s );
		// images ![alt](src "title")
		s = s.replace( /!\[([^\]]*)\]\(\s*((?:[^\s()]|\([^\s()]*\))+)(?:\s+&quot;([^"]*?)&quot;)?\s*\)/g, function ( m, alt, src, title ) {
			return keep( '<img src="' + safeUrl( src ) + '" alt="' + alt + '"' + ( title ? ' title="' + title + '"' : '' ) + ' loading="lazy">' );
		} );
		// links [text](href "title") - the text keeps its own formatting
		s = s.replace( /\[((?:[^\[\]]|\[[^\[\]]*\])+)\]\(\s*((?:[^\s()]|\([^\s()]*\))*)(?:\s+&quot;([^"]*?)&quot;)?\s*\)/g, function ( m, label, href, title ) {
			return keep( '<a href="' + safeUrl( href ) + '"' + ( title ? ' title="' + title + '"' : '' ) + '>' ) + label + keep( '</a>' );
		} );
		// bare web addresses
		s = s.replace( /(^|[\s(])(https?:\/\/[^\s<\u0000]*[^\s<\u0000.,:;!?'")\]])/g, function ( m, before, url ) {
			return before + keep( '<a href="' + safeUrl( url ) + '">' + url + '</a>' );
		} );
		// strong, emphasis, strikethrough
		s = s.replace( /\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>' );
		s = s.replace( /(^|[^\w])__(?=\S)([\s\S]*?\S)__(?=[^\w]|$)/g, '$1<strong>$2</strong>' );
		s = s.replace( /\*(?=[^\s*])([\s\S]*?[^\s*])\*/g, '<em>$1</em>' );
		s = s.replace( /(^|[^\w])_(?=[^\s_])([\s\S]*?[^\s_])_(?=[^\w]|$)/g, '$1<em>$2</em>' );
		s = s.replace( /~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>' );
		// hard line breaks: two spaces or a backslash at the line end
		s = s.replace( /(?: {2,}|\\)\n/g, '<br>\n' );
		// the kept pieces back (they may hold other kept pieces)
		var guard = 0;
		while ( s.indexOf( '\u0000' ) > -1 && guard++ < 10 ) {
			s = s.replace( /\u0000(\d+)\u0000/g, function ( m, i ) {
				return stash[ +i ];
			} );
		}
		return s;
	}

	/* ---------- blocks ---------- */

	function slugger() {
		var used = {};
		return function ( html ) {
			var base = html.replace( /<[^>]*>/g, '' ).replace( /&[a-z#0-9]+;/gi, '' ).toLowerCase().trim()
				.replace( /[^\p{L}\p{N}\s-]/gu, '' ).replace( /[\s-]+/g, '-' ).replace( /^-|-$/g, '' ) || 'section';
			var slug = base;
			var n = 1;
			while ( used[ slug ] ) {
				slug = base + '-' + ++n;
			}
			used[ slug ] = true;
			return slug;
		};
	}

	function splitRow( line ) {
		var row = line.trim().replace( /^\|/, '' ).replace( /\|$/, '' );
		var cells = [];
		var cell = '';
		var code = false;
		for ( var i = 0; i < row.length; i++ ) {
			var ch = row[ i ];
			if ( ch === '\\' && row[ i + 1 ] === '|' ) {
				cell += '|';
				i++;
			} else if ( ch === '`' ) {
				code = ! code;
				cell += ch;
			} else if ( ch === '|' && ! code ) {
				cells.push( cell.trim() );
				cell = '';
			} else {
				cell += ch;
			}
		}
		cells.push( cell.trim() );
		return cells;
	}

	/** does this line start a block that ends a paragraph? */
	function interrupts( line ) {
		return FENCE.test( line ) || HEADING.test( line ) || RULE.test( line ) || QUOTE.test( line ) || /^ {0,3}([-*+]|1[.)])[ \t]+\S/.test( line );
	}

	function blocks( lines, slug ) {
		var out = [];
		var i = 0;
		var m;
		while ( i < lines.length ) {
			var line = lines[ i ];
			if ( isBlank( line ) ) {
				i++;
				continue;
			}
			// fenced code
			if ( ( m = FENCE.exec( line ) ) ) {
				var fence = m[ 1 ];
				var lang = m[ 2 ];
				var pad = indentOf( line );
				var code = [];
				i++;
				while ( i < lines.length && ! new RegExp( '^ {0,3}' + fence[ 0 ].replace( /[`~]/, '\\$&' ) + '{' + fence.length + ',}\\s*$' ).test( lines[ i ] ) ) {
					code.push( dedent( lines[ i ], pad ) );
					i++;
				}
				i++;
				out.push( '<pre><code' + ( lang ? ' class="language-' + esc( lang ) + '"' : '' ) + '>' + esc( code.join( '\n' ) ) + '</code></pre>' );
				continue;
			}
			// heading
			if ( ( m = HEADING.exec( line ) ) ) {
				var text = inline( m[ 2 ] || '' );
				out.push( '<h' + m[ 1 ].length + ' id="' + slug( text ) + '">' + text + '</h' + m[ 1 ].length + '>' );
				i++;
				continue;
			}
			// horizontal rule
			if ( RULE.test( line ) ) {
				out.push( '<hr>' );
				i++;
				continue;
			}
			// block quote: the quoted lines (and lazy continuation lines) as blocks of their own
			if ( QUOTE.test( line ) ) {
				var quoted = [];
				while ( i < lines.length && ( QUOTE.test( lines[ i ] ) || ( ! isBlank( lines[ i ] ) && quoted.length && ! isBlank( quoted[ quoted.length - 1 ] ) && ! interrupts( lines[ i ] ) ) ) ) {
					quoted.push( lines[ i ].replace( QUOTE, '' ) );
					i++;
				}
				out.push( '<blockquote>' + blocks( quoted, slug ) + '</blockquote>' );
				continue;
			}
			// list
			if ( ( m = ITEM.exec( line ) ) && ( m[ 4 ] || isBlank( lines[ i + 1 ] || '' ) === false ) ) {
				i = list( lines, i, out, slug );
				continue;
			}
			// table: a header row, a rule row, body rows
			if ( line.indexOf( '|' ) > -1 && i + 1 < lines.length && TABLE_RULE.test( lines[ i + 1 ] ) && lines[ i + 1 ].indexOf( '-' ) > -1 ) {
				var head = splitRow( line );
				var aligns = splitRow( lines[ i + 1 ] ).map( function ( c ) {
					var left = c.charAt( 0 ) === ':';
					var right = c.charAt( c.length - 1 ) === ':';
					return left && right ? 'center' : right ? 'right' : left ? 'left' : '';
				} );
				var cell = function ( tag, value, col ) {
					return '<' + tag + ( aligns[ col ] ? ' style="--ta:' + aligns[ col ] + ';"' : '' ) + '>' + inline( value || '' ) + '</' + tag + '>';
				};
				var table = '<thead><tr>' + head.map( function ( c, col ) {
					return cell( 'th', c, col );
				} ).join( '' ) + '</tr></thead>';
				var body = [];
				i += 2;
				while ( i < lines.length && ! isBlank( lines[ i ] ) && lines[ i ].indexOf( '|' ) > -1 ) {
					var cells = splitRow( lines[ i ] );
					body.push( '<tr>' + head.map( function ( c, col ) {
						return cell( 'td', cells[ col ], col );
					} ).join( '' ) + '</tr>' );
					i++;
				}
				// wide tables scroll sideways on phones instead of widening the page
				out.push( '<div style="--ox:auto;"><table>' + table + ( body.length ? '<tbody>' + body.join( '' ) + '</tbody>' : '' ) + '</table></div>' );
				continue;
			}
			// paragraph (or a setext heading)
			var para = [ line ];
			i++;
			while ( i < lines.length && ! isBlank( lines[ i ] ) && ! interrupts( lines[ i ] ) ) {
				if ( /^ {0,3}=+[ \t]*$/.test( lines[ i ] ) || /^ {0,3}-+[ \t]*$/.test( lines[ i ] ) ) {
					break;
				}
				para.push( lines[ i ] );
				i++;
			}
			var setext = i < lines.length && ( /^ {0,3}=+[ \t]*$/.test( lines[ i ] ) ? 1 : /^ {0,3}-+[ \t]*$/.test( lines[ i ] ) ? 2 : 0 );
			var content = inline( para.map( function ( l ) {
				return l.replace( /^[ \t]+/, '' );
			} ).join( '\n' ).replace( /[ \t]+$/, '' ) );
			if ( setext ) {
				out.push( '<h' + setext + ' id="' + slug( content ) + '">' + content + '</h' + setext + '>' );
				i++;
			} else {
				out.push( '<p>' + content + '</p>' );
			}
		}
		return out.join( '\n' );
	}

	/** a list from line i: its items (with their nested blocks); returns the next line index */
	function list( lines, i, out, slug ) {
		var first = ITEM.exec( lines[ i ] );
		var ordered = /\d/.test( first[ 2 ] );
		var marker = ordered ? first[ 2 ].slice( -1 ) : first[ 2 ];
		var start = ordered ? parseInt( first[ 2 ], 10 ) : 1;
		var items = [];
		var loose = false;
		var m;
		// an item of this list: the same kind of marker
		var same = function ( line ) {
			var x = ITEM.exec( line );
			return x && ( ordered ? /\d/.test( x[ 2 ] ) && x[ 2 ].slice( -1 ) === marker : x[ 2 ] === marker ) ? x : null;
		};
		while ( i < lines.length && ( m = same( lines[ i ] ) ) ) {
			// the item's content column: marker + its spaces (a blank item: marker + 1)
			var column = m[ 1 ].length + m[ 2 ].length + ( m[ 4 ] ? Math.min( m[ 3 ].replace( /\t/g, '    ' ).length, 4 ) : 1 );
			var body = [ m[ 4 ] ];
			i++;
			var blankBefore = false;
			while ( i < lines.length ) {
				var line = lines[ i ];
				if ( isBlank( line ) ) {
					// a blank line: the item goes on when the next line is indented to its content
					var next = i + 1 < lines.length ? lines[ i + 1 ] : '';
					if ( ! isBlank( next ) && indentOf( next ) >= column ) {
						body.push( '' );
						blankBefore = true;
						i++;
						continue;
					}
					if ( ! isBlank( next ) && same( next ) && indentOf( next ) < column ) {
						loose = true;
					}
					break;
				}
				if ( indentOf( line ) >= column ) {
					body.push( dedent( line, column ) );
					i++;
					continue;
				}
				// lazy continuation of the item's paragraph
				if ( ! blankBefore && ! ITEM.test( line ) && ! interrupts( line ) && ! isBlank( body[ body.length - 1 ] ) ) {
					body.push( line.trim() );
					i++;
					continue;
				}
				break;
			}
			if ( blankBefore ) {
				loose = true;
			}
			items.push( body );
			// a blank line between items
			if ( i < lines.length && isBlank( lines[ i ] ) ) {
				i++;
			}
		}
		var html = items.map( function ( body ) {
			var task = /^\[([ xX])\][ \t]+/.exec( body[ 0 ] );
			var check = '';
			if ( task ) {
				body[ 0 ] = body[ 0 ].slice( task[ 0 ].length );
				check = '<input type="checkbox" disabled' + ( task[ 1 ] === ' ' ? '' : ' checked' ) + '> ';
			}
			var inner = blocks( body, slug );
			// a tight list: the item's first paragraph without <p>
			if ( ! loose ) {
				inner = inner.replace( /^<p>([\s\S]*?)<\/p>/, '$1' );
			}
			return '<li' + ( task ? ' style="--lst:none;"' : '' ) + '>' + check + inner + '</li>';
		} ).join( '\n' );
		out.push( ordered ? '<ol' + ( start !== 1 ? ' start="' + start + '"' : '' ) + '>\n' + html + '\n</ol>' : '<ul>\n' + html + '\n</ul>' );
		return i;
	}

	/**
	 * Table of contents: the h2 headings with their h3 below them, as links to their anchors - a box like the
	 * contents of the varz.dev home page.
	 */
	function contents( html, label, id ) {
		var items = [];
		html.replace( /<h([23]) id="([^"]+)">([\s\S]*?)<\/h\1>/g, function ( m, level, id, inner ) {
			var link = '<a href="#' + id + '" style="--hov-td:none;">' + inner.replace( /<\/?a\b[^>]*>/g, '' ) + '</a>';
			if ( level === '2' || ! items.length ) {
				items.push( { link: link, subs: [] } );
			} else {
				items[ items.length - 1 ].subs.push( link );
			}
			return m;
		} );
		if ( items.length < 2 ) {
			return '';
		}
		return '<nav id="' + id + '" aria-label="' + esc( label ) + '" style="--p:20px 28px;--bgc:var(--vz-c-light);--bw:1px;--bs:solid;--bc:var(--vz-c-border);--br:8px;--mbe:2em;">'
			+ '<p style="--fw:600;--mbe:.5em;">' + esc( label ) + '</p><ol style="--m:0;">'
			+ items.map( function ( item ) {
				return '<li>' + item.link + ( item.subs.length ? '<ul>' + item.subs.map( function ( sub ) {
					return '<li>' + sub + '</li>';
				} ).join( '' ) + '</ul>' : '' ) + '</li>';
			} ).join( '' )
			+ '</ol></nav>';
	}

	/**
	 * "Back to contents" links: each h2 gets a small link to the contents box at its end (a flex row like the
	 * varz.dev home page) - added after the contents are built, so the box lists the bare headings.
	 */
	function backLinks( html, id, label, name ) {
		return html.replace( /<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g, function ( m, hid, inner ) {
			return '<h2 id="' + hid + '" style="--d:flex;--flw:wrap;--jc:space-between;--ai:baseline;--g:4px 16px;">'
				+ '<span>' + inner + '</span>'
				+ '<a href="#' + id + '" aria-label="' + esc( name ) + '" style="--fs:14px;--fw:500;--ws:nowrap;--td:none;--c:var(--vz-c-muted);--hov-c:var(--vz-c-accent);">&uarr; ' + esc( label ) + '</a></h2>';
		} );
	}

	/**
	 * @param {string} text Markdown.
	 * @param {Object} [opts] toc: a table of contents at the top (below a first h1); label: its title;
	 *                        back: a link back to it by every h2 (default true). A "[TOC]" line places the contents.
	 */
	window.VZB.markdown = function ( text, opts ) {
		opts = opts || {};
		var lines = String( text || '' ).replace( /\r\n?/g, '\n' ).replace( /\u0000/g, '' ).split( '\n' );
		var slug = slugger();
		var html = blocks( lines, slug );
		var marker = /<p>\[TOC\]<\/p>/i;
		if ( marker.test( html ) || opts.toc ) {
			var label = opts.label || 'Contents';
			var tocId = slug( esc( label ) );
			var toc = contents( html, label, tocId );
			if ( toc && false !== opts.back ) {
				html = backLinks( html, tocId, label, opts.backLabel || label );
			}
			if ( marker.test( html ) ) {
				html = html.replace( marker, toc );
			} else if ( toc ) {
				var h1 = /^<h1 [^>]*>[\s\S]*?<\/h1>\n?/.exec( html );
				html = h1 ? h1[ 0 ] + toc + '\n' + html.slice( h1[ 0 ].length ) : toc + '\n' + html;
			}
		}
		return html;
	};
}() );
