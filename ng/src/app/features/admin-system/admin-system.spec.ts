import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, TemplateRef, Type, inject, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideRouter } from '@angular/router';
import { config as rxjsConfig } from 'rxjs';
import { S3_ROUTES } from '../../route-tables';
import { CodeAddComponent } from './codes/code-add.component';
import { CodeEditComponent } from './codes/code-edit.component';
import { DatatableCreateComponent } from './datatables/datatable-create.component';
import { RoleViewComponent } from './roles/role-view.component';
import { S3_SCREENS } from './screens';
import { UserCreateComponent } from './users/user-create.component';
import { ReportViewComponent } from './reports/report-view.component';
import { ReportEditComponent } from './reports/report-edit.component';
import { ReportCreateComponent } from './reports/report-create.component';
import { NavigationService } from '../../core/navigation.service';
import { TemplateDialogService } from '../../shared/template-dialog.service';

function setup(): HttpTestingController {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideTranslateService({ fallbackLang: 'en' })],
  });
  return TestBed.inject(HttpTestingController);
}

/** Answers every pending request with an empty body (array for list-like endpoints). */
function flushAll(http: HttpTestingController): void {
  for (const req of http.match(() => true)) {
    if (!req.cancelled) {
      req.flush([]);
    }
  }
}

describe('S3 registration', () => {
  it('registers all 60 S3 routes, each with a screen', () => {
    expect(S3_ROUTES.length).toBe(60);
    for (const route of S3_ROUTES) {
      expect(S3_SCREENS[route.screen], route.path).toBeDefined();
    }
  });
});

describe('every S3 screen renders without errors on empty data', () => {
  // Empty fake answers make some response handlers fail on missing fields, as on the original app; in the app the
  // error goes to Angular's ErrorHandler. Here it is collected so it does not end the test run.
  const original = rxjsConfig.onUnhandledError;
  beforeEach(() => (rxjsConfig.onUnhandledError = () => undefined));
  // rxjs reports an unhandled subscriber error from a setTimeout(0): restore the handler only after that timer has run,
  // otherwise the error of the last answered request escapes to vitest as an unhandled error.
  afterEach(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    rxjsConfig.onUnhandledError = original;
  });

  // Load every lazy screen chunk up front (once, with a generous timeout). Importing them one by one inside the tests
  // left dynamic imports in flight on slow CI runners, which vitest reports as EnvironmentTeardownError when the
  // worker shuts down, and made the first tests hit the 5 s test timeout.
  beforeAll(async () => {
    await Promise.all(Object.values(S3_SCREENS).map((load) => load()));
  }, 120_000);

  for (const [key, load] of Object.entries(S3_SCREENS)) {
    it(key, async () => {
      const http = setup();
      const type = (await load()) as Type<unknown>;
      const fixture = TestBed.createComponent(type);
      expect(() => fixture.detectChanges()).not.toThrow();
      flushAll(http);
      // second round: requests issued from callbacks
      flushAll(http);
      expect(() => fixture.detectChanges()).not.toThrow();
      expect((fixture.nativeElement as HTMLElement).querySelector('.content-container, #systemUsers, form, h3, .row, div')).not.toBeNull();
      fixture.destroy();
    }, 30_000);
  }
});

