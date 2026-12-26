<?php
/**
 * Icons for menu items: a curated set of Lucide icons (ISC License, https://lucide.dev) - outline icons on a
 * 24px grid, stroke = the text color. The same set the VARZ theme uses, so menus and the theme match.
 * Admins can add their own icons (VARZ > Settings): pasted SVG code, cleaned to plain shapes.
 *
 * @package varz-builder
 */

defined( 'ABSPATH' ) || exit;

/**
 * Icon shapes: name => the inner SVG markup.
 *
 * @return array<string, string>
 */
function varz_builder_icon_shapes(): array {
	return (array) apply_filters(
		'varz_builder_icon_shapes',
		array_merge( [
		'arrow-down' => '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
		'arrow-left' => '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
		'arrow-right' => '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
		'arrow-up' => '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
		'arrow-up-right' => '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
		'arrow-up-to-line' => '<path d="M5 3h14"/><path d="m18 13-6-6-6 6"/><path d="M12 7v14"/>',
		'at-sign' => '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
		'award' => '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
		'baby' => '<path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M15 12h.01"/><path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/><path d="M9 12h.01"/>',
		'bed' => '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
		'bell' => '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
		'book-open' => '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
		'bookmark' => '<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/>',
		'briefcase' => '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
		'building-2' => '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
		'calendar' => '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>',
		'camera' => '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>',
		'car' => '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
		'chart-column' => '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
		'check' => '<path d="M20 6 9 17l-5-5"/>',
		'chevron-down' => '<path d="m6 9 6 6 6-6"/>',
		'chevron-left' => '<path d="m15 18-6-6 6-6"/>',
		'chevron-right' => '<path d="m9 18 6-6-6-6"/>',
		'chevron-up' => '<path d="m18 15-6-6-6 6"/>',
		'church' => '<path d="M10 9h4"/><path d="M12 7v5"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="m18 9 3.52 2.147a1 1 0 0 1 .48.854V19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6.999a1 1 0 0 1 .48-.854L6 9"/><path d="M6 21V7a1 1 0 0 1 .376-.782l5-3.999a1 1 0 0 1 1.249.001l5 4A1 1 0 0 1 18 7v14"/>',
		'circle-help' => '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
		'circle-user' => '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662"/>',
		'clock' => '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
		'code' => '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
		'coffee' => '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>',
		'credit-card' => '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
		'download' => '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
		'dumbbell' => '<path d="M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z"/><path d="m2.5 21.5 1.4-1.4"/><path d="m20.1 3.9 1.4-1.4"/><path d="M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z"/><path d="m9.6 14.4 4.8-4.8"/>',
		'ellipsis' => '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
		'external-link' => '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
		'eye' => '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
		'file' => '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
		'file-text' => '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
		'filter' => '<path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z"/>',
		'flame' => '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
		'folder' => '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
		'gift' => '<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
		'globe' => '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
		'graduation-cap' => '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
		'handshake' => '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
		'headphones' => '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
		'heart' => '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
		'hotel' => '<path d="M10 22v-6.57"/><path d="M12 11h.01"/><path d="M12 7h.01"/><path d="M14 15.43V22"/><path d="M15 16a5 5 0 0 0-6 0"/><path d="M16 11h.01"/><path d="M16 7h.01"/><path d="M8 11h.01"/><path d="M8 7h.01"/><rect x="4" y="2" width="16" height="20" rx="2"/>',
		'house' => '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
		'image' => '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
		'info' => '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
		'key' => '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
		'laptop' => '<path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"/><path d="M20.054 15.987H3.946"/>',
		'layers' => '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
		'layout-grid' => '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
		'leaf' => '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
		'lightbulb' => '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
		'link' => '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
		'list' => '<path d="M3 5h.01"/><path d="M3 12h.01"/><path d="M3 19h.01"/><path d="M8 5h13"/><path d="M8 12h13"/><path d="M8 19h13"/>',
		'lock' => '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
		'log-in' => '<path d="m10 17 5-5-5-5"/><path d="M15 12H3"/><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>',
		'log-out' => '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
		'mail' => '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
		'map' => '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
		'map-pin' => '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
		'megaphone' => '<path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/>',
		'menu' => '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
		'message-circle' => '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>',
		'message-square' => '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>',
		'mic' => '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
		'minus' => '<path d="M5 12h14"/>',
		'monitor' => '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
		'moon' => '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
		'music' => '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
		'newspaper' => '<path d="M15 18h-5"/><path d="M18 14h-8"/><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2"/><rect width="8" height="4" x="10" y="6" rx="1"/>',
		'package' => '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
		'palette' => '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
		'paw-print' => '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
		'pencil' => '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
		'percent' => '<line x1="19" x2="5" y1="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
		'phone' => '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
		'plane' => '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
		'play' => '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
		'plus' => '<path d="M5 12h14"/><path d="M12 5v14"/>',
		'printer' => '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
		'quote' => '<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>',
		'refresh-cw' => '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
		'rocket' => '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
		'rss' => '<path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/>',
		'school' => '<path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M18 5v16"/><path d="m4 6 7.106-3.79a2 2 0 0 1 1.788 0L20 6"/><path d="m6 11-3.52 2.147a1 1 0 0 0-.48.854V19a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a1 1 0 0 0-.48-.853L18 11"/><path d="M6 5v16"/><circle cx="12" cy="9" r="2"/>',
		'scissors' => '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
		'search' => '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
		'send' => '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
		'settings' => '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
		'share-2' => '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
		'shield-check' => '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
		'shirt' => '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
		'shopping-bag' => '<path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>',
		'shopping-cart' => '<path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
		'smartphone' => '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
		'sparkles' => '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
		'star' => '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
		'stethoscope' => '<path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
		'store' => '<path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"/><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"/><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"/>',
		'sun' => '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
		'tag' => '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
		'thumbs-up' => '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
		'trophy' => '<path d="M10 14.66v1.626a2 2 0 0 1-.976 1.696A5 5 0 0 0 7 21.978"/><path d="M14 14.66v1.626a2 2 0 0 0 .976 1.696A5 5 0 0 1 17 21.978"/><path d="M18 9h1.5a1 1 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6 9H4.5a1 1 0 0 1 0-5H6"/>',
		'truck' => '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
		'user' => '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
		'user-plus' => '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
		'users' => '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
		'utensils' => '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
		'video' => '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
		'wallet' => '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
		'wrench' => '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>',
		'x' => '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
		'zap' => '<path d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"/>',
		], varz_builder_theme_icons(), varz_builder_custom_icons() )
	);
}

