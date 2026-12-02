import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { SearchController, SearchControllerDeps } from './search.ctrl';

/**
 * `#/search/:query` (S9-R007). Port of `views/search/glresults.html` + SearchController.
 */
@Component({
  selector: 'mifos-r-glresults',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './glresults.html',
})
export class GlresultsComponent extends LegacyScreen {
  protected readonly controllerFn = SearchController;
  protected readonly controllerDeps = SearchControllerDeps;
}
