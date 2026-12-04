import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CurrencyOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS, ProductFormat, ProductNavigation, ngOptionsCompare } from '../common/product-ui';
import { CollateralForm, CollateralsApi } from './collaterals.api';

/** `#/createcollateral` (S4-R034), CreateCollateralController.js. */
@Component({
  selector: 'mifos-p-createcollateral',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './createcollateral.html',
})
export class CreatecollateralComponent implements OnInit {
  private readonly api = inject(CollateralsApi);
  private readonly nav = inject(ProductNavigation);
  private readonly fmt = inject(ProductFormat);

  readonly cmp = ngOptionsCompare;
  attempted: Record<string, boolean> = {};
  currencyOptions: CurrencyOption[] = [];
  formData: CollateralForm = {};

  ngOnInit(): void {
    this.api.currencies().subscribe((data) => (this.currencyOptions = data));
  }

  cancel(): void {
    this.nav.go('/collaterals/');
  }

  submit(): void {
    this.formData.locale = this.fmt.locale();
    this.api.create(this.formData).subscribe((data) => this.nav.go('/viewcollateral/' + data.resourceId));
  }
}
