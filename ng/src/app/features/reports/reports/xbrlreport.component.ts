import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { XBRLReportController, XBRLReportControllerDeps } from './xbrlreport.ctrl';

/**
 * `#/xbrlreport` (S9-R011). Port of `views/reports/xbrlreport.html` + XBRLReportController.
 */
@Component({
  selector: 'mifos-r-xbrlreport',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './xbrlreport.html',
})
export class XbrlreportComponent extends LegacyScreen {
  protected readonly controllerFn = XBRLReportController;
  protected readonly controllerDeps = XBRLReportControllerDeps;
}
