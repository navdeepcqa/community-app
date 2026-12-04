import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { TranslateLoader } from '@ngx-translate/core';
import { Observable } from 'rxjs';

/**
 * BR-5: translations come from the same files as the original app's angular-translate static loader:
 * `global-translations/locale-<code>.json`, fallback language `en`. The files are fetched with HttpBackend, so the
 * request skips the API interceptor like the original loader.
 */
@Injectable()
export class LegacyFilesTranslateLoader implements TranslateLoader {
  private readonly http = new HttpClient(inject(HttpBackend));

  getTranslation(lang: string): Observable<Record<string, string>> {
    return this.http.get<Record<string, string>>(`global-translations/locale-${lang}.json`);
  }
}
