import { ngCopy, ngEquals, ngFilter, ngParse, registerNgFilter } from './ng-core-lite';
import { createNativeLocation, createNativeRootScope } from '../core/native-legacy';

describe('ng-core-lite (vendored AngularJS 1.8.3 parser + filters, S10)', () => {
  const scope = {
    a: { b: [3, 1, 2] },
    name: 'x',
    d: new Date(2026, 0, 5, 14, 3),
    rows: [{ n: 'b', v: 2 }, { n: 'a', v: 1 }],
    amt: 1234.5,
    f: (v: number) => v * 2,
    formData: {} as Record<string, unknown>,
  };

  it('evaluates expressions like AngularJS $parse (undefined-safe, calls, literals, locals)', () => {
    expect(ngParse('a.b[1]')(scope)).toBe(1);
    expect(ngParse('a.zz.q')(scope)).toBeUndefined();
    expect(ngParse('missing()')(scope)).toBeUndefined();
    expect(ngParse('f(a.b[0]) + 1')(scope)).toBe(7);
    expect(ngParse('{k: name}')(scope)).toEqual({ k: 'x' });
    expect(ngParse('row.id')(scope, { row: { id: 9 } })).toBe(9);
    expect(ngParse('::name')(scope)).toBe('x');
  });

  it('assigns through .assign', () => {
    ngParse('formData.officeId').assign(scope, 5);
    expect(scope.formData['officeId']).toBe(5);
  });

  it('formats and sorts like the AngularJS filters (en-us $locale)', () => {
    expect(ngParse('amt | number:2')(scope)).toBe('1,234.50');
    expect(ngParse('amt | currency')(scope)).toBe('$1,234.50');
    expect(ngParse("d | date:'dd MMMM yyyy'")(scope)).toBe('05 January 2026');
    expect(ngParse("d | date:'yyyy-MM-dd HH:mm'")(scope)).toBe('2026-01-05 14:03');
    expect(ngParse('rows | orderBy:"n" | limitTo:1')(scope)).toEqual([{ n: 'a', v: 1 }]);
    expect(ngParse("rows | filter:{n:'a'}")(scope)).toEqual([{ n: 'a', v: 1 }]);
    expect(ngFilter('uppercase')('ab')).toBe('AB');
  });

  it('uses registered app filters', () => {
    registerNgFilter('s10test', (v: unknown) => `T:${v}`);
    expect(ngParse("'k' | s10test")(scope)).toBe('T:k');
  });

  it('equals/copy behave like angular.equals/copy and no angular global is created', () => {
    expect(ngEquals({ a: [1] }, { a: [1] })).toBe(true);
    expect(ngCopy({ x: { y: 1 } })).toEqual({ x: { y: 1 } });
    expect((globalThis as { angular?: unknown }).angular).toBeUndefined();
  });
});

describe('native legacy services (S10)', () => {
  it('$rootScope delivers events and runs async work', async () => {
    let ticks = 0;
    const root = createNativeRootScope(() => ticks++);
    const seen: unknown[] = [];
    const off = root.$on('evt', (_e: unknown, v: unknown) => seen.push(v));
    root.$broadcast('evt', 1);
    off();
    root.$broadcast('evt', 2);
    expect(seen).toEqual([1]);
    let ran = false;
    root.$applyAsync(() => (ran = true));
    await Promise.resolve();
    await Promise.resolve();
    expect(ran).toBe(true);
    expect(ticks).toBeGreaterThan(0);
  });

  it('$location reads and writes the #/ hash URL', async () => {
    const loc = createNativeLocation();
    loc.url('/viewclient/2?tab=loans');
    expect(loc.path()).toBe('/viewclient/2');
    expect(loc.search()).toEqual({ tab: 'loans' });
    loc.search('tab', null);
    expect(loc.url()).toBe('/viewclient/2');
    loc.path('/offices');
    await Promise.resolve(); // written once per turn, like the AngularJS digest
    expect(window.location.hash).toBe('#/offices');
  });
});

import { APP_FILTER_NAMES, registerAppFilters } from './ng-app-filters';

describe('app filters on the vendored core (S10)', () => {
  it('registers all 11 legacy app filters and formats like before', () => {
    registerAppFilters((key) => (key === 'dateformat' ? 'dd MMMM yyyy' : null));
    expect(APP_FILTER_NAMES.length).toBe(11);
    expect(ngParse('d | DateFormat')({ d: new Date(2026, 0, 5) })).toBe('05 January 2026');
    expect(ngParse('v | FormatNumber:2')({ v: 1234.5 })).toBe('1,234.50');
    expect(ngParse('[3, 5] | DayMonthFormat')({})).toBe('5 March');
  });
});
