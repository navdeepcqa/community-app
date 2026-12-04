import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, TemplateRef, ViewChild, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { SavingsApi } from '../savings.api';
import { SavingsDialogs, run } from '../savings-shared';
import { SavingsCharge } from '../savings.models';
import { NavigationService } from '../../../core/navigation.service';

/**
 * `#/savings/:savingId/viewcharge/:id` (S7-R014). Port of `views/savings/viewsavingscharge.html` + ViewSavingChargeController:
 * the charge, its edit/delete (submitted account) or pay/waive/inactivate (active account) buttons, and the delete dialog.
 */
@Component({
  selector: 'mifos-v-savings-viewsavingscharge',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './viewsavingscharge.html',
})
export class ViewsavingschargeComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  @ViewChild('deleteChargeDialog') private deleteChargeDialog?: TemplateRef<unknown>;

  private readonly api = inject(SavingsApi);
  private readonly nav = inject(NavigationService);
  private readonly dialogs = inject(SavingsDialogs);

  savingId = '';
  chargeId = '';
  charge?: SavingsCharge;
  showEditButtons = false;
  showWaiveButton = false;
  isRecurringCharge = false;

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    this.savingId = p['savingId'];
    this.chargeId = p['id'];
    run(this.api.get<SavingsCharge>({ resourceType: 'charges', accountId: this.savingId, chargeId: this.chargeId }), (data) => {
      this.charge = data;
      // `status` is not a route parameter of this route; kept from the legacy controller (always undefined).
      if (p['status'] == 'Submitted and pending approval') {
        this.showEditButtons = true;
      }
      if (p['status'] == 'Active') {
        this.showWaiveButton = data.amountOutstanding != 0;
      }
      if (this.showWaiveButton) {
        const v = data.chargeTimeType?.value;
        this.isRecurringCharge = v == 'Monthly Fee' || v == 'Annual Fee' || v == 'Weekly Fee';
      }
    });
  }

  deleteCharge(): void {
    this.dialogs.open(this.deleteChargeDialog, (dialog) => ({
      delete: () =>
        run(this.api.delete({ resourceType: 'charges', accountId: this.savingId, chargeId: this.chargeId }), () => {
          dialog.close('delete');
          this.nav.go('/viewsavingaccount/' + this.savingId);
        }),
      cancel: () => dialog.dismiss('cancel'),
    }));
  }
}
