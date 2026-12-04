import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { quiet } from '../reports-common';
import { SURVEY_IMPORTS, SurveyFormBase } from './survey-form';
import { SurveyQuestion } from './surveys.api';

/**
 * `#/editsurvey/:id` (S9-R018). Port of `views/surveys/editsurvey.html` + EditSurveyController: GET /surveys/:id,
 * same form as create, PUT /surveys/:id, then `#/viewsurvey/<resourceId>`.
 */
@Component({
  selector: 'mifos-r-editsurvey',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: SURVEY_IMPORTS,
  templateUrl: './editsurvey.html',
})
export class EditsurveyComponent extends SurveyFormBase implements OnInit {
  readonly id = input<string | null>(null);

  constructor() {
    super();
    this.formData = {} as typeof this.formData;
    this.showQuestions = true;
  }

  ngOnInit(): void {
    quiet(this.api.get(this.id()), (data) => (this.formData = data));
  }

  /** EditSurveyController's version: no `responseDatas` guard. */
  override showOptionForm(question: SurveyQuestion): void {
    question.responseDatas.push({});
  }

  updateSurvey(): void {
    this.updateSequenceNumber();
    quiet(this.api.update(this.id(), this.formData), (data) => this.nav.go('/viewsurvey/' + data.resourceId));
  }
}
