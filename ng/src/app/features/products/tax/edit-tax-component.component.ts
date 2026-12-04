import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { TaxApi, TaxComponent, TaxComponentForm } from './tax.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/** `#/edittaxcomponent/:taxComponentId` (S4-R046), EditTaxComponentController.js: name, percentage and start date. */
@Component({
  selector: 'mifos-p-edit-tax-component',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './edit-tax-component.html',
})
export class EditTaxComponentComponent implements OnInit {
  readonly taxComponentId = input<string | null>(null);
  private readonly api = inject(TaxApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  attempted: Record<string, boolean> = {};
  taxComponent: TaxComponent | null = null;
  start: { date?: Date | string } = { date: new Date() };
  formData: TaxComponentForm = {};

  ngOnInit(): void {
    this.api.component(this.taxComponentId(), 'true').subscribe((data) => {
      this.taxComponent = data;
      if (data.startDate) {
        this.start.date = new Date(data.startDate as unknown as string);
      }
      this.formData = { name: data.name, percentage: data.percentage };
    });
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    const reqDate = this.fmt.date(this.start.date);
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.startDate = reqDate;
    this.api
      .updateComponent(this.taxComponentId(), this.formData)
      .subscribe((data) => this.nav.go('/viewtaxcomponent/' + data.resourceId));
  }
}
