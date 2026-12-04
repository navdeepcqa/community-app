import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { RateForm, RatesApi } from './rates.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/** `#/editrate/:rateId` (S4-R058), EditRateController.js: percentage and active flag (name is read-only). */
@Component({
  selector: 'mifos-p-editrate',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './editrate.html',
})
export class EditrateComponent implements OnInit {
  readonly rateId = input<string | null>(null);
  private readonly api = inject(RatesApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  attempted: Record<string, boolean> = {};
  formData: RateForm = {};

  ngOnInit(): void {
    this.api.get(this.rateId()).subscribe((data) => {
      this.formData = {
        id: data.id,
        name: data.name,
        active: data.active,
        percentage: data.percentage,
        productApply: data.productApply,
      };
    });
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.active = this.formData.active || false;
    this.api.update(this.rateId(), this.formData).subscribe(() => this.nav.go('/viewrate/' + this.rateId()));
  }
}
