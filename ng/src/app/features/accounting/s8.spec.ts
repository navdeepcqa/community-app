import { describe, expect, it } from 'vitest';
import { S8_DEAD_ROUTES, S8_ROUTES, S8_SCREENS } from './s8-routes';
import { installTreeState } from './acc-treeview.component';

describe('S8 route table', () => {
  it('covers all 26 appendix A accounting routes, each with a registered screen', () => {
    expect(S8_ROUTES.length).toBe(26);
    expect(S8_DEAD_ROUTES).toEqual([]);
    expect(new Set(S8_ROUTES.map((r) => r.path)).size).toBe(26);
    const ids = new Set(S8_ROUTES.map((r) => r.id));
    for (let i = 1; i <= 26; i++) {
      expect(ids.has('S8-R' + String(i).padStart(3, '0'))).toBe(true);
    }
    for (const r of S8_ROUTES) {
      expect(S8_SCREENS[r.screen], r.screen).toBeTypeOf('function');
      // every screen input is a route/query parameter of the same name (view transactions takes them all)
      for (const [name, param] of Object.entries(r.inputs ?? {})) {
        expect(param === '*' ? name : param).toBe(name === 'routeParams' ? 'routeParams' : name);
      }
    }
  });

  it('keeps the legacy route paths of appendix A', () => {
    const paths = S8_ROUTES.map((r) => r.path);
    expect(paths).toContain('/accounting_coa');
    expect(paths).toContain('/viewtransactions/:transactionId');
    expect(paths).toContain('/viewprovisioningjournalentry/:entryId');
    expect(paths).toContain('/editfinancialactivitymapping/:mappingId');
  });
});

