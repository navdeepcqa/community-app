import { FormControl, Validators } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { ChangeDetectorRef } from '@angular/core';
import { LegacyBridgeService } from '../core/legacy-bridge.service';
import { LEGACY_TRANSLATE_EVENTS, LegacyTranslatePipe } from './legacy-translate.pipe';
import { provideTranslateService } from '@ngx-translate/core';
import { parseTyped, toStruct } from './date-pop.directive';
import { FormValidateComponent } from './form-validate.component';
import { pageList } from './pagination.component';
import { dotRemove, formatFineractDate, prettifyDataTableColumn } from './pipes';

describe('pipes', () => {
  it('formats Fineract date arrays with the given format', () => {
    expect(formatFineractDate([2024, 1, 5], 'dd MMMM yyyy', null)).toBe('05 January 2024');
    expect(formatFineractDate(null, 'dd MMMM yyyy', null)).toBe('');
  });

  it('delegates to the legacy dateFilter when available', () => {
    const filter = vi.fn(() => '05 janvier 2024');
    expect(formatFineractDate([2024, 1, 5], 'dd MMMM yyyy', filter)).toBe('05 janvier 2024');
    expect(filter).toHaveBeenCalled();
  });

  it('removes dots like DotRemove', () => {
    expect(dotRemove('..Head Office')).toBe('Head Office');
    expect(dotRemove('')).toBeUndefined();
  });

  it('prettifies data table column names', () => {
    expect(prettifyDataTableColumn('Gender_cd_gender')).toBe('gender');
    expect(prettifyDataTableColumn('x_cv_')).toBe('x');
    expect(prettifyDataTableColumn('code_cd')).toBe('code');
    expect(prettifyDataTableColumn('plain')).toBe('plain');
  });
});

describe('pageList (dirPagination 0.9.1 algorithm)', () => {
  it('lists all pages when they fit', () => {
    expect(pageList(1, 3)).toEqual([1, 2, 3]);
  });

  it('adds gaps like the original', () => {
    expect(pageList(1, 20)).toEqual([1, 2, 3, 4, 5, 6, 7, '...', 20]);
    expect(pageList(10, 20)).toEqual([1, '...', 8, 9, 10, 11, 12, '...', 20]);
    expect(pageList(20, 20)).toEqual([1, '...', 14, 15, 16, 17, 18, 19, 20]);
  });
});

describe('date-pop helpers', () => {
  it('parses typed text like the legacy datepicker', () => {
    expect((parseTyped('05 January 2024') as Date).getDate()).toBe(5);
    expect(parseTyped('not a date')).toBe('not a date');
    expect(parseTyped('')).toBeNull();
  });

  it('converts limits to NgbDateStruct', () => {
    expect(toStruct([2024, 2, 3])).toEqual({ year: 2024, month: 2, day: 3 });
    expect(toStruct(new Date(2024, 1, 3))).toEqual({ year: 2024, month: 2, day: 3 });
    expect(toStruct(null)).toBeNull();
  });
});

describe('FormValidateComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideTranslateService({ fallbackLang: 'en' })] }));

  it('shows the required message only after a submit attempt', () => {
    const fixture = TestBed.createComponent(FormValidateComponent);
    const control = new FormControl('', Validators.required);
    fixture.componentRef.setInput('control', control);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('small.error')).toBeNull();
    fixture.componentRef.setInput('submitted', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('small.error').textContent).toContain('label.requirefield');
  });
});

describe('LegacyTranslatePipe (raw key until the table loads — S1 regression, ContextQA run 917 case 570)', () => {
  it('marks its view for check when angular-translate reports the table loaded', () => {
    const handlers: Record<string, () => void> = {};
    let table: Record<string, string> = {};
    const rootScope = {
      $on: (event: string, fn: () => void) => {
        handlers[event] = fn;
        return () => delete handlers[event];
      },
    };
    const $filter = () => (key: string) => table[key] ?? key;
    const bridge = new LegacyBridgeService();
    bridge.attach({ get: (name: string) => (name === '$rootScope' ? rootScope : name === '$filter' ? $filter : null) });
    const cdr = { markForCheck: vi.fn(), detectChanges: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: LegacyBridgeService, useValue: bridge },
        { provide: ChangeDetectorRef, useValue: cdr },
      ],
    });
    const pipe = TestBed.runInInjectionContext(() => new LegacyTranslatePipe());
    expect(pipe.transform('label.button.signin')).toBe('label.button.signin');
    expect(Object.keys(handlers).sort()).toEqual([...LEGACY_TRANSLATE_EVENTS].sort());
    table = { 'label.button.signin': 'Sign In' };
    handlers['$translateLoadingSuccess']();
    expect(cdr.markForCheck).toHaveBeenCalled();
    expect(pipe.transform('label.button.signin')).toBe('Sign In');
    pipe.ngOnDestroy();
    expect(Object.keys(handlers)).toEqual([]);
  });
});

describe('trimmedUsername (ngTrim parity — ContextQA case 245)', () => {
  it('trims the username like AngularJS ng-model and drops blanks', async () => {
    const { trimmedUsername } = await import('../login/login.components');
    expect(trimmedUsername('  mifos  ')).toBe('mifos');
    expect(trimmedUsername('   ')).toBeUndefined();
    expect(trimmedUsername(undefined)).toBeUndefined();
  });
});

describe('ApiValidateComponent.argsOf (translation params parity — ContextQA case 120)', () => {
  it('exposes params[i] so {{params[0].value}} interpolates in ngx-translate', async () => {
    const { ApiValidateComponent } = await import('./api-validate.component');
    const args = ApiValidateComponent.prototype.argsOf.call({}, { args: { params: [{ value: 100 }] } });
    expect((args['params[0]'] as { value: number }).value).toBe(100);
    expect(args['0']).toBe(100);
  });
});

describe('recoverFromStaleChunk (deploy while a page is open — ContextQA run 953)', () => {
  it('reloads once per served build on a chunk-load failure, then rethrows', async () => {
    const { recoverFromStaleChunk, isChunkLoadError, STALE_CHUNK_RELOAD_KEY } = await import('../core/stale-chunk');
    const store: Record<string, string> = {};
    const win = {
      location: { reload: vi.fn() } as unknown as Location,
      sessionStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => (store[k] = v) } as unknown as Storage,
    };
    const doc = document.implementation.createHTMLDocument('t');
    const meta = doc.createElement('meta'); meta.name = 'build'; meta.content = 'abc12345'; doc.head.appendChild(meta);
    const err = new TypeError('Failed to fetch dynamically imported module: https://x/chunk-AAA.js');
    expect(isChunkLoadError(err)).toBe(true);
    expect(recoverFromStaleChunk(err, win, doc)).toBe(true);
    expect(win.location.reload).toHaveBeenCalledTimes(1);
    expect(store[STALE_CHUNK_RELOAD_KEY]).toBe('abc12345');
    expect(() => recoverFromStaleChunk(err, win, doc)).toThrow(err);
    expect(win.location.reload).toHaveBeenCalledTimes(1);
    expect(() => recoverFromStaleChunk(new Error('boom'), win, doc)).toThrow('boom');
  });
});
