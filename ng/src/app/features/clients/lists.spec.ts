import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { CenterListComponent, ClientListComponent, GroupListComponent } from './lists.component';
import { S5Api } from './s5.api';
import { NavigationService } from '../../core/navigation.service';

const API = '/fineract-provider/api/v1';

function setup(): HttpTestingController {
  localStorage.removeItem('mifosX.searchCriteria');
  TestBed.configureTestingModule({
    providers: [S5Api, provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideTranslateService({ fallbackLang: 'en' })],
  });
  return TestBed.inject(HttpTestingController);
}

describe('client/group/center lists (composed EntityListState)', () => {
  it('client list loads 15 per page, searches clients and identifiers, keeps no filter memory', () => {
    const http = setup();
    const fixture = TestBed.createComponent(ClientListComponent);
    fixture.detectChanges();
    http.expectOne(`${API}/clients?limit=15&offset=0`).flush({ totalFilteredRecords: 1, pageItems: [{ id: 1, displayName: 'A' }] });
    const list = fixture.componentInstance.list;
    expect(list.total()).toBe(1);
    list.searchText = '"Ann"';
    list.search();
    http
      .expectOne((r) => r.url === `${API}/search` && r.params.get('resource') === 'clients,clientIdentifiers' && r.params.get('exactMatch') === 'true')
      .flush([{ entityId: 7, entityType: 'CLIENT', entityName: 'Ann', entityStatus: { code: 'clientStatusType.active' } }]);
    expect(list.rows()[0]).toMatchObject({ id: 7, displayName: 'Ann' });
    list.filterText.set('x');
    list.onFilter();
    expect(localStorage.getItem('mifosX.searchCriteria')).toBeNull();
  });

  it('group list remembers the filter text and opens the group view', () => {
    const http = setup();
    const go = vi.spyOn(TestBed.inject(NavigationService), 'go').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(GroupListComponent);
    fixture.detectChanges();
    http.expectOne(`${API}/groups?limit=15&offset=0&orderBy=name&paged=true&sortOrder=ASC`).flush({ totalFilteredRecords: 0, pageItems: [] });
    const list = fixture.componentInstance.list;
    list.filterText.set('grp');
    list.onFilter();
    expect(JSON.parse(localStorage.getItem('mifosX.searchCriteria')!)).toEqual({ groups: 'grp' });
    list.routeTo(4);
    expect(go).toHaveBeenCalledWith('/viewgroup/4');
  });

  it('center list keeps only CENTER search hits and hides closed centers until "Show all"', () => {
    const http = setup();
    const fixture = TestBed.createComponent(CenterListComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === `${API}/centers`).flush({ totalFilteredRecords: 0, pageItems: [] });
    const list = fixture.componentInstance.list;
    list.searchText = 'c';
    list.search();
    http
      .expectOne((r) => r.url === `${API}/search` && r.params.get('resource') === 'groups')
      .flush([
        { entityId: 1, entityType: 'GROUP', entityName: 'g' },
        { entityId: 2, entityType: 'CENTER', entityName: 'c', entityStatus: { code: 'groupingStatusType.closed' } },
      ]);
    expect(list.rows().map((r) => r.id)).toEqual([2]);
    expect(list.isHidden(list.rows()[0])).toBe(true);
    list.showClosed.set(true);
    expect(list.isHidden(list.rows()[0])).toBe(false);
  });
});
