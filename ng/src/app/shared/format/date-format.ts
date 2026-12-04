import { DateTimeFormats, LocaleData, currentLocaleData } from './locale-data';

/**
 * Date output identical to the original app's `date` filter (AngularJS 1.8 rules): format tokens `yyyy yy y MMMM MMM
 * MM M LLLL dd d HH H hh h mm m ss s sss EEEE EEE a Z ww w G..GGGG`, quoted literals, named formats from the locale
 * (`mediumDate` by default), ISO strings and millisecond numbers accepted, and anything that is not a valid date
 * returned unchanged.
 */

type Getter = (date: Date, formats: DateTimeFormats, offset: number) => string;

const ZERO_CHAR = '0';
const NUMBER_STRING = /^-?\d+$/;
const R_ISO8601_STR = /^(\d{4})-?(\d\d)-?(\d\d)(?:T(\d\d)(?::?(\d\d)(?::?(\d\d)(?:\.(\d+))?)?)?(Z|([+-])(\d\d):?(\d\d))?)?$/;
const DATE_FORMATS_SPLIT = /((?:[^yMLdHhmsaZEwG']+)|(?:'(?:[^']|'')*')|(?:E+|y+|M+|L+|d+|H+|h+|m+|s+|a|Z|G+|w+))([\s\S]*)/;

const toInt = (s: string | number): number => parseInt(String(s), 10);

function padNumber(value: number, digits: number, trim?: boolean, negWrap?: boolean): string {
  let neg = '';
  let num = value;
  if (num < 0 || (negWrap && num <= 0)) {
    if (negWrap) {
      num = -num + 1;
    } else {
      num = -num;
      neg = '-';
    }
  }
  let text = '' + num;
  while (text.length < digits) text = ZERO_CHAR + text;
  if (trim) {
    text = text.substr(text.length - digits);
  }
  return neg + text;
}

type DatePart = 'FullYear' | 'Month' | 'Date' | 'Hours' | 'Minutes' | 'Seconds' | 'Milliseconds' | 'Day';

function part(date: Date, name: DatePart): number {
  switch (name) {
    case 'FullYear':
      return date.getFullYear();
    case 'Month':
      return date.getMonth();
    case 'Date':
      return date.getDate();
    case 'Hours':
      return date.getHours();
    case 'Minutes':
      return date.getMinutes();
    case 'Seconds':
      return date.getSeconds();
    case 'Milliseconds':
      return date.getMilliseconds();
    case 'Day':
      return date.getDay();
  }
}

function dateGetter(name: DatePart, size: number, offset = 0, trim?: boolean, negWrap?: boolean): Getter {
  return (date) => {
    let value = part(date, name);
    if (offset > 0 || value > -offset) {
      value += offset;
    }
    if (value === 0 && offset === -12) value = 12;
    return padNumber(value, size, trim, negWrap);
  };
}

function dateStrGetter(name: 'Month' | 'Day', shortForm?: boolean, standAlone?: boolean): Getter {
  return (date, formats) => {
    const value = part(date, name);
    const key = ((standAlone ? 'STANDALONE' : '') + (shortForm ? 'SHORT' : '') + name).toUpperCase();
    return (formats[key] as string[])[value];
  };
}

function timeZoneGetter(_date: Date, _formats: DateTimeFormats, offset: number): string {
  const zone = -1 * offset;
  let paddedZone = zone >= 0 ? '+' : '';
  paddedZone += padNumber(Math[zone > 0 ? 'floor' : 'ceil'](zone / 60), 2) + padNumber(Math.abs(zone % 60), 2);
  return paddedZone;
}

function getFirstThursdayOfYear(year: number): Date {
  const dayOfWeekOnFirst = new Date(year, 0, 1).getDay();
  return new Date(year, 0, (dayOfWeekOnFirst <= 4 ? 5 : 12) - dayOfWeekOnFirst);
}

function getThursdayThisWeek(datetime: Date): Date {
  return new Date(datetime.getFullYear(), datetime.getMonth(), datetime.getDate() + (4 - datetime.getDay()));
}

function weekGetter(size: number): Getter {
  return (date) => {
    const firstThurs = getFirstThursdayOfYear(date.getFullYear());
    const thisThurs = getThursdayThisWeek(date);
    const diff = +thisThurs - +firstThurs;
    return padNumber(1 + Math.round(diff / 6.048e8), size);
  };
}

const ampmGetter: Getter = (date, formats) => (formats['AMPMS'] as string[])[date.getHours() < 12 ? 0 : 1];
const eraGetter: Getter = (date, formats) => (formats['ERAS'] as string[])[date.getFullYear() <= 0 ? 0 : 1];
const longEraGetter: Getter = (date, formats) => (formats['ERANAMES'] as string[])[date.getFullYear() <= 0 ? 0 : 1];

const DATE_FORMATS: Record<string, Getter> = {
  yyyy: dateGetter('FullYear', 4, 0, false, true),
  yy: dateGetter('FullYear', 2, 0, true, true),
  y: dateGetter('FullYear', 1, 0, false, true),
  MMMM: dateStrGetter('Month'),
  MMM: dateStrGetter('Month', true),
  MM: dateGetter('Month', 2, 1),
  M: dateGetter('Month', 1, 1),
  LLLL: dateStrGetter('Month', false, true),
  dd: dateGetter('Date', 2),
  d: dateGetter('Date', 1),
  HH: dateGetter('Hours', 2),
  H: dateGetter('Hours', 1),
  hh: dateGetter('Hours', 2, -12),
  h: dateGetter('Hours', 1, -12),
  mm: dateGetter('Minutes', 2),
  m: dateGetter('Minutes', 1),
  ss: dateGetter('Seconds', 2),
  s: dateGetter('Seconds', 1),
  sss: dateGetter('Milliseconds', 3),
  EEEE: dateStrGetter('Day'),
  EEE: dateStrGetter('Day', true),
  a: ampmGetter,
  Z: timeZoneGetter,
  ww: weekGetter(2),
  w: weekGetter(1),
  G: eraGetter,
  GG: eraGetter,
  GGG: eraGetter,
  GGGG: longEraGetter,
};

const ALL_COLONS = /:/g;

function timezoneToOffset(timezone: string, fallback: number): number {
  const tz = timezone.replace(ALL_COLONS, '');
  const requestedTimezoneOffset = Date.parse('Jan 01, 1970 00:00:00 ' + tz) / 60000;
  return isNaN(requestedTimezoneOffset) ? fallback : requestedTimezoneOffset;
}

function addDateMinutes(date: Date, minutes: number): Date {
  const out = new Date(date.getTime());
  out.setMinutes(out.getMinutes() + minutes);
  return out;
}

function convertTimezoneToLocal(date: Date, timezone: string, reverse: boolean): Date {
  const sign = reverse ? -1 : 1;
  const dateTimezoneOffset = date.getTimezoneOffset();
  const timezoneOffset = timezoneToOffset(timezone, dateTimezoneOffset);
  return addDateMinutes(date, sign * (timezoneOffset - dateTimezoneOffset));
}

/** An ISO 8601 date(-time) string as a Date (local time unless it carries a zone); other strings unchanged. */
function jsonStringToDate(text: string): Date | string {
  const match = text.match(R_ISO8601_STR);
  if (!match) {
    return text;
  }
  const date = new Date(0);
  let tzHour = 0;
  let tzMin = 0;
  if (match[9]) {
    tzHour = toInt(match[9] + match[10]);
    tzMin = toInt(match[9] + match[11]);
  }
  if (match[8]) {
    date.setUTCFullYear(toInt(match[1]), toInt(match[2]) - 1, toInt(match[3]));
  } else {
    date.setFullYear(toInt(match[1]), toInt(match[2]) - 1, toInt(match[3]));
  }
  const h = toInt(match[4] || 0) - tzHour;
  const m = toInt(match[5] || 0) - tzMin;
  const s = toInt(match[6] || 0);
  const ms = Math.round(parseFloat('0.' + (match[7] || 0)) * 1000);
  if (match[8]) {
    date.setUTCHours(h, m, s, ms);
  } else {
    date.setHours(h, m, s, ms);
  }
  return date;
}

/**
 * The `date` filter: `value` may be a Date, milliseconds (number or numeric string) or an ISO string; `format` a
 * pattern or a named locale format. Values that are not valid dates are returned as they are.
 */
export function formatDate<T>(value: T, format?: string | null, timezone?: string, locale: LocaleData = currentLocaleData()): string | T {
  const formats = locale.DATETIME_FORMATS;
  let fmt: string | null = format || 'mediumDate';
  const named = formats[fmt];
  fmt = typeof named === 'string' && named ? named : fmt;

  let date: unknown = value;
  if (typeof date === 'string') {
    date = NUMBER_STRING.test(date) ? toInt(date) : jsonStringToDate(date);
  }
  if (typeof date === 'number') {
    date = new Date(date);
  }
  if (!(date instanceof Date) || !isFinite(date.getTime())) {
    return date as T;
  }

  const parts: string[] = [];
  while (fmt) {
    const match = DATE_FORMATS_SPLIT.exec(fmt);
    if (match) {
      parts.push(match[1]);
      fmt = match[2];
    } else {
      parts.push(fmt);
      fmt = null;
    }
  }

  let d: Date = date;
  let dateTimezoneOffset = d.getTimezoneOffset();
  if (timezone) {
    dateTimezoneOffset = timezoneToOffset(timezone, dateTimezoneOffset);
    d = convertTimezoneToLocal(d, timezone, true);
  }
  let text = '';
  for (const token of parts) {
    const fn = Object.prototype.hasOwnProperty.call(DATE_FORMATS, token) ? DATE_FORMATS[token] : undefined;
    text += fn ? fn(d, formats, dateTimezoneOffset) : token === "''" ? "'" : token.replace(/(^'|'$)/g, '').replace(/''/g, "'");
  }
  return text;
}
