import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';

export interface SurveyResponse {
  text?: string;
  value?: number;
  sequenceNo?: number;
}

export interface SurveyQuestion {
  key?: string;
  text?: string;
  description?: string;
  sequenceNo?: number;
  responseDatas: SurveyResponse[];
}

export interface Survey {
  id?: number;
  key?: string;
  name?: string;
  description?: string;
  countryCode?: string;
  validFrom?: number;
  validTo?: number;
  questionDatas: SurveyQuestion[];
}

export interface ScorecardValue {
  createdOn?: number[];
  value?: number;
}

export interface ClientScorecard {
  surveyName?: string;
  username?: string;
  scorecardValues?: ScorecardValue[];
}

/** `surveyResource` (`/surveys/:surveyId`) and `clientSurveyScorecardResource` (`/surveys/scorecards/clients/:clientId`). */
@Injectable({ providedIn: 'root' })
export class SurveysApi {
  private readonly http = inject(HttpClient);
  private readonly base = API_VERSION_PATH + '/surveys';

  private url(id: string | number | null | undefined): string {
    return id === null || id === undefined || id === '' ? this.base : `${this.base}/${encodeURIComponent(String(id))}`;
  }

  getAll(): Observable<Survey[]> {
    return this.http.get<Survey[]>(this.base);
  }

  get(id: string | number | null): Observable<Survey> {
    return this.http.get<Survey>(this.url(id));
  }

  create(body: Survey): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(this.base, body);
  }

  update(id: string | number | null, body: Survey): Observable<{ resourceId: number }> {
    return this.http.put<{ resourceId: number }>(this.url(id), body);
  }

  /**
   * `activateOrDeactivate({surveyId, command})`: angular-resource sends the lone object of a POST action as the body
   * and reads `surveyId`/`command` from it, so the request is `POST /surveys/:id?command=…` with that same body.
   */
  activateOrDeactivate(surveyId: number, command: 'activate' | 'deactivate'): Observable<unknown> {
    return this.http.post(this.url(surveyId), { surveyId, command }, { params: { command } });
  }

  clientScorecards(clientId: string | number | null): Observable<ClientScorecard[]> {
    return this.http.get<ClientScorecard[]>(`${this.base}/scorecards/clients${clientId ? '/' + encodeURIComponent(String(clientId)) : ''}`);
  }
}
