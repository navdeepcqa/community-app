/**
 * app/scripts/modules/KeyboardManager.js matching, for the shortcuts MainController binds: on `keydown`, a label such
 * as `ctrl+shift+n` matches when the key's character (or a named special key) matches and the Ctrl/Shift/Alt/Meta
 * state is exactly the wanted one; a match stops the event and runs the action 1 ms later.
 */
const SPECIAL_KEYS: Record<string, number> = {
  esc: 27, escape: 27, tab: 9, space: 32, return: 13, enter: 13, backspace: 8,
  scrolllock: 145, scroll_lock: 145, scroll: 145, capslock: 20, caps_lock: 20, caps: 20,
  numlock: 144, num_lock: 144, num: 144, pause: 19, break: 19, insert: 45, home: 36, delete: 46, end: 35,
  pageup: 33, page_up: 33, pu: 33, pagedown: 34, page_down: 34, pd: 34, left: 37, up: 38, right: 39, down: 40,
  f1: 112, f2: 113, f3: 114, f4: 115, f5: 116, f6: 117, f7: 118, f8: 119, f9: 120, f10: 121, f11: 122, f12: 123,
};
const SHIFT_NUMS: Record<string, string> = {
  '`': '~', '1': '!', '2': '@', '3': '#', '4': '$', '5': '%', '6': '^', '7': '&', '8': '*', '9': '(', '0': ')',
  '-': '_', '=': '+', ';': ':', "'": '"', ',': '<', '.': '>', '/': '?', '\\': '|',
};

export function shortcutMatches(label: string, e: Pick<KeyboardEvent, 'keyCode' | 'which' | 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'>): boolean {
  const code = e.keyCode || e.which;
  let character = String.fromCharCode(code).toLowerCase();
  if (code == 188) character = ',';
  if (code == 190) character = '.';
  const keys = label.toLowerCase().split('+');
  const wanted = { ctrl: false, shift: false, alt: false, meta: false };
  let kp = 0;
  for (const k of keys) {
    if (k === 'ctrl' || k === 'control') {
      kp++;
      wanted.ctrl = true;
    } else if (k === 'shift' || k === 'alt' || k === 'meta') {
      kp++;
      wanted[k] = true;
    }
    if (k.length > 1) {
      if (SPECIAL_KEYS[k] == code) kp++;
    } else if (character == k) {
      kp++;
    } else if (SHIFT_NUMS[character] && e.shiftKey) {
      character = SHIFT_NUMS[character];
      if (character == k) kp++;
    }
  }
  return (
    kp == keys.length &&
    e.ctrlKey == wanted.ctrl &&
    e.shiftKey == wanted.shift &&
    e.altKey == wanted.alt &&
    e.metaKey == wanted.meta
  );
}

export interface Shortcut {
  keys: string;
  /** Route path to open, or an element id to click / focus. */
  path?: string;
  click?: string;
  focus?: string;
}

/** MainController's bindings, in its order. */
export const SHORTCUTS: Shortcut[] = [
  { keys: 'ctrl+shift+n', path: '/nav/offices' },
  { keys: 'ctrl+shift+i', path: '/tasks' },
  { keys: 'ctrl+shift+o', path: '/entercollectionsheet' },
  { keys: 'ctrl+shift+c', path: '/createclient' },
  { keys: 'ctrl+shift+g', path: '/creategroup' },
  { keys: 'ctrl+shift+q', path: '/createcenter' },
  { keys: 'ctrl+shift+f', path: '/freqposting' },
  { keys: 'ctrl+shift+e', path: '/accounts_closure' },
  { keys: 'ctrl+shift+j', path: '/journalentry' },
  { keys: 'ctrl+shift+a', path: '/accounting' },
  { keys: 'ctrl+shift+r', path: '/reports/all' },
  { keys: 'ctrl+s', click: 'save' },
  { keys: 'ctrl+r', click: 'run' },
  { keys: 'ctrl+shift+x', click: 'cancel' },
  { keys: 'ctrl+shift+l', click: 'logout' },
  { keys: 'alt+x', focus: 'search' },
  { keys: 'ctrl+shift+h', click: 'help' },
  { keys: 'ctrl+n', click: 'next' },
  { keys: 'ctrl+p', click: 'prev' },
];
