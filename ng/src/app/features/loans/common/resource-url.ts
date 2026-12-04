/**
 * Request URLs built exactly like AngularJS 1.8 `$resource` + `$http`'s default parameter serialiser, so the typed API
 * services of the loans and accounting screens send byte-identical requests to the baseline:
 * - `:param` path segments are substituted (encoded like `encodeUriSegment`) or dropped with their leading slash;
 * - `@field` parameter defaults are read from the request body;
 * - the remaining parameters become the query string, keys sorted, null/undefined skipped, arrays repeated, values
 *   encoded like `encodeUriQuery` (spaces as `+`), trailing slashes removed from the path.
 *
 * (A local copy of the rules in `core/resource-factory.service.ts`, which the S11 screens no longer import; the build
 * notes list moving this into a central helper.)
 */
export type QueryValue = string | number | boolean | Date | null | undefined | readonly (string | number | boolean)[];
export type QueryParams = Readonly<Record<string, QueryValue>>;

/** AngularJS `encodeUriQuery`. */
export function encodeUriQuery(val: string, pctEncodeSpaces = false): string {
  return encodeURIComponent(val)
    .replace(/%40/gi, '@')
    .replace(/%3A/gi, ':')
    .replace(/%24/g, '$')
    .replace(/%2C/gi, ',')
    .replace(/%3B/gi, ';')
    .replace(/%20/g, pctEncodeSpaces ? '%20' : '+');
}

/** AngularJS `encodeUriSegment`. */
export function encodeUriSegment(val: string): string {
  return encodeUriQuery(val, true).replace(/%26/gi, '&').replace(/%3D/gi, '=').replace(/%2B/gi, '+');
}

function serializeValue(v: unknown): string {
  if (v !== null && typeof v === 'object') {
    return v instanceof Date ? v.toISOString() : JSON.stringify(v);
  }
  return String(v);
}

/** `$httpParamSerializer`: sorted keys, null/undefined skipped, arrays repeated. */
export function serializeQuery(params: QueryParams): string {
  const parts: string[] = [];
  for (const key of Object.keys(params).sort()) {
    const value = params[key];
    if (value === null || value === undefined) {
      continue;
    }
    const values: readonly unknown[] = Array.isArray(value) ? value : [value];
    for (const v of values) {
      parts.push(encodeUriQuery(key) + '=' + encodeUriQuery(serializeValue(v)));
    }
  }
  return parts.join('&');
}

function lookupDottedPath(obj: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((o, key) => (o !== null && o !== undefined ? (o as Record<string, unknown>)[key] : undefined), obj);
}

/**
 * The final URL of a `$resource` call: `template` (e.g. `/loans/:loanId/:resourceType`), the resource's parameter
 * defaults (`{loanId: '@loanId'}` reads the body), the call's parameters, and the request body.
 */
export function resourceUrl(template: string, params: QueryParams = {}, defaults: QueryParams = {}, body?: unknown): string {
  const all: Record<string, QueryValue> = {};
  for (const [key, value] of Object.entries(defaults)) {
    all[key] = typeof value === 'string' && value.charAt(0) === '@' ? (lookupDottedPath(body, value.slice(1)) as QueryValue) : value;
  }
  Object.assign(all, params);

  const urlParams: Record<string, boolean> = {};
  for (const param of template.split(/\W/)) {
    if (param && !/^\d+$/.test(param) && new RegExp('(^|[^\\\\]):' + param + '(\\W|$)').test(template)) {
      urlParams[param] = new RegExp('\\?.*=:' + param + '(?:\\W|$)').test(template);
    }
  }
  let url = template;
  for (const [urlParam, isQueryParamValue] of Object.entries(urlParams)) {
    const val = Object.prototype.hasOwnProperty.call(all, urlParam) ? all[urlParam] : undefined;
    if (val !== undefined && val !== null) {
      const encoded = isQueryParamValue ? encodeUriQuery(String(val), true) : encodeUriSegment(String(val));
      url = url.replace(new RegExp(':' + urlParam + '(\\W|$)', 'g'), (_m, p1: string) => encoded + p1);
    } else {
      url = url.replace(new RegExp('(/?):' + urlParam + '(\\W|$)', 'g'), (_m, leading: string, tail: string) =>
        tail.charAt(0) === '/' ? tail : leading + tail,
      );
    }
  }
  url = url.replace(/\/+$/, '') || '/';
  url = url.replace(/\/\.(?=\w+($|\?))/, '.').replace(/\/\\\./, '/.');
  const query: Record<string, QueryValue> = {};
  for (const [key, value] of Object.entries(all)) {
    if (!(key in urlParams)) {
      query[key] = value;
    }
  }
  const qs = serializeQuery(query);
  return qs ? url + (url.indexOf('?') >= 0 ? '&' : '?') + qs : url;
}
