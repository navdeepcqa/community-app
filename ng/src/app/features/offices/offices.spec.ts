import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { OfficeListComponent, matchesFilter, orderByName } from './office-list.component';
import { OfficeEditComponent } from './office-edit.component';
import { createOfficeForm, officeCommand } from './office-form';
import { buildOfficeTree } from './office-tree.component';
import { toDataTableView } from './office-view.component';
import { Office, OfficesApi } from './offices.api';

const offices: Office[] = [
  { id: 1, name: 'Head Office', openingDate: [2009, 1, 1], nameDecorated: 'Head Office' },
  { id: 2, name: 'branch B', parentId: 1, parentName: 'Head Office', externalId: 'EXT-B' },
  { id: 3, name: 'Branch A', parentId: 2, parentName: 'branch B' },
];

describe('office list helpers', () => {
  it('filters like AngularJS filter:text (any value, case-insensitive)', () => {
    expect(matchesFilter(offices[1], 'ext-b')).toBe(true);
    expect(matchesFilter(offices[1], 'head')).toBe(true); // parentName
    expect(matchesFilter(offices[2], 'zzz')).toBe(false);
    expect(matchesFilter(offices[2], '')).toBe(true);
    expect(matchesFilter({ $$hashKey: 'abc', name: 'x' }, 'abc')).toBe(false);
  });

  it('orders by name case-insensitively', () => {
    expect(orderByName(offices).map((o) => o.id)).toEqual([3, 2, 1]);
  });

  it('builds the tree with every node collapsed', () => {
    const roots = buildOfficeTree(offices);
    expect(roots.map((r) => r.id)).toEqual([1]);
    expect(roots[0].children[0].children[0].name).toBe('Branch A');
    expect(roots[0].collapsed).toBe('true');
  });
});

describe('officeCommand', () => {
  const opts = { locale: 'en', dateFormat: 'dd MMMM yyyy', formatDate: () => '01 December 2026', includeParent: true };

  it('builds the legacy create body (untouched optional fields omitted)', () => {
    const form = createOfficeForm();
    form.patchValue({ name: 'S1-x', parentId: 1 });
    expect(officeCommand(form, opts)).toEqual({ parentId: 1, name: 'S1-x', locale: 'en', dateFormat: 'dd MMMM yyyy', openingDate: '01 December 2026' });
  });

  it('keeps an external id, even an emptied one', () => {
    const form = createOfficeForm();
    form.patchValue({ name: 'S1-x', parentId: 1, externalId: '' });
    expect(officeCommand(form, opts).externalId).toBe('');
  });
});

describe('toDataTableView', () => {
  it('handles single-row tables and code values', () => {
    const view = toDataTableView({
      columnHeaders: [{ columnName: 'office_id' }, { columnName: 'Gender_cd_gender', columnCode: 'Gender', columnValues: [{ id: 5, value: 'Female' }] }],
      data: [{ row: [1, 5] }],
    });
    expect(view.isMultirow).toBe(false);
    expect(view.showEdit).toBe(true);
    expect(view.singleRow).toEqual([{ key: 'office_id', value: 1 }, { key: 'Gender_cd_gender', value: 'Female' }]);
  });

  it('handles multi-row and empty tables', () => {
    const multi = toDataTableView({ columnHeaders: [{ columnName: 'id' }], data: [{ row: [1] }] });
    expect(multi.isMultirow && multi.showAdd && !multi.showEdit).toBe(true);
    const empty = toDataTableView({ columnHeaders: [{ columnName: 'id' }], data: [] });
    expect(empty.isData).toBe(false);
    expect(empty.showAdd).toBe(true);
  });
});

