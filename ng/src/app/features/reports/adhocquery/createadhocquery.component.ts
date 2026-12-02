import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { CreateAdHocQueryController, CreateAdHocQueryControllerDeps } from './create-ad-hoc-query.ctrl';

/**
 * `#/createadhocquery/` (S9-R020). Port of `views/adhocquery/createadhocquery.html` + CreateAdHocQueryController.
 */
@Component({
  selector: 'mifos-r-createadhocquery',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './createadhocquery.html',
})
export class CreateadhocqueryComponent extends LegacyScreen {
  protected readonly controllerFn = CreateAdHocQueryController;
  protected readonly controllerDeps = CreateAdHocQueryControllerDeps;
}
