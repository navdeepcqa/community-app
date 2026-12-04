import { NavigationService } from './core/navigation.service';
import { provideHttpClient } from '@angular/common/http';
import { HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, EnvironmentInjector, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';
import { ApiErrorStore, mapApiError } from './core/api-errors';
import { OfficeTreeComponent, buildOfficeTree } from './features/offices/office-tree.component';
import { OfficeViewComponent } from './features/offices/office-view.component';
import { OfficesApi } from './features/offices/offices.api';
import { ApiValidateComponent } from './shared/api-validate.component';
import { ChosenDirective } from './shared/chosen.directive';
import { DatePopDirective } from './shared/date-pop.directive';
import { HasPermissionDirective } from './shared/has-permission.directive';
import { PaginationComponent } from './shared/pagination.component';

const translate = () => provideTranslateService({ fallbackLang: 'en' });

describe('OfficeViewComponent', () => {
  let ctrl: HttpTestingController;
  let nav: NavigationService;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('mifosX.userPermissions', JSON.stringify(['ALL_FUNCTIONS']));
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), translate(), OfficesApi] });
    ctrl = TestBed.inject(HttpTestingController);
    nav = TestBed.inject(NavigationService);
  });

  it('shows the general tab and a data table tab, and navigates rows', () => {
    const navigate = vi.spyOn(nav, 'go').mockImplementation(() => undefined);
    const reload = vi.spyOn(nav, 'reload').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(OfficeViewComponent);
    fixture.componentRef.setInput('officeId', '2');
    fixture.detectChanges();
    ctrl
      .expectOne('/fineract-provider/api/v1/offices/2')
      .flush({ id: 2, name: 'Branch', parentName: 'Head Office', nameDecorated: '..Branch', openingDate: [2024, 1, 1], externalId: 'E' });
    ctrl.expectOne('/fineract-provider/api/v1/datatables?apptable=m_office').flush([{ registeredTableName: 'office_extra' }]);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Head Office');
    expect(text).toContain('01 January 2024');
    expect(fixture.nativeElement.querySelector('table').textContent).toContain('Branch');
    expect(fixture.nativeElement.querySelector('a[href="#/editoffice/2"]')).not.toBeNull();

    const tabs = fixture.nativeElement.querySelectorAll('ul.nav-tabs a');
    tabs[1].click();
    ctrl
      .expectOne('/fineract-provider/api/v1/datatables/office_extra/2?genericResultSet=true')
      .flush({ columnHeaders: [{ columnName: 'id' }, { columnName: 'note' }], data: [{ row: [7, 'n'] }] });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('tbody td').click();
    expect(navigate).toHaveBeenCalledWith('/viewdatatableentry/office_extra/2/7');

    fixture.nativeElement.querySelector('a.btn-danger').click();
    ctrl.expectOne((r) => r.method === 'DELETE').flush({});
    expect(reload).toHaveBeenCalled();

    tabs[0].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('E');
  });
});

describe('OfficeTreeComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [translate()] }));

  it('renders collapsed roots, expands, selects and expands all', () => {
    const fixture = TestBed.createComponent(OfficeTreeComponent);
    const nodes = buildOfficeTree([
      { id: 1, name: 'Head Office' },
      { id: 2, name: 'Child', parentId: 1 },
    ]);
    fixture.componentRef.setInput('nodes', nodes);
    fixture.componentRef.setInput('root', true);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Head Office');
    expect(el.textContent).not.toContain('() Head Office');
    expect(el.querySelector('i.collapsed')).not.toBeNull();
    (el.querySelector('i.collapsed') as HTMLElement).click();
    fixture.detectChanges();
    expect(el.querySelector('i.expanded')).not.toBeNull();
    (el.querySelector('span') as HTMLElement).click();
    fixture.detectChanges();
    expect(nodes[0].selected).toBe('selected');
    const links = el.querySelectorAll('ul > div a');
    (links[0] as HTMLElement).click();
    expect(nodes[0].collapsed).toBe(false);
    (links[1] as HTMLElement).click();
    expect(nodes[0].collapsed).toBe(true);
  });
});

