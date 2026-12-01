import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { ViewSurveyController, ViewSurveyControllerDeps } from './view-survey.ctrl';

/**
 * `#/viewsurvey/:id` (S9-R005). Port of `views/surveys/viewsurvey.html` + ViewSurveyController.
 */
@Component({
  selector: 'mifos-r-viewsurvey',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './viewsurvey.html',
})
export class ViewsurveyComponent extends LegacyScreen {
  protected readonly controllerFn = ViewSurveyController;
  protected readonly controllerDeps = ViewSurveyControllerDeps;
}
