import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { TaxApi, TaxGroupForm, TaxGroupTemplate } from './tax.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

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
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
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
    this.formData.locale = this.fmt.localeCode;
    this.formData.taxComponents = this.taxComponents.map((row) => ({
      taxComponentId: row.taxComponentId,
      startDate: this.fmt.date(row.date),
    }));
    this.formData.dateFormat = this.fmt.dateFormat;
    this.api.createGroup(this.formData).subscribe((data) => this.nav.go('/viewtaxgroup/' + data.resourceId));
  }
}
