import { describe, expect, it } from 'vitest';
import { selectNullOption } from '../../shared/chosen.directive';
import { addLegacyModalStyles } from '../../shared/legacy-modal';
import { NgTrimDirective } from '../../shared/ng-trim.directive';
import { BULK_IMPORT_LINKS, BULK_IMPORT_SCREENS } from './bulkimport/bulk-import.config';
import { sameDate } from './cashmgmt/cashiers.component';
import { TELLER_STATUSES, objectMatches } from './cashmgmt/tellers.component';
import { SPECIFIC_RESCHEDULE, buildHolidayTree } from './holidays/holiday-edit.component';
import { orderByFromDate } from './holidays/holiday-list.component';
import { DIGITS_PATTERN, NAME_PATTERN, cleanBody, fieldContains, statusLookup, yesOrNo } from './org-shared';
import { orderByKey } from './provisioning/provisioning.component';
import { S2_ROUTES, S2_SCREENS, routeTemplate } from './s2-routes';
import { recurrenceOf } from './settings/org-settings.component';
import { legacyParams, toReportField } from './misc/sms-campaign-edit.component';
import { SMS_TABS } from './misc/sms-campaign-view.component';

describe('S2 route table', () => {
  it('migrates all 55 appendix A routes, each path once, each screen registered', () => {
    expect(S2_ROUTES.length).toBe(55);
    expect(new Set(S2_ROUTES.map((r) => r.path)).size).toBe(55);
    for (const r of S2_ROUTES) {
      expect(S2_SCREENS[r.screen], r.screen).toBeTypeOf('function');
    }
    const ids = new Set(S2_ROUTES.map((r) => r.id));
    for (let i = 1; i <= 55; i++) {
      expect(ids.has('S2-R' + String(i).padStart(3, '0'))).toBe(true);
    }
  });

  it('SMS campaign helpers', () => {
    const f = toReportField(['OfficeIdSelectOne', 'officeId', 'Office', 'select', 'number', '0', 'Y', 'N', null]);
    expect(f.inputName).toBe('R_officeId');
    expect(f.parentParameterName).toBeNull();
    expect(legacyParams({ b: 2, a: 'x', c: undefined, d: { k: 1 } }).toString()).toBe('a=x&b=2&d=%7B%22k%22:1%7D');
    expect(SMS_TABS.map((t) => t.status)).toEqual([100, 150, 200, 300, 400]);
  });

  it("builds the AngularJS template for S1's lazy <mifos-route> host", () => {
    const t = routeTemplate({ id: 'x', path: '/viewemployee/:id', screen: 'employee-view', inputs: { staffId: 'id' } });
    expect(t).toBe(
      `<mifos-route [screen]="'employee-view'" [params]="routeParams" [inputs]="{'staffId':'id'}" [statics]="{}"></mifos-route>`,
    );
  });

  it('has a bulk import screen for every bulk import route and link', () => {
    const bulkRoutes = S2_ROUTES.filter((r) => r.screen === 'bulk-import');
    expect(bulkRoutes.length).toBe(18);
    for (const r of bulkRoutes) {
      expect(BULK_IMPORT_SCREENS[r.statics!['path']], r.path).toBeDefined();
    }
    const linked = BULK_IMPORT_LINKS.flat().map((l) => l.href.replace('#', ''));
    expect(linked.sort()).toEqual(Object.keys(BULK_IMPORT_SCREENS).sort());
  });
});