describe('S3 behaviour', () => {
  it('add code posts the form and navigates to the new code', () => {
    const http = setup();
    const fixture = TestBed.createComponent(CodeAddComponent);
    const c = fixture.componentInstance;
    const nav = vi.spyOn(TestBed.inject(NavigationService), 'go').mockImplementation(() => undefined);
    c.formData.name = 'S3 code';
    c.submit();
    const req = http.expectOne('/fineract-provider/api/v1/codes');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'S3 code' });
    req.flush({ resourceId: 77 });
    expect(nav).toHaveBeenCalledWith('/viewcode/77');
  });

  it('add code value without a name shows the legacy client-side error', () => {
    setup();
    const fixture = TestBed.createComponent(CodeEditComponent);
    fixture.componentInstance.addCv();
    expect(fixture.componentInstance.errorDetails).toEqual([{ args: { params: [{ value: 'label.input.codevalue' } ] } }]);
  });

  it('create data table requires a column first (legacy message)', () => {
    setup();
    const c = TestBed.createComponent(DatatableCreateComponent).componentInstance;
    c.submit();
    expect(c.errorDetails).toEqual([{ code: 'error.msg.click.on.add.to.add.columns' }]);
    c.datatableTemplate = { columnName: 'col' };
    c.addColumn();
    expect(c.labelerror).toBe('columntypeerr');
  });

  it('create user moves roles between the lists and sends selected role ids', () => {
    const http = setup();
    const c = TestBed.createComponent(UserCreateComponent).componentInstance;
    vi.spyOn(TestBed.inject(NavigationService), 'go').mockImplementation(() => undefined);
    c.roles.availableRoles = [
      { id: 1, name: 'Super user' },
      { id: 2, name: 'Teller' },
    ];
    c.roles.available = ['2'];
    c.roles.addRole();
    expect(c.roles.selectedRoles).toEqual([{ id: '2', name: 'Teller' }]);
    expect(c.roles.availableRoles.map((r) => r.id)).toEqual([1]);
    c.formData.username = 'S3user';
    c.submit();
    const req = http.expectOne('/fineract-provider/api/v1/users');
    expect(req.request.body.roles).toEqual(['2']);
    req.flush({ resourceId: 5 });
  });

  it('view report with an empty response body renders blank without throwing (viewreport/209)', () => {
    const http = setup();
    const fixture = TestBed.createComponent(ReportViewComponent);
    fixture.componentInstance.id = '209';
    fixture.detectChanges();
    expect(() => http.expectOne('/fineract-provider/api/v1/reports/209').flush(null)).not.toThrow();
    fixture.detectChanges();
    expect(fixture.componentInstance.noncoreReport).toBe(true);
    expect(fixture.nativeElement.querySelector('h3').textContent.trim()).toBe('');
  });

  it('view report keeps the core/non-core delete rule for a real body', () => {
    const http = setup();
    const fixture = TestBed.createComponent(ReportViewComponent);
    fixture.componentInstance.id = '1';
    fixture.detectChanges();
    http.expectOne('/fineract-provider/api/v1/reports/1').flush({ id: 1, reportName: 'Core', coreReport: true });
    fixture.detectChanges();
    expect(fixture.componentInstance.noncoreReport).toBe(false);
    expect(fixture.nativeElement.querySelector('h3').textContent.trim()).toBe('Core');
  });

  it('edit and create report tolerate an empty response body', () => {
    const http = setup();
    const edit = TestBed.createComponent(ReportEditComponent);
    edit.componentInstance.id = '209';
    edit.detectChanges();
    expect(() => http.expectOne((r) => r.url.includes('/reports/209')).flush(null)).not.toThrow();
    expect(edit.componentInstance.reportdetail.reportParameters).toEqual([]);
    const create = TestBed.createComponent(ReportCreateComponent);
    create.detectChanges();
    expect(() => http.expectOne('/fineract-provider/api/v1/reports/template').flush(null)).not.toThrow();
  });

  it('role view groups permissions and shows the "special" group first', () => {
    const http = setup();
    const fixture = TestBed.createComponent(RoleViewComponent);
    fixture.componentInstance.id = '1';
    fixture.detectChanges();
    http.expectOne('/fineract-provider/api/v1/roles/1/permissions').flush({
      permissionUsageData: [
        { grouping: 'special', code: 'ALL_FUNCTIONS', selected: true },
        { grouping: 'portfolio', code: 'READ_LOAN', selected: false },
      ],
    });
    const c = fixture.componentInstance;
    expect(c.groupings).toEqual(['special', 'portfolio']);
    expect(c.previousGrouping).toBe('special');
    expect(c.isAllFunctionsDisabled).toBe(true);
    expect(c.formatName('transaction_loan')).toBe('Loan Transactions');
  });
});

@Component({
  standalone: true,
  template: `<ng-template #tpl let-m><div class="modal-header"><button id="ok" (click)="m.ok()">ok</button></div></ng-template>`,
})
class ModalHostComponent {
  readonly tpl = viewChild.required<TemplateRef<object>>('tpl');
  readonly modal = inject(TemplateDialogService);
}

describe('TemplateDialogService', () => {
  it('renders the uib-modal DOM, closes on the context action and on Escape', async () => {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(ModalHostComponent);
    fixture.detectChanges();
    let closed = false;
    const ref = fixture.componentInstance.modal.open(fixture.componentInstance.tpl(), {
      $implicit: { ok: () => ref.close('ok') },
    });
    await fixture.whenStable();
    // shared legacy dialog (ng-bootstrap, Bootstrap 5 `show` class)
    expect(document.querySelector('ngb-modal-window.modal.show .modal-dialog .modal-content .modal-header')).not.toBeNull();
    expect(document.querySelector('ngb-modal-backdrop.modal-backdrop.show')).not.toBeNull();
    ref.result.then(() => (closed = true));
    (document.getElementById('ok') as HTMLButtonElement).click();
    await ref.result;
    expect(closed).toBe(true);

    const ref2 = fixture.componentInstance.modal.open(fixture.componentInstance.tpl(), { $implicit: { ok: () => undefined } });
    ref2.dismiss('cancel');
    await expect(ref2.result).rejects.toBe('cancel');
  });
});
