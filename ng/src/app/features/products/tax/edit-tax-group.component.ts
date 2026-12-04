import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { TaxApi, TaxGroup, TaxGroupComponentBody, TaxGroupForm } from './tax.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

interface TaxComponentRow {
  id?: number;
  name?: string;
  taxComponentId?: number;
  date?: Date | string;
  endDate?: Date | string;
  canModify?: boolean;
  new: boolean;
}

/**
 * `#/edittaxgroup/:taxGroupId` (S4-R050), EditTaxGroupController.js: existing associations can only get an end date
 * (none when already ended); new rows send the component and start date.
 */
@Component({
  selector: 'mifos-p-edit-tax-group',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './edit-tax-group.html',
})
export class EditTaxGroupComponent implements OnInit {
  readonly taxGroupId = input<string | null>(null);
  private readonly api = inject(TaxApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
  attempted: Record<string, boolean> = {};
  data: TaxGroup | null = null;
  taxComponents: TaxComponentRow[] = [];
  formData: TaxGroupForm = {};

  ngOnInit(): void {
    this.api.group(this.taxGroupId(), 'true').subscribe((data) => {
      this.data = data;
      for (const mapping of data.taxAssociations ?? []) {
        this.taxComponents.push({
          id: mapping.id,
          name: mapping.taxComponent.name,
          taxComponentId: mapping.taxComponent.id,
          date: new Date(mapping.startDate as unknown as string),
          endDate: mapping.endDate ? new Date(mapping.endDate as unknown as string) : undefined,
          canModify: !mapping.endDate,
          new: false,
        });
      }
      this.formData = { name: data.name };
    });
  }

  addTaxComponent(): void {
    this.taxComponents.push({ date: new Date(), new: true });
  }

  deleteTaxComponent(index: number): void {
    this.taxComponents.splice(index, 1);
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.taxComponents = this.taxComponents.map((row) => {
      const body: TaxGroupComponentBody = { id: row.id, taxComponentId: row.taxComponentId };
      if (row.new) {
        body.startDate = this.fmt.date(row.date);
      } else {
        body.endDate = this.fmt.date(row.endDate);
      }
      return body;
    });
    this.formData.dateFormat = this.fmt.dateFormat;
    this.api.updateGroup(this.taxGroupId(), this.formData).subscribe((data) => this.nav.go('/viewtaxgroup/' + data.resourceId));
  }
}
