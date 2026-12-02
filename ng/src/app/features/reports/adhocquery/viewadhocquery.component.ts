import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { ViewAdHocQueryController, ViewAdHocQueryControllerDeps } from './view-ad-hoc-query.ctrl';

/**
 * `#/viewadhocquery/:id` (S9-R021). Port of `views/adhocquery/viewadhocquery.html` + ViewAdHocQueryController.
 */
@Component({
  selector: 'mifos-r-viewadhocquery',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './viewadhocquery.html',
})
export class ViewadhocqueryComponent extends LegacyScreen {
  protected readonly controllerFn = ViewAdHocQueryController;
  protected readonly controllerDeps = ViewAdHocQueryControllerDeps;
}
