import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportsNavigation, quiet } from '../reports-common';
import { ClientScorecard, SurveysApi } from './surveys.api';

export interface ClientSurveyRow {
  surveyName?: string;
  createdby?: string;
  date?: number[];
  score?: number;
}

/** One row per scorecard value (ViewClientSurveyController.constructSurvey). */
export function surveyRows(data: ClientScorecard[]): ClientSurveyRow[] {
  const rows: ClientSurveyRow[] = [];
  for (const card of data ?? []) {
    for (const v of card.scorecardValues ?? []) {
      rows.push({ surveyName: card.surveyName, createdby: card.username, date: v.createdOn, score: v.value });
    }
  }
  return rows;
}

/**
 * `#/clients/survey/:clientId` (S9-R006). Port of `views/surveys/viewclientsurvey.html` + ViewClientSurveyController:
 * the client's scorecards (GET /surveys/scorecards/clients/:clientId); "Take survey" goes to `#/survey/:clientId`.
 */
@Component({
  selector: 'mifos-r-viewclientsurvey',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './viewclientsurvey.html',
})
export class ViewclientsurveyComponent implements OnInit {
  readonly clientId = input<string | null>(null);
  private readonly api = inject(SurveysApi);
  private readonly nav = inject(ReportsNavigation);

  surveys: ClientSurveyRow[] = [];
  searchText: string | undefined;

  ngOnInit(): void {
    quiet(this.api.clientScorecards(this.clientId()), (data) => this.surveys.push(...surveyRows(data)));
  }

  routeTo(): void {
    this.nav.go('/survey/' + this.clientId());
  }
}
