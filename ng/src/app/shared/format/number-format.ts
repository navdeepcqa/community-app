import { LocaleData, NumberPattern, currentLocaleData } from './locale-data';

/**
 * Number and currency output identical to the original app's `number` and `currency` filters (AngularJS 1.8 rules:
 * decimal-string rounding half up, locale grouping/decimal separators, default fraction size from the locale pattern,
 * `''` for non-numbers, `null`/`undefined` passed through).
 */

const MAX_DIGITS = 22;
const DECIMAL_SEP = '.';
const ZERO_CHAR = '0';

interface ParsedNumber {
  /** digits without leading/trailing zeros */
  d: number[];
  /** exponent */
  e: number;
  /** number of integer digits */
  i: number;
}

/** Splits the decimal string of a number into its digits (no floating-point arithmetic involved). */
function parse(numStr: string): ParsedNumber {
  let exponent = 0;
  let digits: number[];
  let numberOfIntegerDigits: number;
  let i: number;
  let zeros: number;

  if ((numberOfIntegerDigits = numStr.indexOf(DECIMAL_SEP)) > -1) {
    numStr = numStr.replace(DECIMAL_SEP, '');
  }
  if ((i = numStr.search(/e/i)) > 0) {
    if (numberOfIntegerDigits < 0) numberOfIntegerDigits = i;
    numberOfIntegerDigits += +numStr.slice(i + 1);
    numStr = numStr.substring(0, i);
  } else if (numberOfIntegerDigits < 0) {
    numberOfIntegerDigits = numStr.length;
  }
  for (i = 0; numStr.charAt(i) === ZERO_CHAR; i++) {
    /* count leading zeros */
  }
  if (i === (zeros = numStr.length)) {
    digits = [0];
    numberOfIntegerDigits = 1;
  } else {
    zeros--;
    while (numStr.charAt(zeros) === ZERO_CHAR) zeros--;
    numberOfIntegerDigits -= i;
    digits = [];
    for (let j = 0; i <= zeros; i++, j++) {
      digits[j] = +numStr.charAt(i);
    }
  }
  if (numberOfIntegerDigits > MAX_DIGITS) {
    digits = digits.splice(0, MAX_DIGITS - 1);
    exponent = numberOfIntegerDigits - 1;
    numberOfIntegerDigits = 1;
  }
  return { d: digits, e: exponent, i: numberOfIntegerDigits };
}

/** Rounds the parsed digits in place to `fractionSize` (or the pattern's min/max fraction when undefined). */
function roundNumber(parsed: ParsedNumber, fractionSize: number | string | undefined, minFrac: number, maxFrac: number): void {
  const digits = parsed.d;
  let fractionLen = digits.length - parsed.i;
  const size = fractionSize === undefined ? Math.min(Math.max(minFrac, fractionLen), maxFrac) : +fractionSize;
  let roundAt = size + parsed.i;
  const digit = digits[roundAt];

  if (roundAt > 0) {
    digits.splice(Math.max(parsed.i, roundAt));
    for (let j = roundAt; j < digits.length; j++) {
      digits[j] = 0;
    }
  } else {
    fractionLen = Math.max(0, fractionLen);
    parsed.i = 1;
    digits.length = Math.max(1, (roundAt = size + 1));
    digits[0] = 0;
    for (let i = 1; i < roundAt; i++) digits[i] = 0;
  }

  if (digit >= 5) {
    if (roundAt - 1 < 0) {
      for (let k = 0; k > roundAt; k--) {
        digits.unshift(0);
        parsed.i++;
      }
      digits.unshift(1);
      parsed.i++;
    } else {
      digits[roundAt - 1]++;
    }
  }

  for (; fractionLen < Math.max(0, size); fractionLen++) digits.push(0);

  const carry = digits.reduceRight((c, d, i, all) => {
    const v = d + c;
    all[i] = v % 10;
    return Math.floor(v / 10);
  }, 0);
  if (carry) {
    digits.unshift(carry);
    parsed.i++;
  }
}

/** AngularJS `formatNumber(number, pattern, groupSep, decimalSep, fractionSize)`. */
export function formatNumberPattern(
  number: unknown,
  pattern: NumberPattern,
  groupSep: string,
  decimalSep: string,
  fractionSize?: number | string,
): string {
  if (!(typeof number === 'string' || typeof number === 'number') || isNaN(number as number)) return '';

  const value = number as number;
  const isInfinity = !isFinite(value);
  let isZero = false;
  const numStr = Math.abs(value) + '';
  let formattedText = '';

  if (isInfinity) {
    formattedText = '∞';
  } else {
    const parsed = parse(numStr);
    roundNumber(parsed, fractionSize, pattern.minFrac, pattern.maxFrac);

    let digits = parsed.d;
    let integerLen = parsed.i;
    const exponent = parsed.e;
    let decimals: number[];
    isZero = digits.reduce((zero, d) => zero && !d, true);

    while (integerLen < 0) {
      digits.unshift(0);
      integerLen++;
    }
    if (integerLen > 0) {
      decimals = digits.splice(integerLen, digits.length);
    } else {
      decimals = digits;
      digits = [0];
    }

    const groups: string[] = [];
    if (digits.length >= pattern.lgSize) {
      groups.unshift(digits.splice(-pattern.lgSize, digits.length).join(''));
    }
    while (digits.length > pattern.gSize) {
      groups.unshift(digits.splice(-pattern.gSize, digits.length).join(''));
    }
    if (digits.length) {
      groups.unshift(digits.join(''));
    }
    formattedText = groups.join(groupSep);

    if (decimals.length) {
      formattedText += decimalSep + decimals.join('');
    }
    if (exponent) {
      formattedText += 'e+' + exponent;
    }
  }
  if (value < 0 && !isZero) {
    return pattern.negPre + formattedText + pattern.negSuf;
  }
  return pattern.posPre + formattedText + pattern.posSuf;
}

/**
 * The `number` filter: `''` for anything that is not a number or numeric string, `null`/`undefined` unchanged,
 * otherwise grouped with the locale separators, up to 3 decimals (or exactly `fractionSize`).
 */
export function formatNumber<T>(value: T, fractionSize?: number | string, locale: LocaleData = currentLocaleData()): string | (T & (null | undefined)) {
  if (value == null) {
    return value as T & (null | undefined);
  }
  const formats = locale.NUMBER_FORMATS;
  return formatNumberPattern(value, formats.PATTERNS[0], formats.GROUP_SEP, formats.DECIMAL_SEP, fractionSize);
}

/** The `currency` filter (symbol defaults to the locale's `CURRENCY_SYM`, fraction size to the currency pattern). */
export function formatCurrency<T>(
  amount: T,
  currencySymbol?: string,
  fractionSize?: number | string,
  locale: LocaleData = currentLocaleData(),
): string | (T & (null | undefined)) {
  const formats = locale.NUMBER_FORMATS;
  const symbol = currencySymbol === undefined ? formats.CURRENCY_SYM : currencySymbol;
  const size = fractionSize === undefined ? formats.PATTERNS[1].maxFrac : fractionSize;
  const symbolRe = !symbol ? /\s*¤\s*/g : /¤/g;
  if (amount == null) {
    return amount as T & (null | undefined);
  }
  return formatNumberPattern(amount, formats.PATTERNS[1], formats.GROUP_SEP, formats.DECIMAL_SEP, size).replace(symbolRe, symbol);
}