describe('ported filters and helpers', () => {
  it('StatusLookup and YesOrNo', () => {
    expect(statusLookup('employees.StatusType.active.true')).toBe('statusactive');
    expect(statusLookup('employees.StatusType.active.false')).toBe('');
    expect(statusLookup(true)).toBe('statusactive');
    expect(yesOrNo(true)).toBe('Yes');
    expect(yesOrNo(1)).toBe('Yes');
    expect(yesOrNo(undefined)).toBe('No');
  });

  it('cleanBody drops undefined and null like angular.toJson on untouched ng-model keys', () => {
    expect(cleanBody({ a: 1, b: undefined, c: null, d: false, e: '' })).toEqual({ a: 1, d: false, e: '' });
    expect(cleanBody({ c: null }, ['c'])).toEqual({ c: null });
  });

  it('name and digit patterns behave like the unanchored ng-pattern', () => {
    expect(NAME_PATTERN.test('John')).toBe(true);
    expect(NAME_PATTERN.test('1John')).toBe(false);
    expect(NAME_PATTERN.test('J0hn')).toBe(true);
    expect(DIGITS_PATTERN.test('0123')).toBe(true);
    expect(DIGITS_PATTERN.test('12a')).toBe(false);
  });

  it('filters match like AngularJS filter (case-insensitive substring, nested objects)', () => {
    expect(fieldContains('Head Office', 'head')).toBe(true);
    expect(fieldContains(undefined, 'x')).toBe(false);
    expect(fieldContains('a', '')).toBe(true);
    expect(objectMatches({ a: { b: 'Teller Alpha' } }, 'alpha')).toBe(true);
    expect(objectMatches({ $hash: 'zzz' }, 'zzz')).toBe(false);
  });

  it('orderBy on [y,m,d] arrays compares their string form, like AngularJS', () => {
    const h = (id: number, fromDate: number[]) => ({ id, name: String(id), fromDate });
    expect(orderByFromDate([h(1, [2026, 12, 1]), h(2, [2026, 2, 1]), h(3, [2025, 1, 1])]).map((x) => x.id)).toEqual([3, 1, 2]);
    expect(orderByKey([{ k: 'b' }, { k: 'A' }, { k: 'a' }], 'k').map((x) => x.k)).toEqual(['A', 'a', 'b']);
  });

  it('holiday office tree nests children under parents', () => {
    const roots = buildHolidayTree([
      { id: 1, name: 'Head Office' },
      { id: 2, name: 'Branch', parentId: 1 },
      { id: 3, name: 'Sub', parentId: 2 },
    ]);
    expect(roots.map((r) => r.id)).toEqual([1]);
    expect(roots[0].children[0].children[0].id).toBe(3);
    expect(roots[0].collapsed).toBe(true);
    expect(SPECIFIC_RESCHEDULE).toBe(2);
  });

  it('working days recurrence string', () => {
    const days = [true, true, true, true, true, false, false].map((value) => ({ value }));
    expect(recurrenceOf(days)).toBe('FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TU,WE,TH,FR');
    expect(recurrenceOf(days.map(() => ({ value: false })))).toBe('FREQ=WEEKLY;INTERVAL=1;BYDAY=,');
  });

  it('cashier period shows one date when start equals end', () => {
    expect(sameDate([2027, 1, 31], [2027, 1, 31])).toBe(true);
    expect(sameDate([2027, 1, 1], [2027, 1, 31])).toBe(false);
    expect(TELLER_STATUSES.map((s) => s.id)).toEqual([300, 400]);
  });
});

describe('shared fixes adopted in S2', () => {
  it('Chosen: selects the null option for a null/undefined model, like ngOptions', () => {
    const sel = document.createElement('select');
    for (const v of ['0: null', '1: 5']) {
      const o = document.createElement('option');
      o.value = v;
      sel.appendChild(o);
    }
    sel.selectedIndex = -1;
    selectNullOption(sel, undefined);
    expect(sel.selectedIndex).toBe(0);
    sel.selectedIndex = 1;
    selectNullOption(sel, 5);
    expect(sel.selectedIndex).toBe(1);
  });

  it('legacy modal styles are added once (focus ring of the ngbAutofocus root hidden)', () => {
    addLegacyModalStyles(document);
    addLegacyModalStyles(document);
    const styles = document.head.querySelectorAll('style[data-mifos="legacy-modal"]');
    expect(styles.length).toBe(1);
    expect(styles[0].textContent).toBe('[ngbautofocus]:focus{outline:none}');
  });

  it('ngTrim: the model gets the trimmed text, the input keeps what was typed', () => {
    const input = document.createElement('input');
    const dir = Object.assign(Object.create(NgTrimDirective.prototype), { el: { nativeElement: input } }) as NgTrimDirective;
    let model: unknown;
    dir.registerOnChange((v) => (model = v));
    input.value = '  Head Office  ';
    dir.onInput();
    expect(model).toBe('Head Office');
    expect(input.value).toBe('  Head Office  ');
    input.value = '   ';
    dir.onInput();
    expect(model).toBe('');
  });
});
