import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { TranslateLoader, TranslateService } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import { LegacyBridgeService } from './legacy-bridge.service';
import { LocalStorageService } from './local-storage.service';

/**
 * BR-5: translations come from the same files as angular-translate (`useStaticFilesLoader` in initialTasks.js):
 * `global-translations/locale-<code>.json`, fallback language `en`.
 * During the hybrid the table angular-translate already loaded is reused (no second download of the ~330 kB file);
 * otherwise the file is fetched with HttpBackend, so the request skips the API interceptor like the legacy loader.
 */
@Injectable()
export class LegacyFilesTranslateLoader implements TranslateLoader {
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly bridge = inject(LegacyBridgeService);

  getTranslation(lang: string): Observable<Record<string, string>> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const legacy = this.bridge.get<any>('$translate');
    const table = legacy?.getTranslationTable?.(lang);
    if (table && Object.keys(table).length > 0) {
      return of(table as Record<string, string>);
    }
    return this.http.get<Record<string, string>>(`global-translations/locale-${lang}.json`);
  }
}

/**
 * Started when the first migrated screen opens (not at boot, so start-up downloads stay as on the baseline).
 * Keeps ngx-translate on the same language as the legacy app: the stored `Language` at start, then every
 * `$translateChangeSuccess` (the user menu calls `translate.use(code)` in MainController.changeLang).
 */
@Injectable()
export class LanguageSyncService {
  private readonly translate = inject(TranslateService);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly storage = inject(LocalStorageService);
  private started = false;

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    this.translate.setFallbackLang('en').subscribe({ error: () => undefined });
    this.translate.use(this.storage.languageCode()).subscribe({ error: () => undefined });
    this.bridge.on('$translateChangeSuccess', (_event: unknown, data: { language?: string }) => {
      if (data?.language) {
        this.translate.use(data.language).subscribe({ error: () => undefined });
      }
    });
  }
}
