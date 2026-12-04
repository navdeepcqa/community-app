import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';

/** `#/products` (S4-R001): links to the product screens, each shown for its read permission (views/products/products.html). */
@Component({
  selector: 'mifos-p-products',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './products.html',
})
export class ProductsComponent {}
