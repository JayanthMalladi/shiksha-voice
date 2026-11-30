/**
 * js/icons.js — inline Lucide-style SVG icons.
 * No emoji anywhere in the UI. Every icon is copied inline (viewBox 24).
 * icon(name) returns an <svg> string that inherits `currentColor`.
 */

const SHELL = (inner) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" aria-hidden="true" ' +
  'focusable="false">' + inner + '</svg>';

// Lucide path data (inline, MIT)
const PATHS = {
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
  keyboard:
    '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h.01M11 16h.01M15 16h.01M18 16h.01"/>',
  lightbulb:
    '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  repeat:
    '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  feather:
    '<path d="M12.67 19a2 2 0 0 0 1.416-.586l6.158-6.158c.55-.55.854-1.293.854-2.08A3.5 3.5 0 0 0 17.6 7h-6.24a2 2 0 0 0-1.414.586L4 14.586A2 2 0 0 0 3.5 16"/><path d="M14.5 9.5 9 15"/><path d="M21 3.5 15.5 9"/>',
  gauge:
    '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  // Lucide "turtle" (for "धीरे बोलो" / slow)
  turtle:
    '<circle cx="12" cy="14" r="3"/><path d="m5.58 12.25-.7-1.29-1.29.7 2.5 4.34 1.29-.7"/><path d="m9.2 17.25-.7-1.29-1.29.7 2.5 4.34 1.29-.7"/><path d="M14.18 19.32 13 16.64l-1.29.74"/><path d="m5.65 10.95-2.15 5.47"/><path d="M10.9 19.92a6 6 0 1 0-5.8-9.5"/><path d="M8.8 17.9c.4.4.7.8.8 1.3"/><path d="M14.9 13.5c.9.9 1.4 2 1.5 3.2"/><path d="m8.88 8.88.5-.5"/><path d="m11.12 8.88-.5-.5"/><path d="M10.62 5.9 9.78 5.06 9.28 4.55"/><path d="m13.38 5.9.84-.84.5-.51"/><path d="m17.42 12.25.7-1.29 1.29.7-2.5 4.34-1.29-.7"/>',
  help:
    '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  book:
    '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  settings:
    '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.24.32a2 2 0 0 0 0 2.73l.08.14a2 2 0 0 1 0 2.09l-.25.43a2 2 0 0 0 0 2.73l.24.32a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.24-.32a2 2 0 0 0 0-2.73l-.08-.14a2 2 0 0 1 0-2.09l.25-.43a2 2 0 0 0 0-2.73l-.24-.32a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  star:
    '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.68a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.61 1.868l.882 5.14a.53.53 0 0 1-.771.56l-4.61-2.428a2.12 2.12 0 0 0-1.972 0L6.396 21.95a.53.53 0 0 1-.771-.56l.882-5.14a2.12 2.12 0 0 0-.61-1.868L2.161 10.744a.53.53 0 0 1 .294-.904l5.166-.756a2.12 2.12 0 0 0 1.595-1.16z"/>',
  share:
    '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
  skipBack: '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/>',
  // logo mark: a speech bubble containing an open book
  logo:
    '<path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/><path d="M10 7v8"/><path d="M6.5 10.5 10 8l3.5 2.5M10 8v0"/><path d="M6.5 13.5 10 11l3.5 2.5"/>',
};

export function icon(name) {
  return SHELL(PATHS[name] || PATHS.mic);
}

export const ICONS = PATHS;
export default { icon, ICONS };
