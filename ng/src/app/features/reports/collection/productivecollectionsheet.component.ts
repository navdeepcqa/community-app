import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { ProductiveCollectionSheetController, ProductiveCollectionSheetControllerDeps } from './productive-collection-sheet.ctrl';

/**
 * `#/productivesheet/:officeId/:officeName/:meetingDate/:staffId` (S9-R012). Port of `views/collection/productivecollectionsheet.html` + ProductiveCollectionSheetController.
 */
@Component({
  selector: 'mifos-r-productivecollectionsheet',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './productivecollectionsheet.html',
})
export class ProductivecollectionsheetComponent extends LegacyScreen {
  protected readonly controllerFn = ProductiveCollectionSheetController;
  protected readonly controllerDeps = ProductiveCollectionSheetControllerDeps;
}
