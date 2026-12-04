import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { loadLocaleData } from '../shared/format/locale-data';
import { LocalStorageService } from './local-storage.service';

/** app/scripts/models/Langs.js */
export interface Lang {
  name: string;
  code: string;
}

export const LANGS: Lang[] = [
  { name: 'English', code: 'en' },
  { name: 'Français', code: 'fr' },
  { name: 'Español', code: 'es' },
  { name: 'Português', code: 'pt' },
  { name: 'Čeština', code: 'cs' },
  { name: '中文', code: 'zh_CN' },
  { name: 'हिंदी', code: 'hi' },
  { name: 'ქართული', code: 'ka' },
  { name: 'ພາສາລາວ', code: 'lo' },
  { name: 'tiếng Việt', code: 'vi' },
  { name: 'မြန်မာ', code: 'my_MM' },
  { name: 'ဇော်ဂျီ', code: 'my' },
  { name: 'አማርኛ', code: 'et' },
  { name: 'తెలుగు', code: 'te' },
];


export const DEFAULT_DATE_FORMAT = 'dd MMMM yyyy';

/**
 * The user's language and date format (MainController's `optlang`, `dateformat`/`df`/`dft`, `changeLang`, `setDf`,
 * `updateDf`): the translation table (ngx-translate) and the locale data of the formatting module follow the language;
 * both are stored under the original keys (`Language`, `dateformat`).
 */
@Injectable({ providedIn: 'root' })
export class LocaleService {
  private readonly storage = inject(LocalStorageService);
  private readonly translate = inject(TranslateService);

  readonly langs: Lang[] = LANGS;
  /** The chosen language of the user menu. */
  optlang: Lang = LANGS[0];
  /** The user's date format, `df` (same) and `dft` (with time). */
  dateformat = DEFAULT_DATE_FORMAT;
  df = DEFAULT_DATE_FORMAT;
  dft = DEFAULT_DATE_FORMAT + ' HH:mm:ss';

  constructor() {
    this.setDf();
  }

  /** Start-up: the stored language's locale data and translations, before the first screen renders. */
  async init(): Promise<void> {
    const code = this.languageCode();
    await loadLocaleData(code);
    this.translate.setFallbackLang('en').subscribe({ error: () => undefined });
    await firstValueFrom(this.translate.use(code)).catch(() => undefined);
  }

  /** The stored language code (`Language` key), `en` by default. */
  languageCode(): string {
    return this.storage.languageCode();
  }

  /** The stored date format (`dateformat` key), as the screens read it for request bodies and dates. */
  storedDateFormat(): string {
    return this.storage.dateFormat();
  }

  /** MainController start-up: the stored language (or English) becomes the current one. */
  initLanguage(): void {
    const stored = this.storage.get<Lang>('Language');
    const match = stored && typeof stored === 'object' ? this.langs.find((l) => l.code == stored.code) : undefined;
    this.optlang = match ?? this.langs[0];
    this.loadLocale(this.optlang.code);
    this.useLanguage(this.optlang.code);
  }

  /** `scope.changeLang(lang)` (user menu). */
  changeLang(lang: Lang): void {
    this.useLanguage(lang.code);
    this.storage.set('Language', lang);
    this.loadLocale(lang.code);
    this.optlang = lang;
  }

  /** `scope.setDf()` */
  setDf(): void {
    const stored = this.storage.get<string>('dateformat');
    if (stored) {
      this.dateformat = String(stored);
    } else {
      this.storage.set('dateformat', DEFAULT_DATE_FORMAT);
      this.dateformat = DEFAULT_DATE_FORMAT;
    }
    this.df = this.dateformat;
    this.dft = this.dateformat + ' ' + 'HH:mm:ss';
  }

  /** `scope.updateDf(format)` (user settings). */
  updateDf(dateFormat: string): void {
    this.storage.set('dateformat', dateFormat);
    this.dateformat = dateFormat;
    this.setDf();
  }

  /** `$translate.use(code)`. */
  private useLanguage(code: string): void {
    this.translate.use(code).subscribe({ error: () => undefined });
  }

  /** `tmhDynamicLocale.set(code)`: dates and numbers follow the language. */
  private loadLocale(code: string): void {
    void loadLocaleData(code);
  }
}
