/**
 * BR-1: where API calls go and for which tenant. Port of `defineHeaders` in app/scripts/initialTasks.js.
 *
 * - On *.mifos.io the tenant is the first host label (`demo` → `default`) and the host is the page host.
 * - Elsewhere the API host is `https://<page host[:port]>` unless `?baseApiUrl=` is given; the tenant is `default`
 *   unless `?tenantIdentifier=` is given.
 * Like the legacy code, the API host is always `https://` + hostname[:port] of the chosen URL.
 */
export interface ApiConfig {
  /** Origin prefixed to `/fineract-provider/...` paths, e.g. `https://localhost:8443`. */
  host: string;
  /** Value of the `Fineract-Platform-TenantId` header. */
  tenantId: string;
}

export const API_VERSION_PATH = '/fineract-provider/api/v1';

/** Same parsing as the legacy global `QueryParameters` (split on & and =, `unescape` the value). */
export function parseQueryParameters(search: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (search) {
    for (const pair of search.slice(1).split('&')) {
      const [key, value] = pair.split('=');
      result[key] = value === undefined ? 'undefined' : decodeURIComponentSafe(value);
    }
  }
  return result;
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function hostOf(url: string): { hostname: string; port: string } {
  const a = new URL(url, 'https://placeholder.invalid');
  return { hostname: a.hostname, port: a.port };
}

export function computeApiConfig(pageUrl: string, search: string): ApiConfig {
  const page = hostOf(pageUrl);
  const query = parseQueryParameters(search);

  if (page.hostname.indexOf('mifos.io') >= 0) {
    const first = page.hostname.split('.')[0];
    return { host: 'https://' + page.hostname, tenantId: first === 'demo' ? 'default' : first };
  }

  let baseApiUrl = 'https://demo.mifos.io';
  if (page.hostname !== '') {
    baseApiUrl = 'https://' + page.hostname + (page.port ? ':' + page.port : '');
  }
  if (query['baseApiUrl']) {
    baseApiUrl = query['baseApiUrl'];
  }
  const api = hostOf(baseApiUrl);
  return {
    host: 'https://' + api.hostname + (api.port ? ':' + api.port : ''),
    tenantId: query['tenantIdentifier'] || 'default',
  };
}

/** The configuration for the current page. */
export function currentApiConfig(): ApiConfig {
  return computeApiConfig(window.location.href, window.location.search);
}

/** The API host and tenant chosen at start-up, as the original app kept them on `$rootScope`. */
export function apiHost(): { hostUrl: string; tenantIdentifier: string } {
  const api = currentApiConfig();
  return { hostUrl: api.host, tenantIdentifier: api.tenantId };
}
