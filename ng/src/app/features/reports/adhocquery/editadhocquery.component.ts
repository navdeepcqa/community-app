import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { EditAdHocQueryController, EditAdHocQueryControllerDeps } from './edit-ad-hoc-query.ctrl';

/**
 * `#/editadhocquery/:id` (S9-R022). Port of `views/adhocquery/editadhocquery.html` + EditAdHocQueryController.
 */
@Component({
  selector: 'mifos-r-editadhocquery',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './editadhocquery.html',
})
export class EditadhocqueryComponent extends LegacyScreen {
  protected readonly controllerFn = EditAdHocQueryController;
  protected readonly controllerDeps = EditAdHocQueryControllerDeps;
}
