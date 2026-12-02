import { TestBed } from '@angular/core/testing';
import {
  NgjsEntriesPipe,
  NgjsFilterPipe,
  NgjsLimitToPipe,
  NgjsOrderByPipe,
  NgjsPagePipe,
  filterFallback,
  orderByFallback,
} from './ngjs-pipes';
import { NgjsMaxlengthDirective } from './ngjs-validators';
import { FormControl } from '@angular/forms';

describe('AngularJS filter pipes (fallbacks without AngularJS)', () => {
  const rows = [
    { name: 'Beta', code: 'X1' },
    { name: 'alpha', code: 'Y2' },
    { name: 'Gamma', code: 'x3' },
  ];

  it('filter: string and {field: text} patterns, case-insensitive', () => {
    expect(filterFallback(rows, 'x').map((r) => r.name)).toEqual(['Beta', 'Gamma']);
    expect(filterFallback(rows, { name: 'AL' }).map((r) => r.name)).toEqual(['alpha']);
    expect(filterFallback(rows, '')).toBe(rows);
  });

  it('orderBy: case-insensitive, descending with -, stable', () => {
    expect(orderByFallback(rows, 'name').map((r) => r.name)).toEqual(['alpha', 'Beta', 'Gamma']);
    expect(orderByFallback(rows, '-name').map((r) => r.name)).toEqual(['Gamma', 'Beta', 'alpha']);
    expect(orderByFallback(rows, 'name', true).map((r) => r.name)).toEqual(['Gamma', 'Beta', 'alpha']);
  });

  it('pipes memoise their output for *ngFor and recompute on change', () => {
    TestBed.configureTestingModule({});
    const filter = TestBed.runInInjectionContext(() => new NgjsFilterPipe());
    const first = filter.transform(rows, 'a');
    expect(filter.transform(rows, 'a')).toBe(first);
    expect(filter.transform(rows, 'g').length).toBe(1);
    const order = TestBed.runInInjectionContext(() => new NgjsOrderByPipe());
    expect(order.transform(rows, 'code').map((r: { code: string }) => r.code)).toEqual(['X1', 'x3', 'Y2']);
  });

  it('page / limitTo / entries', () => {
    const page = new NgjsPagePipe();
    const list = Array.from({ length: 20 }, (_, i) => i);
    expect(page.transform(list, 2, 15)).toEqual([15, 16, 17, 18, 19]);
    expect(new NgjsLimitToPipe().transform(list, 3)).toEqual([0, 1, 2]);
    expect(new NgjsEntriesPipe().transform({ a: 1, $$hashKey: 'x', b: 2 })).toEqual([
      { key: 'a', value: 1 },
      { key: 'b', value: 2 },
    ]);
  });

  it('ng-maxlength validates without blocking input', () => {
    TestBed.configureTestingModule({});
    const v = TestBed.runInInjectionContext(() => new NgjsMaxlengthDirective());
    TestBed.runInInjectionContext(() => undefined);
    // input signal default undefined → no validation
    expect(v.validate(new FormControl('abcdef'))).toBeNull();
  });
});
