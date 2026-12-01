import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { AdHocQuerySearchController, AdHocQuerySearchControllerDeps } from './ad-hoc-query-search.ctrl';

/**
 * `#/advsearch` (S9-R015). Port of `views/search/advsearch.html` + AdHocQuerySearchController.
 */
@Component({
  selector: 'mifos-r-advsearch',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './advsearch.html',
})
export class AdvsearchComponent extends LegacyScreen {
  protected readonly controllerFn = AdHocQuerySearchController;
  protected readonly controllerDeps = AdHocQuerySearchControllerDeps;
}