describe('offices components', () => {
  let ctrl: HttpTestingController;
  const navigate = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('mifosX.userPermissions', JSON.stringify(['ALL_FUNCTIONS']));
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslateService({ fallbackLang: 'en' }), OfficesApi],
    });
    const bridge = TestBed.inject(LegacyBridgeService);
    vi.spyOn(bridge, 'navigate').mockImplementation(navigate);
    ctrl = TestBed.inject(HttpTestingController);
    navigate.mockReset();
  });

  it('lists offices sorted by name, 15 per page, and routes on click', async () => {
    const fixture = TestBed.createComponent(OfficeListComponent);
    fixture.detectChanges();
    const many: Office[] = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, name: 'Office ' + String(i + 1).padStart(2, '0') }));
    ctrl.expectOne('/fineract-provider/api/v1/offices').flush(many);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows.length).toBe(15);
    expect(rows[0].textContent).toContain('Office 01');
    expect(fixture.nativeElement.querySelector('ul.pagination')).not.toBeNull();
    rows[0].querySelector('td').click();
    expect(navigate).toHaveBeenCalledWith('/viewoffice/1');
    expect(localStorage.getItem('mifosX.searchCriteria')).toBe('{"offices":null}');
  });

  it('create: blocks an empty name, then posts the legacy body and opens the new office', () => {
    const fixture = TestBed.createComponent(OfficeEditComponent);
    fixture.detectChanges();
    ctrl.expectOne('/fineract-provider/api/v1/offices').flush(offices);
    fixture.detectChanges();
    const form: HTMLFormElement = fixture.nativeElement.querySelector('form');
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('small.error')).not.toBeNull();
    ctrl.expectNone((r) => r.method === 'POST');

    fixture.componentInstance.form.patchValue({ name: 'S1-new', openingDate: new Date(2026, 11, 1) });
    form.dispatchEvent(new Event('submit'));
    const post = ctrl.expectOne((r) => r.method === 'POST');
    expect(post.request.body).toEqual({ parentId: 1, name: 'S1-new', locale: 'en', dateFormat: 'dd MMMM yyyy', openingDate: '01 December 2026' });
    post.flush({ resourceId: 99 });
    expect(navigate).toHaveBeenCalledWith('/viewoffice/99');
  });

  it('edit: loads the template and PUTs to the office', () => {
    const fixture = TestBed.createComponent(OfficeEditComponent);
    fixture.componentRef.setInput('officeId', '2');
    fixture.detectChanges();
    ctrl.expectOne('/fineract-provider/api/v1/offices').flush(offices);
    ctrl
      .expectOne('/fineract-provider/api/v1/offices/2?template=true')
      .flush({ ...offices[1], openingDate: [2024, 1, 1], allowedParents: [offices[0]] });
    fixture.detectChanges();
    expect(fixture.componentInstance.form.value.name).toBe('branch B');
    expect(fixture.componentInstance.isHeadOffice()).toBe(false);
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    const put = ctrl.expectOne((r) => r.method === 'PUT');
    expect(put.request.url).toBe('/fineract-provider/api/v1/offices/2');
    expect(put.request.body).toMatchObject({ name: 'branch B', parentId: 1, externalId: 'EXT-B', openingDate: '01 January 2024' });
    put.flush({ resourceId: 2 });
    expect(navigate).toHaveBeenCalledWith('/viewoffice/2');
  });
});

describe('office form ngTrim parity', () => {
  it('trims name/externalId in the command and treats whitespace-only name as missing', async () => {
    const { createOfficeForm, officeCommand } = await import('./office-form');
    const form = createOfficeForm();
    form.controls.name.setValue('   ');
    expect(form.controls.name.hasError('required')).toBe(true);
    form.controls.name.setValue('  S1 Trim  ');
    form.controls.externalId.setValue('  EXT-1 ');
    expect(form.controls.name.valid).toBe(true);
    const cmd = officeCommand(form, { locale: 'en', dateFormat: 'dd MMMM yyyy', formatDate: () => '01 December 2026', includeParent: false });
    expect(cmd.name).toBe('S1 Trim');
    expect(cmd.externalId).toBe('EXT-1');
  });
});