/**
 * Custom icons of the VARZ theme (Customizer > Icons) - one list for the theme and the plugin when the theme is
 * active: "c-{slug}" => the theme's sanitized <svg>, sized for the 24px box. Paint the theme icon leaves unset
 * is set to the SVG defaults, so the line style of the built-in icons around it does not leak in.
 *
 * @return array<string, string>
 */
function varz_builder_theme_icons(): array {
	if ( ! function_exists( 'varz_custom_icons' ) ) {
		return [];
	}
	$out = [];
	foreach ( (array) varz_custom_icons() as $name => $icon ) {
		$svg = is_array( $icon ) && isset( $icon[1] ) ? (string) $icon[1] : '';
		if ( ! preg_match( '/^<svg\b([^>]*)>/i', $svg, $m ) ) {
			continue;
		}
		$add = ' width="24" height="24"';
		foreach ( [ 'stroke' => 'none', 'stroke-width' => '1', 'stroke-linecap' => 'butt', 'stroke-linejoin' => 'miter' ] as $attr => $default ) {
			if ( ! preg_match( '/\b' . $attr . '\s*=/i', $m[1] ) ) {
				$add .= ' ' . $attr . '="' . $default . '"';
			}
		}
		$out[ (string) $name ] = preg_replace( '/^<svg\b/i', '<svg' . $add, $svg, 1 );
	}
	return $out;
}

/**
 * Translatable names of the built-in icons (icon lists, the builder's icon picker).
 *
 * @return array<string, string>
 */
