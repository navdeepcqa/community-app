import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { quiet } from '../reports-common';
import { Survey, SurveysApi } from './surveys.api';

/** `#/viewsurvey/:id` (S9-R005). Port of `views/surveys/viewsurvey.html` + ViewSurveyController (GET /surveys/:id). */
@Component({
  selector: 'mifos-r-viewsurvey',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './viewsurvey.html',
})
export class ViewsurveyComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(SurveysApi);

  formData: Partial<Survey> = {};
  readonly showQuestions = true;

  ngOnInit(): void {
    quiet(this.api.get(this.id()), (data) => (this.formData = data));
  }
}