describe('ApiValidateComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [translate()] }));

  it('scrolls to the top when a new API error arrives (the original showed the banner from the top)', async () => {
    vi.useFakeTimers();
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const container = document.createElement('div');
    container.id = 'mifos-reskin-ui-container';
    container.scrollTo = vi.fn() as unknown as typeof container.scrollTo;
    document.body.appendChild(container);
    const fixture = TestBed.createComponent(ApiValidateComponent);
    fixture.detectChanges();
    const store = TestBed.inject(ApiErrorStore);
    scroll.mockClear();
    store.set(mapApiError(new HttpErrorResponse({ status: 400, error: { errors: [{ userMessageGlobalisationCode: 'error.msg.x' }] } }), '/x'));
    fixture.detectChanges();
    await vi.runAllTimersAsync();
    expect(scroll).toHaveBeenCalledWith(0, 0);
    expect(container.scrollTo).toHaveBeenCalledWith({ top: 0 });
    container.remove();
    vi.useRealTimers();
    scroll.mockRestore();
  });

  it('renders nothing without errors and the legacy alert with them', () => {
    const fixture = TestBed.createComponent(ApiValidateComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.alert')).toBeNull();
    const store = TestBed.inject(ApiErrorStore);
    store.set(mapApiError(new HttpErrorResponse({ status: 403, error: { errors: [{ userMessageGlobalisationCode: 'error.msg.x' }] } }), '/x'));
    fixture.detectChanges();
    const alert = fixture.nativeElement.querySelector('.alert.alert-danger');
    expect(alert.textContent).toContain(' field is required'); // kept like the original: existing ContextQA cases assert it
    expect(alert.textContent).toContain('error.msg.x -');
    store.clear();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.alert')).toBeNull();
  });

  it('shows the status text for a 500 and the field name for client-side required messages', () => {
    const fixture = TestBed.createComponent(ApiValidateComponent);
    const store = TestBed.inject(ApiErrorStore);
    store.set(mapApiError(new HttpErrorResponse({ status: 500 }), '/x'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.alert.alert-danger').textContent).toContain('Internal Server Error [500].');
    store.clear();
    fixture.componentRef.setInput('details', [{ args: { params: [{ value: 'label.input.codevalue' }] } }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.alert.alert-danger').textContent).toContain('label.input.codevalue field is required');
  });
});

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, DatePopDirective, HasPermissionDirective, ChosenDirective, PaginationComponent],
  template: `
    <input id="d" mifosDatePop [formControl]="date" [minDate]="[2024, 1, 1]" [maxDate]="max" />
    <a id="p" [mifosHasPermission]="perm()">x</a>
    <select id="s" [formControl]="sel" [mifosChosen]="[1]"><option [ngValue]="1">one</option></select>
    <mifos-pagination [page]="1" [totalItems]="40" [itemsPerPage]="15" (pageChange)="page = $event" />
  `,
})
class HostComponent {
  date = new FormControl<Date | string | null>(new Date(2024, 0, 5));
  sel = new FormControl(1);
  max = new Date(2030, 0, 1);
  perm = signal('CREATE_OFFICE');
  page = 0;
}

describe('shared directives', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [translate()] });
  });

  it('date pop: formats the value, parses typing, opens the calendar on focus and closes on Escape', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#d');
    expect(input.value).toBe('05 January 2024');
    input.value = '10 February 2024';
    input.dispatchEvent(new Event('input'));
    expect((fixture.componentInstance.date.value as Date).getMonth()).toBe(1);
    input.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(document.querySelector('ngb-datepicker.mifos-date-pop')).not.toBeNull();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.querySelector('ngb-datepicker.mifos-date-pop')).toBeNull();
    input.dispatchEvent(new Event('blur'));
    fixture.componentInstance.date.disable();
    expect(input.disabled).toBe(true);
  });

  it('has-permission: hides without the permission and shows with it', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const link: HTMLElement = fixture.nativeElement.querySelector('#p');
    expect(link.style.display).toBe('none');
    localStorage.setItem('mifosX.userPermissions', JSON.stringify(['CREATE_OFFICE']));
    const fixture2 = TestBed.createComponent(HostComponent);
    fixture2.detectChanges();
    expect(fixture2.nativeElement.querySelector('#p').style.display).toBe('');
  });

  it('chosen: renders the Chosen combobox next to the (hidden) native select; pagination emits pages', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const select = fixture.nativeElement.querySelector('#s') as HTMLSelectElement;
    expect(select).not.toBeNull();
    expect(select.style.display).toBe('none');
    expect(fixture.nativeElement.querySelector('#s_chosen.chosen-container .chosen-single')).not.toBeNull();
    const links = fixture.nativeElement.querySelectorAll('ul.pagination a');
    (links[3] as HTMLElement).click(); // page 2
    expect(fixture.componentInstance.page).toBe(2);
    fixture.destroy();
  });
});