function varz_builder_icon_names(): array {
	return [
		'arrow-down' => __( 'Arrow down', 'varz-builder' ),
		'arrow-left' => __( 'Arrow left', 'varz-builder' ),
		'arrow-right' => __( 'Arrow right', 'varz-builder' ),
		'arrow-up' => __( 'Arrow up', 'varz-builder' ),
		'arrow-up-right' => __( 'Arrow up right', 'varz-builder' ),
		'arrow-up-to-line' => __( 'Back to top', 'varz-builder' ),
		'at-sign' => __( 'At sign', 'varz-builder' ),
		'award' => __( 'Award', 'varz-builder' ),
		'baby' => __( 'Baby', 'varz-builder' ),
		'bed' => __( 'Bed', 'varz-builder' ),
		'bell' => __( 'Bell', 'varz-builder' ),
		'book-open' => __( 'Book open', 'varz-builder' ),
		'bookmark' => __( 'Bookmark', 'varz-builder' ),
		'briefcase' => __( 'Briefcase', 'varz-builder' ),
		'building-2' => __( 'Building', 'varz-builder' ),
		'calendar' => __( 'Calendar', 'varz-builder' ),
		'camera' => __( 'Camera', 'varz-builder' ),
		'car' => __( 'Car', 'varz-builder' ),
		'chart-column' => __( 'Chart', 'varz-builder' ),
		'check' => __( 'Check', 'varz-builder' ),
		'chevron-down' => __( 'Chevron down', 'varz-builder' ),
		'chevron-left' => __( 'Chevron left', 'varz-builder' ),
		'chevron-right' => __( 'Chevron right', 'varz-builder' ),
		'chevron-up' => __( 'Chevron up', 'varz-builder' ),
		'church' => __( 'Church', 'varz-builder' ),
		'circle-help' => __( 'Help', 'varz-builder' ),
		'circle-user' => __( 'User in a circle', 'varz-builder' ),
		'clock' => __( 'Clock', 'varz-builder' ),
		'code' => __( 'Code', 'varz-builder' ),
		'coffee' => __( 'Coffee', 'varz-builder' ),
		'credit-card' => __( 'Credit card', 'varz-builder' ),
		'download' => __( 'Download', 'varz-builder' ),
		'dumbbell' => __( 'Dumbbell', 'varz-builder' ),
		'ellipsis' => __( 'More', 'varz-builder' ),
		'external-link' => __( 'External link', 'varz-builder' ),
		'eye' => __( 'Eye', 'varz-builder' ),
		'file' => __( 'File', 'varz-builder' ),
		'file-text' => __( 'Document', 'varz-builder' ),
		'filter' => __( 'Filter', 'varz-builder' ),
		'flame' => __( 'Flame', 'varz-builder' ),
		'folder' => __( 'Folder', 'varz-builder' ),
		'gift' => __( 'Gift', 'varz-builder' ),
		'globe' => __( 'Globe', 'varz-builder' ),
		'graduation-cap' => __( 'Graduation cap', 'varz-builder' ),
		'handshake' => __( 'Handshake', 'varz-builder' ),
		'headphones' => __( 'Headphones', 'varz-builder' ),
		'heart' => __( 'Heart', 'varz-builder' ),
		'hotel' => __( 'Hotel', 'varz-builder' ),
		'house' => __( 'House', 'varz-builder' ),
		'image' => __( 'Image', 'varz-builder' ),
		'info' => __( 'Info', 'varz-builder' ),
		'key' => __( 'Key', 'varz-builder' ),
		'laptop' => __( 'Laptop', 'varz-builder' ),
		'layers' => __( 'Layers', 'varz-builder' ),
		'layout-grid' => __( 'Grid', 'varz-builder' ),
		'leaf' => __( 'Leaf', 'varz-builder' ),
		'lightbulb' => __( 'Lightbulb', 'varz-builder' ),
		'link' => __( 'Link', 'varz-builder' ),
		'list' => __( 'List', 'varz-builder' ),
		'lock' => __( 'Lock', 'varz-builder' ),
		'log-in' => __( 'Log in', 'varz-builder' ),
		'log-out' => __( 'Log out', 'varz-builder' ),
		'mail' => __( 'Mail', 'varz-builder' ),
		'map' => __( 'Map', 'varz-builder' ),
		'map-pin' => __( 'Map pin', 'varz-builder' ),
		'megaphone' => __( 'Megaphone', 'varz-builder' ),
		'menu' => __( 'Menu', 'varz-builder' ),
		'message-circle' => __( 'Message circle', 'varz-builder' ),
		'message-square' => __( 'Message square', 'varz-builder' ),
		'mic' => __( 'Mic', 'varz-builder' ),
		'minus' => __( 'Minus', 'varz-builder' ),
		'monitor' => __( 'Monitor', 'varz-builder' ),
		'moon' => __( 'Moon', 'varz-builder' ),
		'music' => __( 'Music', 'varz-builder' ),
		'newspaper' => __( 'Newspaper', 'varz-builder' ),
		'package' => __( 'Package', 'varz-builder' ),
		'palette' => __( 'Palette', 'varz-builder' ),
		'paw-print' => __( 'Paw print', 'varz-builder' ),
		'pencil' => __( 'Pencil', 'varz-builder' ),
		'percent' => __( 'Percent', 'varz-builder' ),
		'phone' => __( 'Phone', 'varz-builder' ),
		'plane' => __( 'Plane', 'varz-builder' ),
		'play' => __( 'Play', 'varz-builder' ),
		'plus' => __( 'Plus', 'varz-builder' ),
		'printer' => __( 'Printer', 'varz-builder' ),
		'quote' => __( 'Quote', 'varz-builder' ),
		'refresh-cw' => __( 'Refresh', 'varz-builder' ),
		'rocket' => __( 'Rocket', 'varz-builder' ),
		'rss' => __( 'RSS feed', 'varz-builder' ),
		'school' => __( 'School', 'varz-builder' ),
		'scissors' => __( 'Scissors', 'varz-builder' ),
		'search' => __( 'Search', 'varz-builder' ),
		'send' => __( 'Send', 'varz-builder' ),
		'settings' => __( 'Settings', 'varz-builder' ),
		'share-2' => __( 'Share', 'varz-builder' ),
		'shield-check' => __( 'Shield check', 'varz-builder' ),
		'shirt' => __( 'Shirt', 'varz-builder' ),
		'shopping-bag' => __( 'Shopping bag', 'varz-builder' ),
		'shopping-cart' => __( 'Shopping cart', 'varz-builder' ),
		'smartphone' => __( 'Smartphone', 'varz-builder' ),
		'sparkles' => __( 'Sparkles', 'varz-builder' ),
		'star' => __( 'Star', 'varz-builder' ),
		'stethoscope' => __( 'Stethoscope', 'varz-builder' ),
		'store' => __( 'Store', 'varz-builder' ),
		'sun' => __( 'Sun', 'varz-builder' ),
		'tag' => __( 'Tag', 'varz-builder' ),
		'thumbs-up' => __( 'Thumbs up', 'varz-builder' ),
		'trophy' => __( 'Trophy', 'varz-builder' ),
		'truck' => __( 'Truck', 'varz-builder' ),
		'user' => __( 'User', 'varz-builder' ),
		'user-plus' => __( 'User plus', 'varz-builder' ),
		'users' => __( 'Users', 'varz-builder' ),
		'utensils' => __( 'Utensils', 'varz-builder' ),
		'video' => __( 'Video', 'varz-builder' ),
		'wallet' => __( 'Wallet', 'varz-builder' ),
		'wrench' => __( 'Wrench', 'varz-builder' ),
		'x' => __( 'Close', 'varz-builder' ),
		'zap' => __( 'Lightning', 'varz-builder' ),
	];
}

