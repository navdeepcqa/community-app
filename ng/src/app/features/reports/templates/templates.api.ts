import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';

export interface IdName {
  id: number;
  name: string;
}

export interface TemplateMapper {
  mapperorder?: number;
  mapperkey?: string;
  mappervalue?: string;
}

export interface TemplateData {
  id: number;
  name?: string;
  entity?: string;
  type?: string;
  text?: string;
  mappers?: TemplateMapper[];
}

/** `GET /templates/template` and `GET /templates/:id/template`. */
export interface TemplateDetails {
  entities?: IdName[];
  types?: IdName[];
  template?: TemplateData;
}

/** A mapper row as the form edits it (and as the API receives it). */
export interface MapperRow {
  mappersorder: number;
  mapperskey: string;
  mappersvalue: string;
  /** UI only ('true' on the first, default row); removed before saving. */
  defaultAddIcon?: string;
}

export interface TemplateForm {
  entity?: number | null;
  type?: number | null;
  name?: string;
  text?: string;
  mappers?: MapperRow[];
}

/** `templateResource`: `/templates/:templateId/:resourceType`. */
@Injectable({ providedIn: 'root' })
export class TemplatesApi {
  private readonly http = inject(HttpClient);
  private readonly base = API_VERSION_PATH + '/templates';

  private url(id?: string | number | null, resourceType?: string): string {
    let url = this.base;
    if (id !== undefined && id !== null && id !== '') {
      url += '/' + encodeURIComponent(String(id));
    }
    return resourceType ? url + '/' + resourceType : url;
  }

  getAll(): Observable<TemplateData[]> {
    return this.http.get<TemplateData[]>(this.base);
  }

  get(id: string | number): Observable<TemplateData> {
    return this.http.get<TemplateData>(this.url(id));
  }

  /** The create/edit template (entities, types and, for an id, the template itself). */
  details(id?: string | number | null): Observable<TemplateDetails> {
    return this.http.get<TemplateDetails>(this.url(id, 'template'));
  }

  create(body: TemplateForm): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(this.base, body);
  }

  update(id: string | number, body: TemplateForm): Observable<{ resourceId: number }> {
    return this.http.put<{ resourceId: number }>(this.url(id), body);
  }

  delete(id: string | number): Observable<unknown> {
    return this.http.delete(this.url(id));
  }
}