@Component({ selector: 'mifos-dummy', standalone: true, template: '<p class="dummy">{{ officeId() }}</p>' })
class DummyScreenComponent {
  readonly officeId = input<string | null>(null);
}

describe('LazyRouteComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('creates the feature injector once, loads the screen and passes the route id', async () => {
    const lazy = await import('./lazy-route.component');
    lazy.resetFeatureInjector();
    lazy.SCREENS['dummy'] = async () => DummyScreenComponent;
    const fixture = TestBed.createComponent(lazy.LazyRouteComponent);
    fixture.componentRef.setInput('screen', 'dummy');
    fixture.componentRef.setInput('routeId', '3');
    fixture.detectChanges();
    // wait for the lazy screen to load and render (no fixed sleep: poll until it is there, bounded)
    const host: HTMLElement = fixture.nativeElement.parentElement ?? fixture.nativeElement;
    const rendered = () => (document.querySelector('p.dummy')?.textContent ?? host.textContent ?? '').includes('3');
    for (let i = 0; i < 200 && !rendered(); i++) {
      await fixture.whenStable();
      fixture.detectChanges();
      await new Promise((r) => setTimeout(r, 10));
    }
    expect(document.querySelector('p.dummy')?.textContent ?? host.textContent).toContain('3');
    const injector = await lazy.loadFeatureInjector(TestBed.inject(EnvironmentInjector));
    expect(await lazy.loadFeatureInjector(TestBed.inject(EnvironmentInjector))).toBe(injector);
    fixture.componentRef.setInput('routeId', '4');
    fixture.detectChanges();
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fixture.componentRef.setInput('screen', 'nope');
    fixture.detectChanges();
    expect(spy).toHaveBeenCalled();
    fixture.destroy();
    delete lazy.SCREENS['dummy'];
  });
});

describe('prefetchScreens', () => {
  it('waits for page load, the priority chunks and a signed-in user, then fetches the screens', async () => {
    const lazy = await import('./lazy-route.component');
    lazy.resetFeatureInjector();
    const loaded = vi.fn(async () => DummyScreenComponent);
    lazy.SCREENS['prefetch-test'] = loaded;
    let onLoad: (() => void) | null = null;
    const fakeWin = {
      document: { readyState: 'loading' },
      addEventListener: (_: string, fn: () => void) => (onLoad = fn),
      setTimeout: (fn: () => void) => fn(),
    } as unknown as Window;
    TestBed.configureTestingModule({});
    let signIn!: () => void;
    const signedIn = new Promise<void>((r) => (signIn = r));
    lazy.prefetchScreens(TestBed.inject(EnvironmentInjector), fakeWin, signedIn);
    expect(loaded).not.toHaveBeenCalled();
    onLoad!();
    // priority set (sign-in services, home) first; the bulk prefetch waits for a signed-in user
    await new Promise((r) => setTimeout(r, 50));
    expect(loaded).not.toHaveBeenCalled();
    signIn();
    await vi.waitFor(() => expect(loaded).toHaveBeenCalled());
    // the shared feature injector is created during the idle prefetch too (not on the first screen visit)
    const injector = await lazy.loadFeatureInjector(TestBed.inject(EnvironmentInjector));
    expect(await lazy.loadFeatureInjector(TestBed.inject(EnvironmentInjector))).toBe(injector);
    delete lazy.SCREENS['prefetch-test'];
  });
});