/**
 * Names to show in icon lists: icon => label.
 *
 * @return array<string, string>
 */
function varz_builder_icon_labels(): array {
	$labels = [];
	$names  = varz_builder_icon_names();
	foreach ( array_keys( varz_builder_icon_shapes() ) as $name ) {
		// icons from the theme or added by a filter: a name made from the key
		$labels[ $name ] = $names[ $name ] ?? ucfirst( str_replace( '-', ' ', $name ) );
	}
	if ( function_exists( 'varz_custom_icons' ) ) {
		foreach ( (array) varz_custom_icons() as $name => $icon ) {
			if ( isset( $labels[ $name ] ) && is_array( $icon ) && ! empty( $icon[0] ) ) {
				$labels[ $name ] = (string) $icon[0];
			}
		}
	}
	return $labels;
}

/**
 * Should VARZ > Settings offer its own custom icons list? Not with the VARZ theme (its Customizer > Icons is
 * the one list) - unless icons were already added here.
 */
function varz_builder_own_icons_list(): bool {
	return ! function_exists( 'varz_custom_icons' ) || (bool) varz_builder_custom_icons();
}

/**
 * Custom icons added in VARZ > Settings: name => clean SVG markup (a nested <svg> with the icon's own
 * viewBox, so any size and style fits the 24px box). A custom icon with a built-in name replaces it.
 *
 * @return array<string, string>
 */
