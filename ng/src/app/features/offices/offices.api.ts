import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../core/api-config';

export interface Office {
  id: number;
  name: string;
  nameDecorated?: string;
  externalId?: string;
  openingDate?: number[];
  hierarchy?: string;
  parentId?: number;
  parentName?: string;
  allowedParents?: Office[];
}

export interface OfficeCommand {
  parentId?: number;
  name?: string;
  externalId?: string;
  locale: string;
  dateFormat: string;
  openingDate: string;
}

export interface DataTable {
  registeredTableName: string;
}

export interface DataTableDetails {
  columnHeaders: { columnName: string; columnCode?: string; columnValues?: { id: unknown; value: unknown }[] }[];
  data: { row: unknown[] }[];
}

/** Same endpoints and parameters as `officeResource` and `DataTablesResource` in ResourceFactoryProvider.js. */
@Injectable()
export class OfficesApi {
  private readonly http = inject(HttpClient);
  private readonly base = API_VERSION_PATH + '/offices';

  getAll(): Observable<Office[]> {
    return this.http.get<Office[]>(this.base);
  }

  get(id: number | string, template = false): Observable<Office> {
    const params = template ? new HttpParams().set('template', 'true') : undefined;
    return this.http.get<Office>(`${this.base}/${id}`, { params });
  }

  create(command: OfficeCommand): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(this.base, command);
  }

  update(id: number | string, command: OfficeCommand): Observable<{ resourceId: number }> {
    return this.http.put<{ resourceId: number }>(`${this.base}/${id}`, command);
  }

  dataTables(): Observable<DataTable[]> {
    return this.http.get<DataTable[]>(API_VERSION_PATH + '/datatables', {
      params: new HttpParams().set('apptable', 'm_office'),
    });
  }

  dataTableDetails(name: string, entityId: number | string): Observable<DataTableDetails> {
    return this.http.get<DataTableDetails>(`${API_VERSION_PATH}/datatables/${name}/${entityId}`, {
      params: new HttpParams().set('genericResultSet', 'true'),
    });
  }

  deleteDataTableEntries(name: string, entityId: number | string): Observable<unknown> {
    return this.http.delete(`${API_VERSION_PATH}/datatables/${name}/${entityId}`, {
      params: new HttpParams().set('genericResultSet', 'true'),
    });
  }
}
