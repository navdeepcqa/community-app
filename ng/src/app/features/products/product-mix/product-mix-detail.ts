import { Directive, OnInit, TemplateRef, ViewChild, inject, input } from '@angular/core';
import { ProductDialogs } from '../common/product-ui';
import { MixProduct, ProductMix, ProductMixApi } from './product-mix.api';
import { moveProducts, restrictedIds } from './product-mix-lists';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/**
 * ViewProductMixController.js, which served both `#/viewproductmix/:id` and `#/editproductmix/:id`: the product mix,
 * moving products between the allowed and restricted lists, saving, and the delete dialog.
 */
@Directive()
export abstract class ProductMixDetail implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(ProductMixApi);
  private readonly nav = inject(NavigationService);
  private readonly dialogs = inject(ProductDialogs);

  @ViewChild('deleteproductmix') private deleteTemplate?: TemplateRef<unknown>;

  readonly cmp = sameValue;
  productmix: ProductMix | null = null;
  allowedProducts: MixProduct[] = [];
  restrictedProducts: MixProduct[] = [];
  allowed: (number | string)[] = [];
  restricted: (number | string)[] = [];

  ngOnInit(): void {
    this.api.get(this.id()).subscribe((data) => {
      this.productmix = data;
      this.allowedProducts = data.allowedProducts ?? [];
      this.restrictedProducts = data.restrictedProducts ?? [];
    });
  }

  deleteProductmix(): void {
    if (!this.deleteTemplate) {
      return;
    }
    const ref = this.dialogs.open(this.deleteTemplate, {
      delete: () =>
        this.api.delete(this.id()).subscribe(() => {
          ref.close('delete');
          this.nav.go('/productmix');
        }),
      cancel: () => ref.dismiss('cancel'),
    });
  }

  restrict(): void {
    moveProducts(this.allowed, this.allowedProducts, this.restrictedProducts, true);
  }

  allow(): void {
    moveProducts(this.restricted, this.restrictedProducts, this.allowedProducts, true);
  }

  submit(): void {
    this.api
      .update(this.id(), { restrictedProducts: restrictedIds(this.restrictedProducts) })
      .subscribe(() => this.nav.go('/viewproductmix/' + this.id()));
  }
}
