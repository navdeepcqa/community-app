/**
 * Locale data for dates and numbers: the AngularJS `$locale` shape, read from the same files the original app loaded
 * through tmhDynamicLocale (`angular/i18n/locale_<code>.json`, generated from angular-locale_<code>.js by
 * ng/tools/locales-to-json.mjs). The built-in default is AngularJS's en-us `$locale`.
 */

/** One `NUMBER_FORMATS.PATTERNS` entry (0 = decimal, 1 = currency). */
export interface NumberPattern {
  gSize: number;
  lgSize: number;
  maxFrac: number;
  minFrac: number;
  minInt: number;
  negPre: string;
  negSuf: string;
  posPre: string;
  posSuf: string;
}

export interface NumberFormats {
  CURRENCY_SYM: string;
  DECIMAL_SEP: string;
  GROUP_SEP: string;
  PATTERNS: NumberPattern[];
}

/** `DATETIME_FORMATS`: name arrays (MONTH, SHORTDAY, …) and named formats (mediumDate, short, …). */
export type DateTimeFormats = Record<string, string | string[] | number | number[]>;

export interface LocaleData {
  DATETIME_FORMATS: DateTimeFormats;
  NUMBER_FORMATS: NumberFormats;
  id?: string;
  localeID?: string;
}

/** AngularJS 1.8 built-in `$locale` (en-us). */
export const EN_US: LocaleData = {
  DATETIME_FORMATS: {
    AMPMS: ['AM', 'PM'],
    DAY: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    ERANAMES: ['Before Christ', 'Anno Domini'],
    ERAS: ['BC', 'AD'],
    FIRSTDAYOFWEEK: 6,
    MONTH: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    SHORTDAY: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    SHORTMONTH: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    STANDALONEMONTH: [
      'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
    ],
    WEEKENDRANGE: [5, 6],
    fullDate: 'EEEE, MMMM d, y',
    longDate: 'MMMM d, y',
    medium: 'MMM d, y h:mm:ss a',
    mediumDate: 'MMM d, y',
    mediumTime: 'h:mm:ss a',
    short: 'M/d/yy h:mm a',
    shortDate: 'M/d/yy',
    shortTime: 'h:mm a',
  },
  NUMBER_FORMATS: {
    CURRENCY_SYM: '$',
    DECIMAL_SEP: '.',
    GROUP_SEP: ',',
    PATTERNS: [
      { gSize: 3, lgSize: 3, maxFrac: 3, minFrac: 0, minInt: 1, negPre: '-', negSuf: '', posPre: '', posSuf: '' },
      { gSize: 3, lgSize: 3, maxFrac: 2, minFrac: 2, minInt: 1, negPre: '-¤', negSuf: '', posPre: '¤', posSuf: '' },
    ],
  },
  id: 'en-us',
  localeID: 'en_US',
};

let current: LocaleData = EN_US;

/** The locale the formatters use (the user's language; en-us until a locale file is loaded). */
export function currentLocaleData(): LocaleData {
  return current;
}

/** Replaces the locale data; `null` restores the built-in en-us data. */
export function setLocaleData(data: LocaleData | null): void {
  current = data ?? EN_US;
}

/** The file holding a language's locale data (same URL the original app requested). */
export function localeDataUrl(code: string): string {
  return `angular/i18n/locale_${code}.json`;
}

/**
 * Loads and activates a language's locale data (tmhDynamicLocale.set(code)); a missing file falls back to en-us, as
 * the original app kept its default `$locale` when the script was not found.
 */
export async function loadLocaleData(code: string, fetchJson: (url: string) => Promise<LocaleData> = defaultFetchJson): Promise<void> {
  try {
    setLocaleData(await fetchJson(localeDataUrl(code)));
  } catch {
    setLocaleData(null);
  }
}

async function defaultFetchJson(url: string): Promise<LocaleData> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url}: ${response.status}`);
  }
  return (await response.json()) as LocaleData;
}
