import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS, ProductFormat, ProductNavigation, ngOptionsCompare } from '../common/product-ui';
import { TaxApi, TaxGroupForm, TaxGroupTemplate } from './tax.api';

interface NewTaxComponentRow {
  taxComponentId?: number;
  date?: Date | string;
}

/** `#/createtaxgroup` (S4-R047), CreateTaxGroupController.js: name plus tax component rows with start dates. */
@Component({
  selector: 'mifos-p-create-tax-group',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './create-tax-group.html',
})
export class CreateTaxGroupComponent implements OnInit {
  private readonly api = inject(TaxApi);
  private readonly nav = inject(ProductNavigation);
  private readonly fmt = inject(ProductFormat);

  readonly cmp = ngOptionsCompare;
  attempted: Record<string, boolean> = {};
  data: TaxGroupTemplate | null = null;
  taxComponents: NewTaxComponentRow[] = [];
  formData: TaxGroupForm = {};

  ngOnInit(): void {
    this.api.groupTemplate().subscribe((data) => (this.data = data));
  }

  addTaxComponent(): void {
    this.taxComponents.push({ date: new Date() });
  }

  deleteTaxComponent(index: number): void {
    this.taxComponents.splice(index, 1);
  }

  submit(): void {
    this.formData.locale = this.fmt.locale();
    this.formData.taxComponents = this.taxComponents.map((row) => ({
      taxComponentId: row.taxComponentId,
      startDate: this.fmt.date(row.date),
    }));
    this.formData.dateFormat = this.fmt.df();
    this.api.createGroup(this.formData).subscribe((data) => this.nav.go('/viewtaxgroup/' + data.resourceId));
  }
}
