import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideRouter } from '@angular/router';
import { S6_ROUTES } from '../../route-tables';
import { LoanActionsComponent } from './actions/loan-actions.component';
import { LoanChargeAddComponent } from './charges/charge-add.component';
import { LoanCreateComponent } from './create/loan-create.component';
import { JlgLoanCreateComponent } from './jlg/jlg-create.component';
import { StatusLookupPipe } from '../../shared/pipes';
import { RescheduleCreateComponent } from './reschedule/reschedule-create.component';
import { S6_SCREENS } from './screens';
import { LOAN_ACTION_ROUTES, loanButtons } from './view/loan-buttons';
import { LoanViewComponent } from './view/loan-view.component';
import { WizardComponent, WzStepComponent } from '../../shared/wizard.component';
import { NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { NavigationService } from '../../core/navigation.service';
import { NumberFormatDirective } from '../../shared/number-format.directive';

function setup(): HttpTestingController {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideTranslateService({ fallbackLang: 'en' })],
  });
  return TestBed.inject(HttpTestingController);
}

function flushAll(http: HttpTestingController): void {
  for (const req of http.match(() => true)) {
    if (!req.cancelled) {
      req.flush([]);
    }
  }
}

describe('S6 registration', () => {
  it('registers all 37 S6 (loans) routes, each with a screen', () => {
    expect(S6_ROUTES.length).toBe(37);
    for (const route of S6_ROUTES) {
      expect(S6_SCREENS[route.screen], route.path).toBeDefined();
    }
  });
});

describe('every S6 screen renders without errors on empty data', () => {
  // Load every lazy screen chunk up front (once, with a generous timeout). Importing them one by one inside the tests
  // left dynamic imports in flight on slow CI runners, which vitest reports as EnvironmentTeardownError when the
  // worker shuts down, and made the first tests hit the 5 s test timeout.
  beforeAll(async () => {
    await Promise.all(Object.values(S6_SCREENS).map((load) => load()));
  }, 120_000);

  for (const [key, load] of Object.entries(S6_SCREENS)) {
    it(key, async () => {
      const http = setup();
      const type = (await load()) as Type<unknown>;
      const fixture = TestBed.createComponent(type);
      expect(() => fixture.detectChanges()).not.toThrow();
      fixture.destroy();
      http.match(() => true);
    }, 30_000);
  }
});

