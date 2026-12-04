import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CurrencyOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { CollateralForm, CollateralsApi } from './collaterals.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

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
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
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
    this.formData.locale = this.fmt.localeCode;
    this.api.create(this.formData).subscribe((data) => this.nav.go('/viewcollateral/' + data.resourceId));
  }
}
