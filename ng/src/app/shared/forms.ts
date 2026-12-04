/**
 * Small form helpers shared by the screens (AngularJS `ng-options` / `ng-autofocus` behaviour).
 */

/**
 * `<select ng-options>` equality for `[compareWith]`: the placeholder option (`value=""`) is selected for
 * undefined/null/'' models, like AngularJS, and options match by value.
 */
export function sameOption(a: unknown, b: unknown): boolean {
  const empty = (v: unknown) => v === null || v === undefined || v === '';
  return a === b || (empty(a) && empty(b));
}

/** `[compareWith]` where only an undefined or null model selects the empty option (`''` is a value of its own). */
export function sameValue(a: unknown, b: unknown): boolean {
  return a === b || (a == null && b == null);
}

/** Focuses the first matching element of a screen after it renders, like the legacy `ng-autofocus="true"`. */
export function autofocus(host: HTMLElement, selector = 'input'): void {
  setTimeout(() => host.querySelector<HTMLElement>(selector)?.focus());
}
