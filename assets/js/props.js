/**
 * VARZ framework properties map (mirrors varz.css).
 *
 * --{key}            base value
 * --{key}-{bp}       responsive value, desktop-first (max-width), every base key supports g/x/l/m/s
 *                    except the single props (scroll-snap-stop, list-style ... - one value for all widths)
 * --{state}-{key}    state value (not responsive), only keys listed in the state group
 */
window.VZB = window.VZB || {};

VZB.props = ( function () {
	// translations: wp-i18n, text domain varz-builder (wp_set_script_translations)
	var __ = window.wp && wp.i18n ? wp.i18n.__ : function ( text ) {
		return text;
	};
	var globals = [ 'inherit', 'initial', 'unset', 'revert' ];
	var o = {
		auto: [ 'auto', '0', '100%', 'fit-content', 'min-content', 'max-content' ],
		space: [ '0', '4px', '8px', '16px', '24px', '40px', '60px', '80px', 'auto', '0 auto' ],
		d: [ 'block', 'inline', 'inline-block', 'flex', 'inline-flex', 'grid', 'inline-grid', 'contents', 'none' ],
		pos: [ 'static', 'relative', 'absolute', 'fixed', 'sticky' ],
		v: [ 'visible', 'hidden', 'collapse' ],
		f: [ 'left', 'right', 'none', 'inline-start', 'inline-end' ],
		of: [ 'visible', 'hidden', 'clip', 'scroll', 'auto' ],
		ta: [ 'left', 'right', 'center', 'justify', 'start', 'end' ],
		tt: [ 'none', 'capitalize', 'uppercase', 'lowercase' ],
		td: [ 'none', 'underline', 'overline', 'line-through' ],
		fst: [ 'normal', 'italic' ],
		fw: [ 'normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900' ],
		ff: [ 'inherit', 'system-ui, sans-serif', 'Georgia, serif', 'monospace' ],
		ws: [ 'normal', 'nowrap', 'pre', 'pre-wrap', 'pre-line', 'break-spaces' ],
		wb: [ 'normal', 'break-all', 'keep-all', 'break-word' ],
		ow: [ 'normal', 'anywhere', 'break-word' ],
		to: [ 'clip', 'ellipsis' ],
		dir: [ 'ltr', 'rtl' ],
		wm: [ 'horizontal-tb', 'vertical-rl', 'vertical-lr', 'sideways-rl', 'sideways-lr' ],
		tor: [ 'mixed', 'upright', 'sideways' ],
		fld: [ 'row', 'row-reverse', 'column', 'column-reverse' ],
		flw: [ 'nowrap', 'wrap', 'wrap-reverse' ],
		jc: [ 'normal', 'start', 'center', 'end', 'flex-start', 'flex-end', 'space-between', 'space-around', 'space-evenly', 'stretch' ],
		ji: [ 'normal', 'stretch', 'start', 'center', 'end', 'baseline' ],
		ai: [ 'normal', 'stretch', 'start', 'center', 'end', 'flex-start', 'flex-end', 'baseline' ],
		ac: [ 'normal', 'start', 'center', 'end', 'space-between', 'space-around', 'space-evenly', 'stretch' ],
		as: [ 'auto', 'normal', 'stretch', 'start', 'center', 'end', 'flex-start', 'flex-end', 'baseline' ],
		gtc: [ '1fr 1fr', '1fr 1fr 1fr', '1fr 1fr 1fr 1fr', 'repeat(auto-fit, minmax(240px, 1fr))', '1fr 2fr', '2fr 1fr', '1fr' ],
		bs: [ 'none', 'solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'inset', 'outset', 'hidden' ],
		bgs: [ 'auto', 'cover', 'contain' ],
		bgr: [ 'repeat', 'no-repeat', 'repeat-x', 'repeat-y', 'space', 'round' ],
		bgp: [ 'center', 'top', 'bottom', 'left', 'right', 'center top' ],
		bga: [ 'scroll', 'fixed', 'local' ],
		bgcl: [ 'border-box', 'padding-box', 'content-box', 'text' ],
		blend: [ 'normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'difference', 'exclusion', 'luminosity' ],
		tf: [ 'none', 'translateX(0)', 'translateY(-4px)', 'scale(1.05)', 'rotate(45deg)' ],
		tr: [ 'none', 'all .2s ease', 'all .3s ease', 'opacity .2s', 'transform .2s' ],
		fil: [ 'none', 'blur(4px)', 'grayscale(1)', 'brightness(.8)', 'drop-shadow(0 4px 8px rgba(0,0,0,.2))' ],
		cur: [ 'auto', 'default', 'pointer', 'text', 'move', 'grab', 'not-allowed', 'help', 'zoom-in' ],
		pe: [ 'auto', 'none' ],
		obf: [ 'contain', 'cover', 'fill', 'none', 'scale-down' ],
		ar: [ 'auto', '1', '16/9', '4/3', '3/2', '1/1' ],
		bsh: [ 'none', '0 1px 3px rgba(0,0,0,.12)', '0 8px 24px rgba(0,0,0,.12)', 'inset 0 0 0 1px var(--vz-c-border)' ],
		mk: [ 'no-repeat', 'repeat' ],
		sst: [ 'none', 'x mandatory', 'x proximity', 'y mandatory', 'both mandatory' ],
		ssa: [ 'start', 'center', 'end', 'none' ],
		sss: [ 'normal', 'always' ],
		sbw: [ 'auto', 'thin', 'none' ],
		sbh: [ 'auto', 'smooth' ],
		osb: [ 'auto', 'contain', 'none' ],
		lst: [ 'none', 'disc', 'circle', 'square', 'decimal' ],
		olo: [ '0', '2px', '4px', '-2px' ],
		tca: [ 'auto', 'none', 'pan-x', 'pan-y', 'manipulation' ],
		us: [ 'auto', 'none', 'text', 'all' ],
		mco: [ 'add', 'subtract', 'intersect', 'exclude' ],
		lh: [ '1', '1.2', '1.4', '1.6', '1.8', 'normal' ],
	};

	// key: [ css property, options key | null, field type ]
	var groups = [
		{ id: 'spacing', icon: 'padding', title: __( 'Spacing', 'varz-builder' ), props: {
			m: [ 'margin', 'space' ], p: [ 'padding', 'space' ],
			mbs: [ 'margin-block-start', 'space' ], mbe: [ 'margin-block-end', 'space' ],
			mis: [ 'margin-inline-start', 'space' ], mie: [ 'margin-inline-end', 'space' ],
			pbs: [ 'padding-block-start', 'space' ], pbe: [ 'padding-block-end', 'space' ],
			pis: [ 'padding-inline-start', 'space' ], pie: [ 'padding-inline-end', 'space' ],
		} },
		{ id: 'size', icon: 'aspect-ratio', title: __( 'Size', 'varz-builder' ), props: {
			w: [ 'width', 'auto' ], h: [ 'height', 'auto' ],
			miw: [ 'min-width', 'auto' ], mih: [ 'min-height', 'auto' ],
			maw: [ 'max-width', 'auto' ], mah: [ 'max-height', 'auto' ],
			ar: [ 'aspect-ratio', 'ar' ],
		} },
		{ id: 'layout', icon: 'dashboard', title: __( 'Layout', 'varz-builder' ), props: {
			d: [ 'display', 'd' ], pos: [ 'position', 'pos' ],
			t: [ 'top' ], r: [ 'right' ], b: [ 'bottom' ], l: [ 'left' ],
			ibs: [ 'inset-block-start' ], ibe: [ 'inset-block-end' ], iis: [ 'inset-inline-start' ], iie: [ 'inset-inline-end' ],
			z: [ 'z-index' ], f: [ 'float', 'f' ], v: [ 'visibility', 'v' ], o: [ 'opacity' ],
			of: [ 'overflow', 'of' ], ox: [ 'overflow-x', 'of' ], oy: [ 'overflow-y', 'of' ],
			obf: [ 'object-fit', 'obf' ],
		} },
		{ id: 'flex', icon: 'view-column', title: __( 'Flex & alignment', 'varz-builder' ), props: {
			fld: [ 'flex-direction', 'fld' ], flw: [ 'flex-wrap', 'flw' ],
			jc: [ 'justify-content', 'jc' ], ai: [ 'align-items', 'ai' ], ac: [ 'align-content', 'ac' ],
			g: [ 'gap', 'space' ], rg: [ 'row-gap', 'space' ], cg: [ 'column-gap', 'space' ],
			fl: [ 'flex' ], flg: [ 'flex-grow' ], fls: [ 'flex-shrink' ], flb: [ 'flex-basis', 'auto' ],
			or: [ 'order' ], as: [ 'align-self', 'as' ], js: [ 'justify-self', 'as' ], ji: [ 'justify-items', 'ji' ],
		} },
		{ id: 'grid', icon: 'grid-on', title: __( 'Grid', 'varz-builder' ), props: {
			gtc: [ 'grid-template-columns', 'gtc' ], gtr: [ 'grid-template-rows' ], gta: [ 'grid-template-areas' ],
			gac: [ 'grid-auto-columns' ], gar: [ 'grid-auto-rows' ],
			gc: [ 'grid-column' ], gr: [ 'grid-row' ], ga: [ 'grid-area' ],
		} },
		{ id: 'text', icon: 'format-size', title: __( 'Typography', 'varz-builder' ), props: {
			c: [ 'color', null, 'color' ], ff: [ 'font-family', 'ff' ], fs: [ 'font-size' ], fw: [ 'font-weight', 'fw' ],
			fst: [ 'font-style', 'fst' ], lh: [ 'line-height', 'lh' ], ls: [ 'letter-spacing' ],
			ta: [ 'text-align', 'ta' ], tt: [ 'text-transform', 'tt' ], td: [ 'text-decoration', 'td' ],
			ws: [ 'white-space', 'ws' ], wb: [ 'word-break', 'wb' ], ow: [ 'overflow-wrap', 'ow' ], to: [ 'text-overflow', 'to' ],
			dir: [ 'direction', 'dir' ], wm: [ 'writing-mode', 'wm' ], tor: [ 'text-orientation', 'tor' ],
			lst: [ 'list-style', 'lst', 'single' ],
		} },
		{ id: 'background', icon: 'format-color-fill', title: __( 'Background', 'varz-builder' ), props: {
			bgc: [ 'background-color', null, 'color' ], bg: [ 'background' ], bgi: [ 'background-image', null, 'image' ],
			bgs: [ 'background-size', 'bgs' ], bgp: [ 'background-position', 'bgp' ], bgr: [ 'background-repeat', 'bgr' ],
			bga: [ 'background-attachment', 'bga' ], bgcl: [ 'background-clip', 'bgcl' ], bgb: [ 'background-blend-mode', 'blend' ],
		} },
		{ id: 'border', icon: 'border-style', title: __( 'Border', 'varz-builder' ), props: {
			bor: [ 'border' ], bw: [ 'border-width' ], bs: [ 'border-style', 'bs' ], bc: [ 'border-color', null, 'color' ],
			br: [ 'border-radius' ], bsh: [ 'box-shadow', 'bsh' ], ol: [ 'outline' ], olo: [ 'outline-offset', 'olo', 'single' ],
		} },
		// sliders, carousels, anchors under a sticky header
		{ id: 'scroll', icon: 'open-with', title: __( 'Scroll & snap', 'varz-builder' ), props: {
			sst: [ 'scroll-snap-type', 'sst' ], ssa: [ 'scroll-snap-align', 'ssa' ], sss: [ 'scroll-snap-stop', 'sss', 'single' ],
			scp: [ 'scroll-padding', 'space' ], scm: [ 'scroll-margin', 'space' ], sbw: [ 'scrollbar-width', 'sbw' ],
			sbh: [ 'scroll-behavior', 'sbh', 'single' ], osb: [ 'overscroll-behavior', 'osb', 'single' ],
			tca: [ 'touch-action', 'tca', 'single' ], us: [ 'user-select', 'us', 'single' ],
		} },
		{ id: 'effects', icon: 'blur-on', title: __( 'Effects', 'varz-builder' ), props: {
			tf: [ 'transform', 'tf' ], tr: [ 'transition', 'tr' ], fil: [ 'filter', 'fil' ], bfil: [ 'backdrop-filter', 'fil' ],
			mbm: [ 'mix-blend-mode', 'blend' ], cur: [ 'cursor', 'cur' ], pe: [ 'pointer-events', 'pe' ],
			msk: [ 'mask' ], mki: [ 'mask-image', null, 'image' ], mks: [ 'mask-size', 'bgs' ], mkr: [ 'mask-repeat', 'mk' ], mco: [ 'mask-composite', 'mco' ],
		} },
	];

	var common = [ 'c', 'bc', 'bgc', 'bs', 'ol', 'o', 'of', 'w', 'v', 't', 'r', 'b', 'l', 'd', 'z', 'tf' ];
	var states = [
		{ id: 'hov', title: __( 'Hover', 'varz-builder' ), hint: ':hover', keys: [ 'c', 'bc', 'bgc', 'bs', 'ol', 'o', 'of', 'w', 'v', 't', 'r', 'b', 'l', 'd', 'z', 'tf', 'td' ] },
		{ id: 'p-hov', title: __( 'Parent hover', 'varz-builder' ), hint: 'parent:hover > this', keys: [ 'c', 'bc', 'bgc', 'o', 'w', 'mah', 'v', 't', 'r', 'b', 'l', 'd', 'z', 'tf' ] },
		{ id: 'foc', title: __( 'Focus', 'varz-builder' ), hint: ':focus', keys: common.concat( [ 'olo' ] ) },
		{ id: 'fwi', title: __( 'Focus within', 'varz-builder' ), hint: ':focus-within', keys: common },
		{ id: 'p-fwi', title: __( 'Parent focus within', 'varz-builder' ), hint: 'parent:focus-within > this', keys: common },
		{ id: 's-foc', title: __( 'Sibling focused', 'varz-builder' ), hint: ':focus ~ this', keys: common },
		{ id: 'ch', title: __( 'Checked', 'varz-builder' ), hint: ':checked', keys: common },
		{ id: 's-ch', title: __( 'Sibling checked', 'varz-builder' ), hint: ':checked ~ this', keys: common },
		{ id: 'nps', title: __( 'Input filled', 'varz-builder' ), hint: ':not(:placeholder-shown)', keys: common },
		{ id: 's-nps', title: __( 'Sibling input filled', 'varz-builder' ), hint: 'input:not(:placeholder-shown) ~ this', keys: common },
		{ id: 'vz', title: __( '.vz active', 'varz-builder' ), hint: 'this.vz', keys: [ 'c', 'bc', 'bgc', 'bs', 'ol', 'o', 'of', 'w', 'v', 't', 'r', 'b', 'l', 'd', 'z', 'tf', 'td', 'cur' ] },
		{ id: 'p-vz', title: __( 'Parent .vz active', 'varz-builder' ), hint: '.vz > this', keys: [ 'c', 'bc', 'bgc', 'o', 'h', 'w', 'mah', 'v', 't', 'r', 'b', 'l', 'd', 'z', 'tf' ] },
		{ id: 'a-vz', title: __( 'Grandparent .vz active', 'varz-builder' ), hint: '.vz > * > this', keys: [ 'c', 'bc', 'bgc', 'o', 'h', 'w', 'mah', 'v', 't', 'r', 'b', 'l', 'd', 'z', 'tf' ] },
	];

	// desktop-first: each breakpoint applies at max-width and below. width = canvas width used to preview it
	var breakpoints = [
		{ key: '', title: __( 'Desktop', 'varz-builder' ), hint: '≥ 1400px', width: 1440 },
		{ key: 'g', title: 'G', hint: '≤ 1399px', width: 1280 },
		{ key: 'x', title: 'X', hint: '≤ 1199px', width: 1024 },
		{ key: 'l', title: 'L', hint: '≤ 991px · ' + __( 'tablet', 'varz-builder' ), width: 768 },
		{ key: 'm', title: 'M', hint: '≤ 767px', width: 640 },
		{ key: 's', title: 'S', hint: '≤ 575px · ' + __( 'phone', 'varz-builder' ), width: 375 },
	];

	/**
	 * Compound fields: related keys drawn as one friendlier field in the Style tab (when the group has all of them).
	 * type "sides": four inputs in a row - top, right, bottom, left (logical keys as in a left-to-right page);
	 * after: shown right after that key (its shorthand), else in place of the first key.
	 */
	var compound = [
		{ type: 'sides', after: 'm', keys: [ 'mbs', 'mie', 'mbe', 'mis' ], title: __( 'Margin per side', 'varz-builder' ) },
		{ type: 'sides', after: 'p', keys: [ 'pbs', 'pie', 'pbe', 'pis' ], title: __( 'Padding per side', 'varz-builder' ) },
		{ type: 'sides', keys: [ 't', 'r', 'b', 'l' ], title: __( 'Offsets: top, right, bottom, left', 'varz-builder' ) },
		{ type: 'sides', keys: [ 'ibs', 'iie', 'ibe', 'iis' ], title: __( 'Logical offsets (inset)', 'varz-builder' ) },
	];

	var colorTokens = [ 'white', 'black', 'accent', 'accent2', 'light', 'dark', 'font', 'muted', 'bg', 'border' ].map( function ( c ) {
		return 'var(--vz-c-' + c + ')';
	} ).concat( [ 'transparent', 'currentColor' ] );

	// field kind in the Style tab: "select" = a dropdown (keyword lists), "number" (min / max / step), else a text field
	// with a chooser. A value the kind cannot show (a var() in z-index, a keyword pair) keeps the text field.
	var SELECT_LISTS = [ 'd', 'pos', 'v', 'f', 'of', 'ta', 'tt', 'fst', 'fw', 'ws', 'wb', 'ow', 'to', 'dir', 'wm', 'tor', 'fld', 'flw',
		'jc', 'ji', 'ai', 'ac', 'as', 'bs', 'bgr', 'bga', 'bgcl', 'blend', 'cur', 'pe', 'obf', 'mk', 'sst', 'ssa', 'sss', 'sbw', 'sbh',
		'osb', 'tca', 'us', 'mco' ];
	var NUMBERS = {
		z: { step: 1 },
		o: { min: 0, max: 1, step: 0.05 },
		flg: { min: 0, step: 1 },
		fls: { min: 0, step: 1 },
		or: { step: 1 },
	};

	// numbers to drag on the label / step with the arrow keys: unitless ones with their step, the rest are lengths
	var UNITLESS = { lh: 0.1, o: 0.05, z: 1, flg: 1, fls: 1, or: 1 };
	var SCRUB = [ 'm', 'p', 'mbs', 'mbe', 'mis', 'mie', 'pbs', 'pbe', 'pis', 'pie', 'w', 'h', 'miw', 'mih', 'maw', 'mah',
		't', 'r', 'b', 'l', 'ibs', 'ibe', 'iis', 'iie', 'g', 'rg', 'cg', 'flb', 'fs', 'ls', 'br', 'bw', 'olo', 'scp', 'scm' ].concat( Object.keys( UNITLESS ) );

	// flat lookup: key -> { key, property, options, type, kind, scrub, group }
	var byKey = {};
	groups.forEach( function ( group ) {
		Object.keys( group.props ).forEach( function ( key ) {
			var def = group.props[ key ];
			var single = def[ 2 ] === 'single';
			byKey[ key ] = {
				key: key,
				property: def[ 0 ],
				options: def[ 1 ] ? o[ def[ 1 ] ] : ( def[ 2 ] === 'color' ? colorTokens : [] ),
				type: single ? 'text' : def[ 2 ] || 'text',
				group: group.id,
				// not responsive in varz.css ($single-props): one value for all widths
				single: single,
				kind: NUMBERS[ key ] ? 'number' : SELECT_LISTS.indexOf( def[ 1 ] ) > -1 ? 'select' : 'text',
				number: NUMBERS[ key ] || null,
				scrub: SCRUB.indexOf( key ) > -1 ? { unitless: key in UNITLESS, step: UNITLESS[ key ] || 1 } : null,
			};
		} );
	} );
	byKey.h = byKey.h || { key: 'h', property: 'height', options: o.auto, type: 'text' };

	return {
		groups: groups,
		states: states,
		breakpoints: breakpoints,
		compound: compound,
		byKey: byKey,
		colorTokens: colorTokens,
		globals: globals,
		/** custom property name for key in given breakpoint / state */
		varName: function ( key, bp, state ) {
			if ( state ) {
				return '--' + state + '-' + key;
			}
			return '--' + key + ( bp && ! ( byKey[ key ] && byKey[ key ].single ) ? '-' + bp : '' );
		},
	};
}() );
