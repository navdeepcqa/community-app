import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { ViewClientSurveyController, ViewClientSurveyControllerDeps } from './view-client-survey.ctrl';

/**
 * `#/clients/survey/:clientId` (S9-R006). Port of `views/surveys/viewclientsurvey.html` + ViewClientSurveyController.
 */
@Component({
  selector: 'mifos-r-viewclientsurvey',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './viewclientsurvey.html',
})
export class ViewclientsurveyComponent extends LegacyScreen {
  protected readonly controllerFn = ViewClientSurveyController;
  protected readonly controllerDeps = ViewClientSurveyControllerDeps;
}
