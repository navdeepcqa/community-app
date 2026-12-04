import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { CurrencyOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS, ProductFormat, ProductNavigation, ngOptionsCompare } from '../common/product-ui';
import { Collateral, CollateralForm, CollateralsApi } from './collaterals.api';

/** `#/editcollateral/:id` (S4-R036), EditCollateralController.js. */
@Component({
  selector: 'mifos-p-editcollateral',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './editcollateral.html',
})
export class EditcollateralComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(CollateralsApi);
  private readonly nav = inject(ProductNavigation);
  private readonly fmt = inject(ProductFormat);

  readonly cmp = ngOptionsCompare;
  attempted: Record<string, boolean> = {};
  collateralId: string | null = null;
  currencyOptions: CurrencyOption[] | undefined;
  collateral: Collateral | null = null;
  formData: CollateralForm = {};

  ngOnInit(): void {
    this.collateralId = this.id();
    this.api.currencies().subscribe((data) => (this.currencyOptions = data));
    this.api.get(this.collateralId).subscribe((data) => {
      this.collateral = data;
      this.formData = {
        name: data.name,
        unitType: data.unitType,
        basePrice: data.basePrice,
        type: data.quality,
        pctToBase: data.pctToBase,
        currency: data.currency,
      };
    });
  }

  cancel(): void {
    this.nav.go('/collaterals');
  }

  submit(): void {
    this.formData.locale = this.fmt.locale();
    this.api.update(this.collateralId, this.formData).subscribe(() => this.nav.go('/viewcollateral/' + this.collateralId));
  }
}
