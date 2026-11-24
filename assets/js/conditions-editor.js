/**
 * Display conditions in the block editors (block, site, widgets): a "Display conditions" panel on every
 * block (attribute varzShow - the rule types: VZB.conditions, assets/js/conditions.js) and a badge on blocks
 * that have conditions. Loaded before the VARZ blocks register, so its attribute filter reaches them too.
 */
( function ( wp ) {
	'use strict';

	var __ = wp.i18n.__;
	var TYPES = VZB.conditions.types;
	var newRule = VZB.conditions.newRule;
	var summary = VZB.conditions.summary;
	var el = wp.element.createElement;
	var C = wp.components;
	var be = wp.blockEditor;

	wp.hooks.addFilter( 'blocks.registerBlockType', 'varz-builder/conditions-attribute', function ( settings ) {
		settings.attributes = Object.assign( {}, settings.attributes, { varzShow: { type: 'object' } } );
		return settings;
	} );

	function TermChecks( props ) {
		var terms = wp.data.useSelect( function ( select ) {
			return props.taxonomy ? select( 'core' ).getEntityRecords( 'taxonomy', props.taxonomy, { per_page: 100, _fields: 'id,name' } ) : [];
		}, [ props.taxonomy ] );
		if ( ! props.taxonomy ) {
			return null;
		}
		if ( ! terms ) {
			return el( C.Spinner );
		}
		return el( 'div', { className: 'varz-conditions-checks' }, terms.map( function ( t ) {
			var on = ( props.value || [] ).map( Number ).indexOf( t.id ) > -1;
			return el( C.CheckboxControl, { key: t.id, label: t.name, checked: on, __nextHasNoMarginBottom: true, onChange: function ( v ) {
				var list = ( props.value || [] ).map( Number ).filter( function ( id ) {
					return id !== t.id;
				} );
				props.onChange( v ? list.concat( [ t.id ] ) : list );
			} } );
		} ) );
	}

	function Field( props ) {
		var f = props.field;
		var rule = props.rule;
		var set = function ( v ) {
			var next = Object.assign( {}, rule );
			next[ f.key ] = v;
			if ( 'taxonomy' === f.key ) {
				next.value = [];
			}
			props.onChange( next );
		};
		var common = { label: f.label, help: f.help, __nextHasNoMarginBottom: true };
		switch ( f.kind ) {
			case 'select':
				return el( C.SelectControl, Object.assign( common, { value: rule[ f.key ], options: [ { value: '', label: '-' } ].concat( f.options ), onChange: set, __next40pxDefaultSize: true } ) );
			case 'checks':
				return el( 'div', { className: 'varz-conditions-checks' + ( f.inline ? ' is-inline' : '' ) },
					f.help ? el( 'p', { className: 'description' }, f.help ) : null,
					f.options.map( function ( o ) {
						var list = rule[ f.key ] || [];
						return el( C.CheckboxControl, { key: o.value, label: o.label, checked: list.indexOf( o.value ) > -1, __nextHasNoMarginBottom: true, onChange: function ( v ) {
							set( v ? list.concat( [ o.value ] ) : list.filter( function ( x ) {
								return x !== o.value;
							} ) );
						} } );
					} ) );
			case 'terms':
				return el( TermChecks, { taxonomy: rule.taxonomy, value: rule[ f.key ], onChange: set } );
			case 'datetime':
			case 'time':
				return el( C.TextControl, Object.assign( common, { type: 'datetime' === f.kind ? 'datetime-local' : 'time', value: rule[ f.key ] || '', onChange: set, __next40pxDefaultSize: true } ) );
			default:
				return el( C.TextControl, Object.assign( common, { value: Array.isArray( rule[ f.key ] ) ? rule[ f.key ].join( ', ' ) : rule[ f.key ] || '', onChange: function ( v ) {
					set( 'posts' === rule.type || 'language' === rule.type ? v.split( ',' ).map( function ( x ) {
						return x.trim();
					} ).filter( Boolean ) : v );
				}, __next40pxDefaultSize: true } ) );
		}
	}

	function Panel( props ) {
		var c = props.value || { mode: 'all', action: 'show', rules: [] };
		var save = function ( next ) {
			var merged = Object.assign( {}, c, next );
			props.onChange( merged.rules && merged.rules.length ? merged : undefined );
		};
		var groups = {};
		Object.keys( TYPES ).forEach( function ( key ) {
			( groups[ TYPES[ key ].group ] = groups[ TYPES[ key ].group ] || [] ).push( { value: key, label: TYPES[ key ].label } );
		} );
		var cached = ( c.rules || [] ).some( function ( r ) {
			return TYPES[ r.type ] && TYPES[ r.type ].cache;
		} );
		return el( C.PanelBody, { title: __( 'Display conditions', 'varz-builder' ), initialOpen: !! ( c.rules && c.rules.length ), className: 'varz-conditions' },
			c.rules && c.rules.length ? [
				el( C.SelectControl, { key: 'action', value: c.action, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true, options: [
					{ value: 'show', label: __( 'Show only when', 'varz-builder' ) }, { value: 'hide', label: __( 'Hide when', 'varz-builder' ) },
				], onChange: function ( v ) {
					save( { action: v } );
				} } ),
				c.rules.length > 1 ? el( C.SelectControl, { key: 'mode', value: c.mode, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true, options: [
					{ value: 'all', label: __( 'all rules match', 'varz-builder' ) }, { value: 'any', label: __( 'any rule matches', 'varz-builder' ) },
				], onChange: function ( v ) {
					save( { mode: v } );
				} } ) : null,
			] : el( 'p', { key: 'intro', className: 'description' }, __( 'Shown to everyone. Add a rule to show or hide it by visitor, page, time or address - decided on the server, the editor always shows it.', 'varz-builder' ) ),
			( c.rules || [] ).map( function ( rule, i ) {
				var type = TYPES[ rule.type ];
				var update = function ( next ) {
					var rules = c.rules.slice();
					rules[ i ] = next;
					save( { rules: rules } );
				};
				return el( 'div', { key: i, className: 'varz-conditions-rule' },
					el( 'div', { className: 'varz-conditions-head' },
						el( 'strong', {}, type ? type.label : rule.type ),
						el( C.Button, { icon: 'no-alt', label: __( 'Remove rule', 'varz-builder' ), size: 'small', onClick: function () {
							save( { rules: c.rules.filter( function ( r, j ) {
								return j !== i;
							} ) } );
						} } )
					),
					el( C.ToggleControl, { label: __( 'Not (the opposite)', 'varz-builder' ), checked: !! rule.not, __nextHasNoMarginBottom: true, onChange: function ( v ) {
						update( Object.assign( {}, rule, { not: v } ) );
					} } ),
					type ? type.fields.map( function ( f ) {
						return el( Field, { key: f.key, field: f, rule: rule, onChange: update } );
					} ) : el( 'p', { className: 'description' }, __( 'Unknown rule - ignored.', 'varz-builder' ) )
				);
			} ),
			el( C.SelectControl, { value: '', __nextHasNoMarginBottom: true, __next40pxDefaultSize: true, label: __( 'Add a rule', 'varz-builder' ), onChange: function ( type ) {
				if ( TYPES[ type ] ) {
					save( { rules: ( c.rules || [] ).concat( [ newRule( type ) ] ) } );
				}
			}, children: [ el( 'option', { key: '', value: '' }, __( 'Choose...', 'varz-builder' ) ) ].concat( Object.keys( groups ).map( function ( g ) {
				return el( 'optgroup', { key: g, label: g }, groups[ g ].map( function ( o ) {
					return el( 'option', { key: o.value, value: o.value }, o.label );
				} ) );
			} ) ) } ),
			cached ? el( 'p', { className: 'description' }, __( 'Time, address, cookie and language rules can be served stale by a full-page cache.', 'varz-builder' ) ) : null
		);
	}

	VZB.conditions.Panel = Panel;

	wp.hooks.addFilter( 'editor.BlockEdit', 'varz-builder/conditions-panel', wp.compose.createHigherOrderComponent( function ( BlockEdit ) {
		return function ( props ) {
			if ( ! props.isSelected ) {
				return el( BlockEdit, props );
			}
			return [
				el( BlockEdit, Object.assign( { key: 'edit' }, props ) ),
				el( be.InspectorControls, { key: 'conditions' }, el( Panel, { value: props.attributes.varzShow, onChange: function ( v ) {
					props.setAttributes( { varzShow: v } );
				} } ) ),
			];
		};
	}, 'withVarzConditions' ) );

	// a badge on blocks with conditions (CSS: block-editor.css)
	wp.hooks.addFilter( 'editor.BlockListBlock', 'varz-builder/conditions-badge', wp.compose.createHigherOrderComponent( function ( BlockListBlock ) {
		return function ( props ) {
			var text = summary( props.attributes.varzShow );
			if ( ! text ) {
				return el( BlockListBlock, props );
			}
			var wrapper = Object.assign( {}, props.wrapperProps, { 'data-varz-conditions': text } );
			return el( BlockListBlock, Object.assign( {}, props, { wrapperProps: wrapper } ) );
		};
	}, 'withVarzConditionsBadge' ) );
}( window.wp ) );
