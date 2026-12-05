import { TestBed } from '@angular/core/testing';
import { addUpTotalFor, dayMonthFormat, formatAmount, searchFilter, sortList, userDate, yesOrNo } from './app-filters';
import { filterList, limitTo, lowercase, orderByList, uppercase } from './collections';
import { formatDate } from './date-format';
import { GOLDEN_LISTS, GOLDEN_LOCALES, GOLDEN_ROWS } from './format-golden.data';
import { FormatService } from './format.service';
import { EN_US, LocaleData, currentLocaleData, loadLocaleData, setLocaleData } from './locale-data';
import { formatCurrency, formatNumber } from './number-format';

/* eslint-disable @typescript-eslint/no-explicit-any */

// The golden table was recorded from the original AngularJS filters in Asia/Kolkata (UTC+05:30). Date outputs depend on
// the machine's timezone, so pin it here: the spec then gives the same result on any developer machine and CI runner.
(globalThis as any).process.env['TZ'] = 'Asia/Kolkata';

/** Decodes the golden table's JSON encoding (undefined, NaN, ±Infinity, local dates, shared lists). */
function dec(v: any): any {
  if (v && typeof v === 'object') {
    if (Array.isArray(v)) return v.map(dec);
    if ('$u' in v) return undefined;
    if ('$nan' in v) return NaN;
    if ('$inf' in v) return v.$inf * Infinity;
    if ('$ms' in v) return v.$ms;
    if ('$ref' in v) return dec(GOLDEN_LISTS[v.$ref]);
    if ('$d' in v) return v.$d === 'invalid' ? new Date(NaN) : new (Date as any)(...v.$d);
    const o: any = {};
    for (const k of Object.keys(v)) o[k] = dec(v[k]);
    return o;
  }
  return v;
}

/** The same encoding for an output, to compare with the table. */
function enc(v: any): any {
  if (v === undefined) return { $u: 1 };
  if (typeof v === 'number' && isNaN(v)) return { $nan: 1 };
  if (v === Infinity || v === -Infinity) return { $inf: v > 0 ? 1 : -1 };
  if (v instanceof Date) {
    return isNaN(v.getTime())
      ? { $d: 'invalid' }
      : { $d: [v.getFullYear(), v.getMonth(), v.getDate(), v.getHours(), v.getMinutes(), v.getSeconds(), v.getMilliseconds()] };
  }
  if (Array.isArray(v)) return v.map(enc);
  if (v && typeof v === 'object') {
    const o: any = {};
    for (const k of Object.keys(v)) o[k] = enc(v[k]);
    return o;
  }
  return v;
}

const FUNCTIONS: Record<string, (row: { args: any[]; df?: string }) => any> = {
  number: ({ args }) => formatNumber(args[0], args[1]),
  currency: ({ args }) => formatCurrency(args[0], args[1], args[2]),
  date: ({ args }) => formatDate(args[0], args[1], args[2]),
  DateFormat: ({ args, df }) => userDate(args[0], df as string),
  DayMonthFormat: ({ args }) => dayMonthFormat(args[0]),
  FormatNumber: ({ args }) => formatAmount(args[0], args[1]),
  AddUpTotalFor: ({ args }) => addUpTotalFor(args[0], args[1], args[2], args[3]),
  SearchFilter: ({ args }) => searchFilter(args[0], args[1]),
  YesOrNo: ({ args }) => yesOrNo(args[0]),
  sort: ({ args }) => sortList(args[0]),
  lowercase: ({ args }) => lowercase(args[0]),
  uppercase: ({ args }) => uppercase(args[0]),
  limitTo: ({ args }) => limitTo(args[0], args[1], args[2]),
  filter: ({ args }) => filterList(args[0], args[1], args[2]),
  orderBy: ({ args }) => orderByList(args[0], args[1], args[2]),
};

describe('shared/format reproduces the original AngularJS filter output (golden table)', () => {
  afterEach(() => setLocaleData(null));

  it(`matches all ${GOLDEN_ROWS.length} recorded outputs (number, currency, date, app filters, lists) in every locale`, () => {
    const failures: string[] = [];
    for (const row of GOLDEN_ROWS) {
      setLocaleData(row.locale === 'builtin' ? null : (GOLDEN_LOCALES[row.locale] as LocaleData));
      const args = dec(row.args);
      let actual: any;
      try {
        actual = enc(FUNCTIONS[row.fn]({ args, df: row.df }));
      } catch {
        actual = { $error: 1 };
      }
      let expected = row.out;
      if (expected && typeof expected === 'object' && '$idx' in expected) {
        const source = enc(args[0]);
        expected = (expected.$idx as number[]).map((i) => source[i]);
      }
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        failures.push(`${row.fn} ${row.locale} ${JSON.stringify(row.args).slice(0, 120)} → ${JSON.stringify(actual)} ≠ ${JSON.stringify(expected)}`);
      }
    }
    expect(failures.slice(0, 10)).toEqual([]);
  });

  it('keeps user date formats like the original screens (dd MMMM yyyy, French month names)', () => {
    const d = new Date(2026, 0, 5, 14, 3, 7);
    expect(formatDate(d, 'dd MMMM yyyy')).toBe('05 January 2026');
    setLocaleData(GOLDEN_LOCALES['fr'] as LocaleData);
    expect(formatDate(d, 'dd MMMM yyyy')).toBe('05 janvier 2026');
    expect(formatNumber(1234.5, 2)).toBe('1' + (GOLDEN_LOCALES['fr'] as LocaleData).NUMBER_FORMATS.GROUP_SEP + '234,50');
  });

  it('loads locale files by code and falls back to en-us when a file is missing', async () => {
    await loadLocaleData('fr', async (url) => {
      expect(url).toBe('angular/i18n/locale_fr.json');
      return GOLDEN_LOCALES['fr'] as LocaleData;
    });
    expect(currentLocaleData().NUMBER_FORMATS.DECIMAL_SEP).toBe(',');
    await loadLocaleData('xx', async () => {
      throw new Error('404');
    });
    expect(currentLocaleData()).toBe(EN_US);
  });

  it('FormatService: dates for request bodies (falsy values unchanged), user format and language from storage', () => {
    localStorage.setItem('mifosX.dateformat', 'dd/MM/yyyy');
    localStorage.setItem('mifosX.Language', JSON.stringify({ name: 'Français', code: 'fr' }));
    const fmt = TestBed.inject(FormatService);
    expect(fmt.dateFormat).toBe('dd/MM/yyyy');
    expect(fmt.localeCode).toBe('fr');
    expect(fmt.dateOrValue(new Date(2026, 2, 4))).toBe('04/03/2026');
    expect(fmt.dateOrValue('')).toBe('');
    expect(fmt.dateOrValue(undefined)).toBeUndefined();
    expect(fmt.dateOrValue('10/diciembre/2026')).toBe('10/diciembre/2026');
    expect(fmt.date(new Date(2026, 2, 4), 'yyyy-MM-dd')).toBe('2026-03-04');
    expect(fmt.number(1234.5678, 2)).toBe('1,234.57');
    localStorage.removeItem('mifosX.dateformat');
    localStorage.removeItem('mifosX.Language');
  });
});
