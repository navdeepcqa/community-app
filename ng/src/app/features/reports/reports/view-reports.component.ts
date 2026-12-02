import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { ViewReportsController, ViewReportsControllerDeps } from './view-reports.ctrl';

/**
 * `#/reports/:type` (S9-R008). Port of `views/reports/view_reports.html` + ViewReportsController.
 */
@Component({
  selector: 'mifos-r-view-reports',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './view-reports.html',
})
export class ViewReportsComponent extends LegacyScreen {
  protected readonly controllerFn = ViewReportsController;
  protected readonly controllerDeps = ViewReportsControllerDeps;
}
