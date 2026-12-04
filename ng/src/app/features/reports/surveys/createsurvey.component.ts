import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { quiet } from '../reports-common';
import { SURVEY_IMPORTS, SurveyFormBase } from './survey-form';
import { Survey } from './surveys.api';

/**
 * `#/surveys/add` (S9-R017). Port of `views/surveys/createsurvey.html` + ManageSurveysController (create part):
 * key/name/country code, then questions with options; POST /surveys, then `#/viewsurvey/<resourceId>`.
 */
@Component({
  selector: 'mifos-r-createsurvey',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: SURVEY_IMPORTS,
  templateUrl: './createsurvey.html',
})
export class CreatesurveyComponent extends SurveyFormBase implements OnInit {
  /** ManageSurveysController also loads the survey list on this route (GET /surveys). */
  surveys: Survey[] = [];

  ngOnInit(): void {
    quiet(this.api.getAll(), (data) => (this.surveys = data));
  }

  createSurvey(): void {
    this.updateSequenceNumber();
    quiet(this.api.create(this.formData), (data) => this.nav.go('/viewsurvey/' + data.resourceId));
  }
}
