import { describe, expect, it } from 'vitest';
import { routeTemplate } from '../organization/s2-routes';
import { ACTIONS } from './client-actions.component';
import { S5_ROUTES, S5_SCREENS } from './s5-routes';
import { fieldType, updateColumnHeaders } from './s5-forms';
import { ngFilter, ngOrderBy } from './s5-shared';
import { toParams } from './s5.api';

const LEGACY_KEPT = ['S5-R013', 'S5-R014', 'S5-R032', 'S5-R033'];

describe('S5 route table', () => {
  it('migrates the 43 routes that have templates, each path once, each screen registered', () => {
    expect(S5_ROUTES.length).toBe(43);
    expect(new Set(S5_ROUTES.map((r) => r.path)).size).toBe(43);
    for (const r of S5_ROUTES) {
      expect(S5_SCREENS[r.screen], r.screen).toBeTypeOf('function');
    }
    const ids = new Set(S5_ROUTES.map((r) => r.id));
    for (let i = 1; i <= 47; i++) {
      const id = 'S5-R' + String(i).padStart(3, '0');
      expect(ids.has(id), id).toBe(!LEGACY_KEPT.includes(id));
    }
  });

  it('keeps legacy paths exactly, including the trailing slash on add family member', () => {
    const paths = S5_ROUTES.map((r) => r.path);
    expect(paths).toContain('/addfamilymembers/:clientId/');
    expect(paths).toContain('/viewclient/:id/paycharge/:chargeid');
    expect(paths).toContain('/editcalendarbasedonmeetingdates/:entityType/:groupOrCenterId/:calendarId');
  });

  it('passes fixed inputs for the shared attendance and close screens', () => {
    const t = routeTemplate(S5_ROUTES.find((r) => r.path === '/centerattendance')!);
    expect(t).toContain(`[statics]="{'kind':'centers'}"`);
    expect(t).toContain(`'centerId':'centerId'`);
  });
});

describe('S5 helpers', () => {
  it('AngularJS orderBy: case-insensitive, stable, undefined last, reverse', () => {
    const items = [{ n: 'b', i: 1 }, { n: 'A', i: 2 }, { i: 3 }, { n: 'a', i: 4 }];
    expect(ngOrderBy(items, 'n').map((x) => x.i)).toEqual([2, 4, 1, 3]);
    expect(ngOrderBy([{ id: 1 }, { id: 3 }, { id: 2 }], 'id', true).map((x) => x.id)).toEqual([3, 2, 1]);
  });

  it('AngularJS deep filter skips $ keys', () => {
    expect(ngFilter([{ a: { b: 'Hello' } }, { $x: 'hello' }, { c: 1 }], 'hel').length).toBe(1);
    expect(ngFilter([{ a: 1 }], '').length).toBe(1);
  });

  it('datatable field types and column headers', () => {
    expect(fieldType('CODELOOKUP')).toBe('SELECT');
    expect(fieldType('DATETIME')).toBe('DATETIME');
    expect(fieldType('INTEGER')).toBe('TEXT');
    const cols = [{ columnName: 'id' }, { columnName: 'client_id' }, { columnName: 'x' }];
    updateColumnHeaders(cols);
    expect(cols.map((c) => c.columnName)).toEqual(['x']);
  });

  it('query params drop null/undefined like $resource', () => {
    expect(toParams({ d: 'x', a: 1, b: null, c: undefined }).toString()).toBe('a=1&d=x');
    expect(toParams({ staffInSelectedOfficeOnly: true, officeId: 11 }).toString()).toBe('officeId=11&staffInSelectedOfficeOnly=true');
  });

  it('client action table covers every legacy action', () => {
    for (const a of ['activate', 'assignstaff', 'close', 'reject', 'withdraw', 'reactivate', 'undoReject', 'undoWithdrawn', 'acceptclienttransfer', 'rejecttransfer', 'undotransfer', 'updatedefaultaccount', 'unassignstaff', 'delete']) {
      expect(ACTIONS[a], a).toBeTruthy();
    }
  });
});
