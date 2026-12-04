import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ProductMix, ProductMixApi } from './product-mix.api';
import { NavigationService } from '../../../core/navigation.service';

/** `#/productmix` (S4-R038), ProductMixController.js. */
@Component({
  selector: 'mifos-p-productmix',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './productmix.html',
})
export class ProductmixComponent implements OnInit {
  private readonly api = inject(ProductMixApi);
  private readonly nav = inject(NavigationService);

  productmixes: ProductMix[] = [];

  ngOnInit(): void {
    this.api.getAll().subscribe((data) => (this.productmixes = data));
  }

  routeTo(id: number): void {
    this.nav.go('/viewproductmix/' + id);
  }
}
