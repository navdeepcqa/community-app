import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { TaxApi, TaxComponent } from './tax.api';

/** `#/viewtaxcomponent/:taxComponentId` (S4-R045), ViewTaxComponentController.js. */
@Component({
  selector: 'mifos-p-view-tax-component',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './view-tax-component.html',
})
export class ViewTaxComponentComponent implements OnInit {
  readonly taxComponentId = input<string | null>(null);
  private readonly api = inject(TaxApi);

  taxComponent: TaxComponent | null = null;

  ngOnInit(): void {
    this.api.component(this.taxComponentId(), 'true').subscribe((data) => (this.taxComponent = data));
  }
}
