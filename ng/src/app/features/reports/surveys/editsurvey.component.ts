import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { EditSurveyController, EditSurveyControllerDeps } from './edit-survey.ctrl';

/**
 * `#/editsurvey/:id` (S9-R018). Port of `views/surveys/editsurvey.html` + EditSurveyController.
 */
@Component({
  selector: 'mifos-r-editsurvey',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './editsurvey.html',
})
export class EditsurveyComponent extends LegacyScreen {
  protected readonly controllerFn = EditSurveyController;
  protected readonly controllerDeps = EditSurveyControllerDeps;
}