function varz_builder_custom_icons(): array {
	$icons = get_option( 'varz_builder_custom_icons', [] );
	return is_array( $icons ) ? array_filter( $icons, 'is_string' ) : [];
}

/**
 * Shapes allowed in custom icons - no scripts, styles, links, images, text or references (use, url()).
 *
 * @return array kses rules.
 */
function varz_builder_icon_kses(): array {
	$common = array_fill_keys(
		[ 'fill', 'fill-rule', 'fill-opacity', 'clip-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-opacity', 'opacity', 'transform' ],
		true
	);
	return [
		'g'        => $common,
		'path'     => $common + [ 'd' => true ],
		'circle'   => $common + [ 'cx' => true, 'cy' => true, 'r' => true ],
		'ellipse'  => $common + [ 'cx' => true, 'cy' => true, 'rx' => true, 'ry' => true ],
		'rect'     => $common + [ 'x' => true, 'y' => true, 'width' => true, 'height' => true, 'rx' => true, 'ry' => true ],
		'line'     => $common + [ 'x1' => true, 'y1' => true, 'x2' => true, 'y2' => true ],
		'polyline' => $common + [ 'points' => true ],
		'polygon'  => $common + [ 'points' => true ],
	];
}

/**
 * What an icon's markup may contain when printed (wp_kses): the shapes of varz_builder_icon_kses() inside an
 * <svg> with its size, view box, stroke and accessibility attributes.
 *
 * @return array<string, array<string, bool>>
 */
