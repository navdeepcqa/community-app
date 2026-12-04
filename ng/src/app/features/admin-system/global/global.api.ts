import { Injectable, inject } from '@angular/core';
import { GlobalConfiguration } from '../acctnum/acctnum.api';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export type { GlobalConfiguration } from '../acctnum/acctnum.api';

export interface CacheEntry {
  cacheType: { id: number; code: string; value: string };
  enabled: boolean;
}

/** `/configurations` and `/caches` (legacy `configurationResource`, `cacheResource`). */
@Injectable({ providedIn: 'root' })
export class GlobalConfigApi {
  private readonly http = inject(ApiHttp);

  list(): QuietObservable<{ globalConfiguration: GlobalConfiguration[] }> {
    return this.http.get<{ globalConfiguration: GlobalConfiguration[] }>(['configurations']);
  }

  get(id: string | number | undefined): QuietObservable<GlobalConfiguration> {
    return this.http.get<GlobalConfiguration>(['configurations', id]);
  }

  /** `PUT /configurations/:id` (enable/disable). */
  setEnabled(id: string | number | undefined, enabled: boolean): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['configurations', id], { enabled: enabled ? 'true' : 'false' });
  }

  /**
   * `PUT /configurations/:id?resourceType=configurations` (edit value): the legacy call passed `resourceType` as a
   * parameter the URL does not use, so it went into the query string.
   */
  updateValue(id: string | number | undefined, body: { value?: number; stringValue?: string }): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['configurations', id], body, { resourceType: 'configurations' });
  }

  caches(): QuietObservable<CacheEntry[]> {
    return this.http.get<CacheEntry[]>(['caches']);
  }

  /** `PUT /caches` with `cacheType` 2 (enable) or 1 (disable). */
  setCache(cacheType: 1 | 2): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['caches'], { cacheType });
  }
}
