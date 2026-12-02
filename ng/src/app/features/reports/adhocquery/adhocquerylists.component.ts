import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { AdHocQueryListController, AdHocQueryListControllerDeps } from './ad-hoc-query-list.ctrl';

/**
 * `#/adhocquery/` (S9-R019). Port of `views/adhocquery/adhocquerylists.html` + AdHocQueryListController.
 */
@Component({
  selector: 'mifos-r-adhocquerylists',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './adhocquerylists.html',
})
export class AdhocquerylistsComponent extends LegacyScreen {
  protected readonly controllerFn = AdHocQueryListController;
  protected readonly controllerDeps = AdHocQueryListControllerDeps;
}
