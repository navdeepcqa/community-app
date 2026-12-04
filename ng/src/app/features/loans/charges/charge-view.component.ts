import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { DialogContext, LoanCharge } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

/** Route `#/loan/:loanId/viewcharge/:id` (S6-R020). Port of viewloancharge.html + ViewLoanChargeController.js. */
@Component({
  selector: 'mifos-loan-charge-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './charge-view.component.html',
})
export class LoanChargeViewComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly nav = inject(NavigationService);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() loanId?: string;
  @Input() id?: string;
  /** `?loanstatus=` query parameter. */
  @Input() loanstatus?: string;
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteTpl = viewChild.required<TemplateRef<DialogContext>>('tpl_deletecharge');
  charge: DynamicJson;
  showEditButtons: boolean | undefined;
  showWaiveButton: boolean | undefined;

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
    this.api.loanGet<LoanCharge>({ resourceType: 'charges', loanId: this.loanId, resourceId: this.id }).subscribe((data) => (this.charge = data));
  }

  deleteCharge(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.loanDelete({ resourceType: 'charges', loanId: this.loanId, resourceId: this.id }, {}).subscribe(() => {
            ref.close('delete');
            this.nav.navigate('/viewloanaccount/' + this.loanId);
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  waiveCharge(): void {
    this.api.loanSave({ resourceType: 'charges', loanId: this.loanId, resourceId: this.id }, {}).subscribe(() => {
      this.nav.navigate('/viewloanaccount/' + this.loanId);
    });
  }
}