describe('S6 behaviour', () => {
  it('loan buttons follow the loan status like the legacy controller', () => {
    const pending = loanButtons({ status: { value: 'Submitted and pending approval' }, isVariableInstallmentsAllowed: true }, true);
    expect(pending.singlebuttons!.map((b: { name: string }) => b.name)).toEqual([
      'button.addloancharge',
      'button.approve',
      'button.modifyapplication',
      'button.reject',
    ]);
    expect(pending.options!.at(-1)!.name).toBe('button.adjustrepaymentschedule');
    const active = loanButtons({ status: { value: 'Active' }, canDisburse: false, loanOfficerName: 'X' }, true);
    expect(active.singlebuttons!.map((b: { name: string }) => b.name)).toEqual([
      'button.addloancharge',
      'button.prepayment',
      'button.foreclosure',
      'button.makerepayment',
      'button.undodisbursal',
    ]);
    expect(LOAN_ACTION_ROUTES['makerepayment'](7)).toBe('/loanaccount/7/repayment');
    expect(LOAN_ACTION_ROUTES['withdrawnbyclient'](7)).toBe('/loanaccount/7/withdrawnByApplicant');
  });

  it('repayment posts the transaction with the legacy body and goes back to the loan', () => {
    const http = setup();
    const fixture = TestBed.createComponent(LoanActionsComponent);
    const c = fixture.componentInstance;
    c.id = '12';
    c.actionParam = 'repayment';
    c.ngOnInit();
    http.expectOne((r) => r.urlWithParams.includes('/loans/12/transactions/template') && r.urlWithParams.includes('command=repayment')).flush({
      paymentTypeOptions: [{ id: 3, name: 'Cash' }],
      amount: 150.5,
      date: [2026, 1, 15],
    });
    expect(c.formData.paymentTypeId).toBe(3);
    expect(c.formData.transactionAmount).toBe(150.5);
    const nav = vi.spyOn(TestBed.inject(NavigationService), 'navigate').mockImplementation(() => undefined);
    c.submit();
    const req = http.expectOne((r) => r.method === 'POST' && r.urlWithParams.includes('/loans/12/transactions?'));
    expect(req.request.urlWithParams).toContain('command=repayment');
    expect(Object.keys(req.request.body).sort()).toEqual(['dateFormat', 'locale', 'paymentTypeId', 'transactionAmount', 'transactionDate']);
    req.flush({ loanId: 12 });
    expect(nav).toHaveBeenCalledWith('/viewloanaccount/12');
  });

  it('prepay is sent as a repayment command', () => {
    setup();
    const c = TestBed.createComponent(LoanActionsComponent).componentInstance;
    c.id = '5';
    c.actionParam = 'prepayloan';
    c.ngOnInit();
    expect(c.action).toBe('repayment');
    expect(c.title).toBe('label.heading.prepayloan');
  });

  it('add charge sends the due date only for "Specified due date" charges', () => {
    const http = setup();
    const c = TestBed.createComponent(LoanChargeAddComponent).componentInstance;
    c.id = '9';
    c.charges = [{ id: 4, amount: 25, chargeTimeType: { id: 2 } }];
    c.selectCharge(4);
    expect(c.isCollapsed).toBe(false);
    expect(c.formData.amount).toBe(25);
    c.formData.chargeId = 4;
    c.submit();
    const req = http.expectOne((r) => r.method === 'POST' && r.urlWithParams.includes('/loans/9/charges'));
    expect(req.request.body.dueDate).toBeDefined();
    expect(req.request.body.chargeId).toBe(4);
  });

  it('reschedule request posts the legacy body (command=reschedule)', () => {
    const http = setup();
    const c = TestBed.createComponent(RescheduleCreateComponent).componentInstance;
    c.loanId = '3';
    c.comments = 'c';
    c.submit();
    const req = http.expectOne((r) => r.method === 'POST' && r.urlWithParams.includes('/rescheduleloans'));
    expect(req.request.urlWithParams).toContain('command=reschedule');
    expect(req.request.body.loanId).toBe('3');
    expect(req.request.body.rescheduleReasonComment).toBe('c');
  });

  it('selects render AngularJS option values and keep typed model values (reschedule reason)', async () => {
    const http = setup();
    const fixture = TestBed.createComponent(RescheduleCreateComponent);
    const c = fixture.componentInstance;
    c.loanId = '3';
    fixture.detectChanges();
    http.match(() => true);
    c.codes = [
      { id: 17, name: 'Natural disaster' },
      { id: 18, name: 'Job loss' },
    ];
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const select = (fixture.nativeElement as HTMLElement).querySelector('select') as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toEqual(['', 'number:17', 'number:18']);
    select.selectedIndex = 2;
    select.dispatchEvent(new Event('change'));
    expect(c.formData.rescheduleReasonId).toBe(18);
  });

  it('new loan application posts /loans with the template type and dates', () => {
    const http = setup();
    const c = TestBed.createComponent(LoanCreateComponent).componentInstance;
    c.clientId = '1';
    c.ngOnInit();
    expect(c.inparams.templateType).toBe('individual');
    http.match(() => true);
    c.charges = [];
    c.collaterals = [];
    c.formData.disbursementData = [];
    c.datatables = [];
    c.submit();
    const req = http.expectOne((r) => r.method === 'POST' && /\/loans$/.test(r.urlWithParams));
    expect(req.request.body.loanType).toBe('individual');
    expect(req.request.body.clientId).toBe('1');
    expect(req.request.body.datatables).toBeUndefined();
  });

  it('JLG bulk applications are one batch request for the selected clients', () => {
    const http = setup();
    const c = TestBed.createComponent(JlgLoanCreateComponent).componentInstance;
    c.group = { id: 8, clients: [{ id: 1, isSelected: true, principal: 100, charges: [] }, { id: 2, isSelected: false, charges: [] }] };
    c.productDetails = {
      id: 1,
      repaymentFrequencyType: { id: 2 },
      amortizationType: { id: 1 },
      interestType: { id: 0 },
      interestCalculationPeriodType: { id: 1 },
    };
    c.termPeriodFrequencyType = { id: 2 };
    c.datatables = [];
    c.submit();
    const req = http.expectOne((r) => r.method === 'POST' && r.urlWithParams.includes('/batches'));
    expect(req.request.body.length).toBe(1);
    expect(JSON.parse(req.request.body[0].body).loanType).toBe('jlg');
  });

  it('loan view: transaction sort toggles like the legacy controller', () => {
    setup();
    const c = TestBed.createComponent(LoanViewComponent).componentInstance;
    c.changeTransactionSort('date');
    expect(c.transactionSort).toEqual({ column: 'date', descending: false });
    c.changeTransactionSort('amount');
    expect(c.transactionSort).toEqual({ column: 'amount', descending: true });
  });

  it('StatusLookup maps loan status codes to the legacy CSS classes', () => {
    const p = new StatusLookupPipe();
    expect(p.transform('loanStatusType.active')).toBe('statusactive');
    expect(p.transform('loanStatusType.submitted.and.pending.approval')).toBe('statuspending');
    expect(p.transform('unknown')).toBe('');
  });
});

@Component({
  standalone: true,
  imports: [FormsModule, WizardComponent, WzStepComponent],
  template: `<div mifosWizard #wz="mifosWizard" class="card well" (finish)="finished = finished + 1">
    <div mifosWzStep wzTitle="One"><form #F1="ngForm" (ngSubmit)="wz.checkValid(F1)"><input name="a" [(ngModel)]="a" required /><button id="n1" type="submit">next</button></form></div>
    <div mifosWzStep wzTitle="Two" wzIgnoreForm><form><button id="n2" type="button" (click)="wz.next()">next</button></form></div>
  </div>`,
})
class WizardHostComponent {
  finished = 0;
  a = '';
}

