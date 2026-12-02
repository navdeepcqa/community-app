import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';

/**
 * `#/products` (S4-R001). Port of `views/products/products.html`.
 */
@Component({
  selector: 'mifos-p-products',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './products.html',
})
export class ProductsComponent extends LegacyScreen {
  protected readonly controllerFn = (): void => undefined;
  protected readonly controllerDeps: string[] = [];
}
