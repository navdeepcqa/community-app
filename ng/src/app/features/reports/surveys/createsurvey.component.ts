import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { ManageSurveysController, ManageSurveysControllerDeps } from './manage-surveys.ctrl';

/**
 * `#/surveys/add` (S9-R017). Port of `views/surveys/createsurvey.html` + ManageSurveysController.
 */
@Component({
  selector: 'mifos-r-createsurvey',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './createsurvey.html',
})
export class CreatesurveyComponent extends LegacyScreen {
  protected readonly controllerFn = ManageSurveysController;
  protected readonly controllerDeps = ManageSurveysControllerDeps;
}
