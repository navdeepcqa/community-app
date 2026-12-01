import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { ManageSurveysController, ManageSurveysControllerDeps } from './manage-surveys.ctrl';

/**
 * `#/surveys` (S9-R016). Port of `views/surveys/surveys.html` + ManageSurveysController.
 */
@Component({
  selector: 'mifos-r-surveys',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './surveys.html',
})
export class SurveysComponent extends LegacyScreen {
  protected readonly controllerFn = ManageSurveysController;
  protected readonly controllerDeps = ManageSurveysControllerDeps;
}
