/**
 * Helpers of the product create wizards (loan, savings, share, fixed and recurring deposit).
 *
 * The last wizard step shows a summary built while the user fills the form: every select copies the chosen option's
 * label into the summary object (`$rootScope.formValue` in CreateLoanProductController.js, used by all wizards).
 */

/** An option list entry as Fineract sends it (`id`/`code` + `value`/`name`). */
export type OptionLike = object;

/**
 * Writes the label of the option whose `findattr` equals `model` (strict `===`) to `target.<path>`. Missing objects on
 * the path are created first, like an AngularJS assignment; when no option matches nothing is written (the legacy
 * lookup threw at that point and the assignment was skipped).
 */
export function setSummary(
  target: object | null | undefined,
  path: string,
  options: readonly unknown[] | null | undefined,
  model: unknown,
  findattr = 'id',
  retAttr = 'value',
): void {
  if (!target) {
    return;
  }
  const keys = path.split('.');
  let node = target as Record<string, unknown>;
  for (const key of keys.slice(0, -1)) {
    if (node[key] === null || node[key] === undefined) {
      node[key] = {};
    } else if (typeof node[key] !== 'object') {
      // A form value (e.g. a term type id) sits on the path: the legacy sloppy-mode assignment did nothing.
      return;
    }
    node = node[key] as Record<string, unknown>;
  }
  const match = (options ?? []).find((o) => (o as Record<string, unknown>)[findattr] === model) as Record<string, unknown> | undefined;
  if (match) {
    node[keys[keys.length - 1]] = match[retAttr];
  }
}

/** `target.<path> = value` with missing objects on the path created (an AngularJS assignment in a template). */
export function setSummaryValue(target: object | null | undefined, path: string, value: unknown): void {
  if (!target) {
    return;
  }
  const keys = path.split('.');
  let node = target as Record<string, unknown>;
  for (const key of keys.slice(0, -1)) {
    if (node[key] === null || node[key] === undefined) {
      node[key] = {};
    } else if (typeof node[key] !== 'object') {
      return;
    }
    node = node[key] as Record<string, unknown>;
  }
  node[keys[keys.length - 1]] = value;
}

/** `angular.copy` for the plain form data the wizards copy into their summary. */
export function deepCopy<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (value instanceof Date) {
    return new Date(value.getTime()) as T;
  }
  if (Array.isArray(value)) {
    return value.map((v) => deepCopy(v)) as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = deepCopy(v);
  }
  return out as T;
}

/**
 * The wizards kept their summary in step with the form through a deep `$watch('formData')` that did
 * `angular.extend(summary, formData)`; called on every change-detection pass, this does the same.
 */
export function extendSummary(summary: object, formData: object): void {
  Object.assign(summary, formData);
}
