import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { RunReportsController, RunReportsControllerDeps } from './run-reports.ctrl';

/**
 * `#/run_report/:name` (S9-R009). Port of `views/reports/run_reports.html` + RunReportsController.
 */
@Component({
  selector: 'mifos-r-run-reports',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './run-reports.html',
})
export class RunReportsComponent extends LegacyScreen {
  protected readonly controllerFn = RunReportsController;
  protected readonly controllerDeps = RunReportsControllerDeps;
}
