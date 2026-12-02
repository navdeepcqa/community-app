import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ShareProductActionsController, ShareProductActionsControllerDeps } from './share-product-actions.ctrl';

/**
 * `#/shareproduct/:productId/:action` (S4-R053), `#/shareproduct/:productId/:dividendId/:action` (S4-R054). Port of `views/products/shareproductactions.html` + ShareProductActionsController.
 */
@Component({
  selector: 'mifos-p-shareproductactions',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './shareproductactions.html',
})
export class ShareproductactionsComponent extends LegacyScreen {
  protected readonly controllerFn = ShareProductActionsController;
  protected readonly controllerDeps = ShareProductActionsControllerDeps;
}