describe('chart of accounts tree (TreeviewDirective.js port)', () => {
  const tree = () => {
    const leaf = { id: 3, name: 'Cash', glCode: '1', parentId: 1, children: [], collapsed: 'true' };
    const sub = { id: 1, name: 'Current', glCode: '10', parentId: -1, children: [leaf], collapsed: 'true' };
    const asset = { id: -1, name: 'ASSET', parentId: -999, children: [sub], collapsed: 'true' };
    const root = { id: -999, name: 'Accounting', children: [asset] } as Record<string, unknown>;
    return { root, asset, sub, leaf };
  };

  it('shows expand/collapse all only for a parentless root with children', () => {
    const t = installTreeState({});
    const { root, asset } = tree();
    expect(t.showChangeStateAll([root])).toBe(true);
    expect(t.showChangeStateAll([asset])).toBe(false);
    expect(t.showChangeStateAll(undefined)).toBe(false);
  });

  it('expand all / collapse all walk nodes with children only', () => {
    const t = installTreeState({});
    const { root, asset, sub, leaf } = tree();
    t.setCollapsedRoot([root], false);
    expect([root['collapsed'], asset.collapsed, sub.collapsed, leaf.collapsed]).toEqual([false, false, false, 'true']);
    t.setCollapsedRoot([root], true);
    expect([root['collapsed'], asset.collapsed, sub.collapsed]).toEqual([true, true, true]);
  });

  it('label click toggles, selects and moves the selection; keeps functions the screen defined', () => {
    const own = () => undefined;
    const holder: Record<string, unknown> = { selectNodeHead: own };
    const t = installTreeState(holder);
    expect(holder['selectNodeHead']).toBe(own);
    const { sub, leaf } = tree();
    t.selectNodeLabel(sub);
    expect([sub.collapsed, (sub as Record<string, unknown>)['selected']]).toEqual([false, 'selected']);
    t.selectNodeLabel(leaf);
    expect((sub as Record<string, unknown>)['selected']).toBeUndefined();
    expect(holder['currentNode']).toBe(leaf);
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { Type } from '@angular/core';
import { AccountingApi } from './accounting.api';
import { ClosureScreen } from './closures/closure-screen';
import { AccountsClosureComponent } from './closures/accounts-closure.component';
import { AddAccRuleComponent } from './rules/add-acc-rule.component';
import { JournalentryPostingComponent } from './journal/journalentry-posting.component';
import { OpeningbalancesComponent } from './journal/openingbalances.component';
import { Paginator } from './paginator';

const API = '/fineract-provider/api/v1';

/** The JSON actually sent (keys with undefined values are left out). */
const sent = (body: unknown) => JSON.parse(JSON.stringify(body));

function setupHttp(): HttpTestingController {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideTranslateService({ fallbackLang: 'en' })],
  });
  return TestBed.inject(HttpTestingController);
}

describe('every S8 screen renders without errors on empty data', () => {
  // Load every lazy screen chunk up front (once, with a generous timeout). Importing them one by one inside the tests
  // left dynamic imports in flight on slow CI runners, which vitest reports as EnvironmentTeardownError when the
  // worker shuts down, and made the first tests hit the 5 s test timeout.
  beforeAll(async () => {
    await Promise.all(Object.values(S8_SCREENS).map((load) => load()));
  }, 120_000);

  for (const [key, load] of Object.entries(S8_SCREENS)) {
    it(key, async () => {
      const http = setupHttp();
      const type = (await load()) as Type<unknown>;
      const fixture = TestBed.createComponent(type);
      expect(() => fixture.detectChanges()).not.toThrow();
      fixture.destroy();
      http.match(() => true);
    }, 30_000);
  }
});

describe('AccountingApi requests (legacy $resource URLs)', () => {
  it('journal entry lookup puts the transaction id in the query', () => {
    const http = setupHttp();
    TestBed.inject(AccountingApi).journalEntry({ transactionId: 'L12', transactionDetails: true }).subscribe();
    http.expectOne(`${API}/journalentries?transactionDetails=true&transactionId=L12`).flush({ pageItems: [] });
  });

  it('reversal posts to the transaction (path from the body) with command=reverse', () => {
    const http = setupHttp();
    TestBed.inject(AccountingApi).reverseJournalEntry({ transactionId: 'L12', comments: 'x' }).subscribe();
    const req = http.expectOne(`${API}/journalentries/L12?command=reverse`);
    expect(req.request.body).toEqual({ transactionId: 'L12', comments: 'x' });
    req.flush({});
  });

  it('mapping template, rules with associations, opening balances', () => {
    const http = setupHttp();
    const api = TestBed.inject(AccountingApi);
    api.mapping({ mappingId: 'template' }).subscribe();
    api.rulesWithAssociations({ associations: 'all' }).subscribe();
    api.openingBalances({ officeId: 1, currencyCode: 'USD' }).subscribe();
    http.expectOne(`${API}/financialactivityaccounts/template`).flush({});
    http.expectOne(`${API}/accountingrules?associations=all`).flush([]);
    http.expectOne(`${API}/journalentries/openingbalance?currencyCode=USD&officeId=1`).flush({});
  });
});

describe('S8 behaviour', () => {
  it('closure create sends no closing date (legacy injection mismatch: the "date filter" was $anchorScroll)', () => {
    const http = setupHttp();
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const c = TestBed.createComponent(AccountsClosureComponent).componentInstance as ClosureScreen;
    c.formData.officeId = 1;
    c.formData.comments = 'c';
    c.submit();
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/glclosures'));
    expect(Object.keys(sent(req.request.body))).toEqual(['officeId', 'comments', 'locale', 'dateFormat']);
    expect(scroll).toHaveBeenCalled();
  });

  it('add rule sends account ids for account rules and tag ids for tag rules, in the legacy key order', () => {
    const http = setupHttp();
    const c = TestBed.createComponent(AddAccRuleComponent).componentInstance;
    c.formData = { name: 'R', officeId: 1, accountToCredit: { id: 5 }, accountToDebit: { id: 6 }, creditTags: [], debitTags: [{ id: 9, name: 't' }] };
    c.debitRuleType = 'tags';
    c.formData.allowMultipleDebitEntries = true;
    c.submit();
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/accountingrules'));
    expect(sent(req.request.body)).toEqual({ name: 'R', officeId: 1, accountToCredit: 5, allowMultipleDebitEntries: true, debitTags: [9] });
    expect(Object.keys(sent(req.request.body))).toEqual(['name', 'officeId', 'accountToCredit', 'allowMultipleDebitEntries', 'debitTags']);
  });

  it('manual journal entry body keeps the legacy key order', () => {
    const http = setupHttp();
    const c = TestBed.createComponent(JournalentryPostingComponent).componentInstance;
    http.match(() => true);
    c.formData = { officeId: 1, currencyCode: 'USD', comments: 'x', crAccounts: [{ select: { id: 3 }, crAmount: 5 }], dbAccounts: [{ debitAmount: 5 }] };
    c.submit();
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/journalentries'));
    expect(Object.keys(sent(req.request.body))).toEqual(['locale', 'dateFormat', 'officeId', 'comments', 'currencyCode', 'credits', 'debits']);
    expect(req.request.body.credits).toEqual([{ glAccountId: 3, amount: 5 }]);
    expect(req.request.body.debits).toEqual([{ amount: 5 }]);
  });

  it('opening balances: a row with both debit and credit shows the client-side error and sends nothing', () => {
    const http = setupHttp();
    const c = TestBed.createComponent(OpeningbalancesComponent).componentInstance;
    http.match(() => true);
    c.allGls = [{ glAccountId: 1, debit: 5, credit: 5 }];
    c.submit();
    expect(c.errorDetails).toEqual([[{ code: 'error.msg.accounting.defining.openingbalance.both.credit.debits.are.passed' }]]);
    http.expectNone((r) => r.method === 'POST');
  });

  it('paginator: next page only after a full page', () => {
    const calls: number[] = [];
    const p = new Paginator<number>((offset, limit, cb) => {
      calls.push(offset);
      cb({ pageItems: offset === 0 ? Array.from({ length: limit }, (_, i) => i) : [1] });
    }, 3);
    expect(p.hasNext()).toBe(true);
    p.next();
    expect(p.hasNext()).toBe(false);
    expect(p.hasPrevious()).toBe(true);
    expect(calls).toEqual([0, 3]);
  });
});
