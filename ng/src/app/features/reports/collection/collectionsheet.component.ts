import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { CollectionSheetController, CollectionSheetControllerDeps } from './collection-sheet.ctrl';

/**
 * `#/entercollectionsheet` (S9-R013). Port of `views/collection/collectionsheet.html` + CollectionSheetController.
 */
@Component({
  selector: 'mifos-r-collectionsheet',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './collectionsheet.html',
})
export class CollectionsheetComponent extends LegacyScreen {
  protected readonly controllerFn = CollectionSheetController;
  protected readonly controllerDeps = CollectionSheetControllerDeps;
}
