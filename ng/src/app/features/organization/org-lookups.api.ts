import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../core/api-config';

export interface OfficeOption {
  id: number;
  name: string;
  nameDecorated?: string;
  openingDate?: number[];
}

/** Read-only lookups several Organization screens share (same calls as the legacy resources). */
@Injectable()
export class OrgLookupsApi {
  private readonly http = inject(HttpClient);

  /** `officeResource.getAllOfficesInAlphabeticalOrder`: GET /offices?orderBy=name&sortOrder=ASC. */
  officesAlphabetical(): Observable<OfficeOption[]> {
    return this.http.get<OfficeOption[]>(API_VERSION_PATH + '/offices', {
      params: new HttpParams().set('orderBy', 'name').set('sortOrder', 'ASC'),
    });
  }

  /** `officeResource.getAllOffices`: GET /offices. */
  offices(): Observable<OfficeOption[]> {
    return this.http.get<OfficeOption[]>(API_VERSION_PATH + '/offices');
  }
}
