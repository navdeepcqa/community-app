import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { TaxApi, TaxGroup } from './tax.api';

/** `#/viewtaxgroup/:taxGroupId` (S4-R049), ViewTaxGroupController.js. */
@Component({
  selector: 'mifos-p-view-tax-group',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './view-tax-group.html',
})
export class ViewTaxGroupComponent implements OnInit {
  readonly taxGroupId = input<string | null>(null);
  private readonly api = inject(TaxApi);

  taxgroup: TaxGroup | null = null;

  ngOnInit(): void {
    this.api.group(this.taxGroupId(), 'false').subscribe((data) => (this.taxgroup = data));
  }
}