describe('shared angular-wizard in the loan screens', () => {
  it('flags an invalid step but still moves on, and finishes from the last step', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(WizardHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.wiz-container.card.well')).not.toBeNull();
    expect(el.querySelectorAll('ul.progress-indicator li').length).toBe(2);
    (el.querySelector('#n1') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.step')[1].classList.contains('current')).toBe(true);
    expect(el.querySelectorAll('ul.progress-indicator li')[0].classList.contains('progress-danger')).toBe(true);
    (el.querySelector('#n2') as HTMLButtonElement).click();
    expect(fixture.componentInstance.finished).toBe(1);
  });

  it('does not validate (or finish) a step whose form has no ng-submit when a header is clicked', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(WizardHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('#n1') as HTMLButtonElement).click();
    fixture.detectChanges();
    (el.querySelectorAll('ul.progress-indicator li')[0] as HTMLElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.finished).toBe(0);
    expect(el.querySelectorAll('.step')[0].classList.contains('current')).toBe(true);
  });
});

@Component({
  standalone: true,
  imports: [FormsModule, NumberFormatDirective],
  template: `<input id="amt" mifosNumberFormat [(ngModel)]="amount" />`,
})
class NumberHostComponent {
  amount: unknown = 1000;
}

describe('number-format port', () => {
  it('shows thousands separators and keeps the digits typed in the model', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(NumberHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector('#amt') as HTMLInputElement;
    expect(input.value).toBe('1,000');
    input.value = '12,345.5';
    input.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.amount).toBe('12345.5');
    await fixture.whenStable();
    expect(input.value).toBe('12,345.5');
    // a rejected character does not change the parsed value, so (like the legacy parser) the text is not re-shown
    input.value = '12,345.5x';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(input.value).toBe('12,345.5x');
    // an empty text parses to undefined: the key is left out of the request body
    input.value = '';
    input.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.amount).toBeUndefined();
  });
});

@Component({
  standalone: true,
  // Eager like the S6 screens (a model written from code must reach the select)
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NgFor, FormsModule, ...LEGACY_SELECT, NgOptionsUnknownDirective],
  template: `
    <select id="noEmpty" mifosNgOptions [ngModel]="a" (ngModelChange)="a = $event" [ngModelOptions]="{ standalone: true }">
      <option *ngFor="let t of types" [ngValue]="t.id">{{ t.name }}</option>
    </select>
    <select id="withEmpty" mifosNgOptions [ngModel]="b" (ngModelChange)="b = $event" [ngModelOptions]="{ standalone: true }">
      <option [ngValue]="null">--</option>
      <option *ngFor="let t of types" [ngValue]="t.id">{{ t.name }}</option>
    </select>
    <select id="track" mifosNgOptions [ngModel]="c" (ngModelChange)="c = $event" [ngModelOptions]="{ standalone: true }">
      <option *ngFor="let t of types" [ngValue]="t.id" [legacyTrackBy]="t.id">{{ t.name }}</option>
    </select>
  `,
})
class NgOptionsHostComponent {
  types = [
    { id: 1, name: 'One' },
    { id: 2, name: 'Two' },
  ];
  a: unknown = undefined;
  b: unknown = undefined;
  c: unknown = null;
}

describe('AngularJS ng-options rules on S6 selects (LEGACY_SELECT + mifosNgOptions)', () => {
  const state = (el: HTMLElement, id: string) => {
    const s = el.querySelector('#' + id) as HTMLSelectElement;
    return { values: [...s.options].map((o) => o.value), selected: s.options[s.selectedIndex]?.value ?? null, el: s };
  };
  const settle = async (fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r)); // the directive fixes the DOM in a microtask outside the zone
  };

  it('renders and selects "?" when the model matches no option and there is no empty option', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(NgOptionsHostComponent);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    expect(state(el, 'noEmpty')).toMatchObject({ values: ['?', 'number:1', 'number:2'], selected: '?' });
    // a null/undefined model selects the provided empty option instead
    expect(state(el, 'withEmpty')).toMatchObject({ values: ['', 'number:1', 'number:2'], selected: '' });
    // picking a real option removes "?" and writes the typed value
    const s = state(el, 'noEmpty').el;
    s.selectedIndex = 2;
    s.dispatchEvent(new Event('change'));
    await settle(fixture);
    expect(fixture.componentInstance.a).toBe(2);
    expect(state(el, 'noEmpty')).toMatchObject({ values: ['number:1', 'number:2'], selected: 'number:2' });
  });

  it('track by renders the plain track-by value and keeps the typed model value', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(NgOptionsHostComponent);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    expect(state(el, 'track')).toMatchObject({ values: ['?', '1', '2'], selected: '?' });
    const s = state(el, 'track').el;
    s.selectedIndex = 1;
    s.dispatchEvent(new Event('change'));
    await settle(fixture);
    expect(fixture.componentInstance.c).toBe(1);
  });
});
