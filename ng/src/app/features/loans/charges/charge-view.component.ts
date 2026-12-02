import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../../admin-system/legacy-modal';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loan/:loanId/viewcharge/:id` (S6-R020). Port of viewloancharge.html + ViewLoanChargeController.js. */
@Component({
  selector: 'mifos-loan-charge-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './charge-view.component.html',
})
export class LoanChargeViewComponent extends LegacyScreen implements OnInit {
  @Input() loanId?: string;
  @Input() id?: string;
  /** `?loanstatus=` query parameter. */
  @Input() loanstatus?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_deletecharge');
  charge: Any;
  showEditButtons: Any;
  showWaiveButton: Any;

  get chargeId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    if (this.loanstatus == 'Submitted and pending approval') {
      this.showEditButtons = true;
    }
    if (this.loanstatus == 'Active') {
      this.showWaiveButton = true;
    }
    this.resourceFactory.loanResource.get({ resourceType: 'charges', loanId: this.loanId, resourceId: this.id }).subscribe((data: Any) => (this.charge = data));
  }

  deleteCharge(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.resourceFactory.loanResource.delete({ resourceType: 'charges', loanId: this.loanId, resourceId: this.id }, {}).subscribe(() => {
            ref.close('delete');
            this.location.path('/viewloanaccount/' + this.loanId);
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  waiveCharge(): void {
    this.resourceFactory.loanResource.save({ resourceType: 'charges', loanId: this.loanId, resourceId: this.id }, {}).subscribe(() => {
      this.location.path('/viewloanaccount/' + this.loanId);
    });
  }
}
