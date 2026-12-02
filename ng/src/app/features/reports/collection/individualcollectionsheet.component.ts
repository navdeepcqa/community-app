import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { IndividualCollectionSheetController, IndividualCollectionSheetControllerDeps } from './individual-collection-sheet.ctrl';

/**
 * `#/individualcollectionsheet` (S9-R014). Port of `views/collection/individualcollectionsheet.html` + IndividualCollectionSheetController.
 */
@Component({
  selector: 'mifos-r-individualcollectionsheet',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './individualcollectionsheet.html',
})
export class IndividualcollectionsheetComponent extends LegacyScreen {
  protected readonly controllerFn = IndividualCollectionSheetController;
  protected readonly controllerDeps = IndividualCollectionSheetControllerDeps;
}