function varz_builder_svg_allowed_html(): array {
	return [
		'svg' => array_fill_keys(
			[ 'xmlns', 'width', 'height', 'viewbox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'aria-hidden', 'focusable', 'role', 'class', 'style' ],
			true
		),
	] + varz_builder_icon_kses();
}

/**
 * Pasted SVG code -> the stored icon markup ('' when nothing drawable is left).
 * Outline icons (fill="none" on the <svg>) keep the stroke style, others are filled with the text color.
 *
 * @param string $svg pasted code: a whole <svg> or just its shapes.
 */
function varz_builder_sanitize_icon_svg( string $svg ): string {
	if ( strlen( $svg ) > 30000 ) {
		return '';
	}
	$root = preg_match( '/<svg\b[^>]*>/i', $svg, $m ) ? $m[0] : '';
	$box  = '0 0 24 24';
	if ( $root && preg_match( '/viewBox\s*=\s*["\']\s*([-\d.]+[\s,]+[-\d.]+[\s,]+[\d.]+[\s,]+[\d.]+)\s*["\']/i', $root, $v ) ) {
		$box = preg_replace( '/[\s,]+/', ' ', $v[1] );
	} elseif ( $root && preg_match( '/\bwidth\s*=\s*["\']([\d.]+)/i', $root, $w ) && preg_match( '/\bheight\s*=\s*["\']([\d.]+)/i', $root, $h ) ) {
		$box = '0 0 ' . $w[1] . ' ' . $h[1];
	}
	$outline = $root && preg_match( '/\bfill\s*=\s*["\']none["\']/i', $root );
	// inner shapes only; elements with text or code inside go with their content
	$inner = preg_replace( '/^.*?<svg\b[^>]*>|<\/svg>.*$/is', '', $svg );
	$inner = preg_replace( '/<(title|desc|style|script|metadata|defs|text|foreignObject)\b.*?<\/\1>/is', '', $inner );
	$inner = trim( wp_kses( $inner, varz_builder_icon_kses() ) );
	$inner = preg_replace( '/>\s+</', '><', $inner );
	if ( ! preg_match( '/<(path|circle|ellipse|rect|line|polyline|polygon)\b/', $inner ) ) {
		return '';
	}
	// one color only (a usual export: stroke="#111") -> the text color; icons with several colors keep them
	$colors = [];
	if ( preg_match_all( '/\b(?:fill|stroke)="([^"]+)"/', $inner, $c ) ) {
		$colors = array_diff( array_unique( array_map( 'strtolower', $c[1] ) ), [ 'none', 'currentcolor' ] );
	}
	if ( 1 === count( $colors ) ) {
		$inner = preg_replace( '/\b(fill|stroke)="' . preg_quote( reset( $colors ), '/' ) . '"/i', '$1="currentColor"', $inner );
	}
	$paint = $outline ? 'fill="none" stroke="currentColor"' : 'fill="currentColor" stroke="none"';
	// the line style set on the pasted <svg> (in its own units)
	if ( $root && preg_match_all( '/\b(stroke-width|stroke-linecap|stroke-linejoin)\s*=\s*["\']([\w.]+)["\']/i', $root, $line, PREG_SET_ORDER ) ) {
		foreach ( $line as $attr ) {
			$paint .= ' ' . strtolower( $attr[1] ) . '="' . esc_attr( $attr[2] ) . '"';
		}
	}
	return '<svg width="24" height="24" viewBox="' . esc_attr( $box ) . '" ' . $paint . '>' . $inner . '</svg>';
}

/**
 * The settings form rows ( [ [ name, svg ], ... ], already unslashed by options.php ) -> name => icon markup.
 *
 * @param mixed $rows submitted rows.
 * @return array<string, string>
 */
function varz_builder_sanitize_custom_icons( $rows ): array {
	$out = [];
	foreach ( is_array( $rows ) ? $rows : [] as $key => $row ) {
		// the first save runs this twice (update_option -> add_option): then rows are already name => markup
		$row  = is_string( $row ) ? [ 'name' => $key, 'svg' => $row ] : (array) $row;
		$name = sanitize_title( (string) ( $row['name'] ?? '' ) );
		$svg  = varz_builder_sanitize_icon_svg( (string) ( $row['svg'] ?? '' ) );
		if ( $name && $svg && count( $out ) < 100 ) {
			$out[ $name ] = $svg;
		}
	}
	return $out;
}

/**
 * Inline SVG of one icon.
 *
 * @param string $name  icon name.
 * @param int    $size  width and height in px (scaled with the text: em when 0).
 * @param string $style more declarations for the svg's style attribute.
 * @return string markup, '' for an unknown name.
 */
function varz_builder_icon_svg( string $name, int $size = 0, string $style = '' ): string {
	$shapes = varz_builder_icon_shapes();
	if ( ! isset( $shapes[ $name ] ) ) {
		return '';
	}
	$dim = $size ? $size : '1.15em';
	// fill:none also as a style: themes with "svg { fill: currentColor }" would fill the outlines (CSS beats the
	// attribute) - the same for outline custom icons inside
	$inner = preg_replace( '/<svg\b(?![^>]*\bstyle=)([^>]*\bfill="none")/', '<svg style="fill:none"$1', $shapes[ $name ] );
	return '<svg width="' . esc_attr( (string) $dim ) . '" height="' . esc_attr( (string) $dim ) . '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="' . esc_attr( 'fill:none;' . $style ) . '">' . $inner . '</svg>';
}

/**
 * Icons for the builder's Icon element: name => [ label, SVG of 1em ].
 *
 * @return array<string, array{0: string, 1: string}>
 */
function varz_builder_editor_icons(): array {
	$out = [];
	foreach ( varz_builder_icon_labels() as $name => $label ) {
		$out[ $name ] = [ $label, str_replace( 'width="1.15em" height="1.15em"', 'width="1em" height="1em"', varz_builder_icon_svg( $name ) ) ];
	}
	return $out;
}

/**
 * Where users add their own icons: Customizer > Icons with the VARZ theme (its list feeds the builder), else the
 * Custom icons list in VARZ > Settings. Empty when the current user cannot open that screen.
 */
function varz_builder_icons_add_url(): string {
	if ( function_exists( 'varz_custom_icons' ) ) {
		return current_user_can( 'customize' ) ? admin_url( 'customize.php?autofocus[section]=varz_icons' ) : '';
	}
	return current_user_can( 'manage_options' ) ? admin_url( 'admin.php?page=varz-builder#varz-custom-icons' ) : '';
}
