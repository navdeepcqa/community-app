import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { XBRLController, XBRLControllerDeps } from './xbrl.ctrl';

/**
 * `#/xbrl` (S9-R010). Port of `views/reports/xbrl.html` + XBRLController.
 */
@Component({
  selector: 'mifos-r-xbrl',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './xbrl.html',
})
export class XbrlComponent extends LegacyScreen {
  /** `glaccount.label` (the typeahead suggestion text). */
  readonly glLabel = (g: { label?: string } | null) => g?.label ?? '';
  protected readonly controllerFn = XBRLController;
  protected readonly controllerDeps = XBRLControllerDeps;
}
