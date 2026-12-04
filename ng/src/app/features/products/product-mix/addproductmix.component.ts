import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { MixProduct, ProductMix, ProductMixApi } from './product-mix.api';
import { moveProducts, restrictedIds } from './product-mix-lists';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** `#/addproductmix` (S4-R041), AddProductMixController.js. */
@Component({
  selector: 'mifos-p-addproductmix',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './addproductmix.html',
})
export class AddproductmixComponent implements OnInit {
  private readonly api = inject(ProductMixApi);
  private readonly nav = inject(NavigationService);

  readonly cmp = sameValue;
  attempted: Record<string, boolean> = {};
  formData: { productId?: number } = {};
  products: { id: number; name?: string }[] | undefined = [];
  productmix: ProductMix | null = null;
  allowedProducts: MixProduct[] = [];
  restrictedProducts: MixProduct[] = [];
  allowed: (number | string)[] = [];
  restricted: (number | string)[] = [];

  ngOnInit(): void {
    this.api.template().subscribe((data) => (this.products = data.productOptions));
  }

  productInfo(id: number | undefined): void {
    this.api.get(id, true).subscribe((data) => {
      this.productmix = data;
      this.allowedProducts = data.allowedProducts ?? [];
      this.restrictedProducts = data.restrictedProducts ?? [];
    });
  }

  restrict(): void {
    moveProducts(this.allowed, this.allowedProducts, this.restrictedProducts, false);
  }

  allow(): void {
    moveProducts(this.restricted, this.restrictedProducts, this.allowedProducts, false);
  }

  submit(): void {
    this.api
      .create(this.formData.productId, { restrictedProducts: restrictedIds(this.restrictedProducts) })
      .subscribe((data) => this.nav.go('/viewproductmix/' + data.productId));
  }
}
