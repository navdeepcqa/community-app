import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, ViewChild, inject, input } from '@angular/core';
import { EnumOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS, ProductDialogs } from '../common/product-ui';
import { Charge, ChargesApi, withoutSecondOption } from './charges.api';
import { NavigationService } from '../../../core/navigation.service';

/** `#/viewcharge/:id` (S4-R008), ViewChargeController.js: details, restart frequency name and the delete dialog. */
@Component({
  selector: 'mifos-p-viewcharge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './viewcharge.html',
})
export class ViewchargeComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(ChargesApi);
  private readonly nav = inject(NavigationService);
  private readonly dialogs = inject(ProductDialogs);

  @ViewChild('deletech') private deleteTemplate?: TemplateRef<unknown>;

  charge: Charge | null = null;
  frequencyType: string | undefined;

  ngOnInit(): void {
    this.api.get(this.id()).subscribe((charge) => {
      this.charge = charge;
      this.api.loanProductTemplate().subscribe((product) => {
        const items: EnumOption[] = withoutSecondOption(product.repaymentFrequencyTypeOptions);
        for (const item of items) {
          // eslint-disable-next-line eqeqeq
          if (item.id == charge.restartFrequencyEnum) {
            this.frequencyType = item.value;
          }
        }
      });
    });
  }

  deleteCharge(): void {
    if (!this.deleteTemplate) {
      return;
    }
    const ref = this.dialogs.open(this.deleteTemplate, {
      delete: () =>
        this.api.delete(this.id()).subscribe(() => {
          ref.close('delete');
          this.nav.go('/charges');
        }),
      cancel: () => ref.dismiss('cancel'),
    });
  }
}
