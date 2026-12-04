import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { DialogContext, Guarantor, LoanAccount } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { LOAN_ACTION_ROUTES } from '../view/loan-buttons';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

/** Route `#/listguarantors/:id` (S6-R026). Port of list_guarantor.html + ListGuarantorController.js. */
@Component({
  selector: 'mifos-guarantor-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './guarantor-list.component.html',
})
export class GuarantorListComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly nav = inject(NavigationService);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() id?: string;
  private readonly modal = inject(TemplateDialogService);
  private readonly viewTpl = viewChild.required<TemplateRef<DialogContext>>('tpl_viewguarantor');
  private readonly deleteTpl = viewChild.required<TemplateRef<DialogContext>>('tpl_deleteguarantor');
  modified = 0;
  loandetails: DynamicJson;
  guarantorDetails!: Guarantor[];
  status: string | undefined;
  decimals: number | undefined;
  changedDetail: unknown[] = [];
  /** ng-true-value="true" ng-false-value="": `true` filters active guarantors, `''` shows all. */
  hideDeletedGuarantors: boolean | '' | undefined;
  hideWithDrawnGuarantors: boolean | '' | undefined;
  isHideDeletedGuarantorsCheckboxChecked: boolean | undefined;
  guarantorData: DynamicJson;
  guarantorFundDetail: DynamicJson;
  guarantorId: number | undefined;
  guarantorFundId: number | null | undefined;

  ngOnInit(): void {
    this.api.loanAccount({ loanId: this.id, associations: 'guarantors' }).subscribe((data) => {
      this.loandetails = data;
      this.guarantorDetails = data.guarantors!;
      this.status = data.status!.value;
      this.decimals = data.currency!.decimalPlaces;
      this.changedDetail = [];
      this.hideDeletedGuarantors = true;
      this.hideWithDrawnGuarantors = true;
      this.isHideDeletedGuarantorsCheckboxChecked = true;
    });
  }

  updateCheckBoxStatus(): void {
    this.isHideDeletedGuarantorsCheckboxChecked = !this.isHideDeletedGuarantorsCheckboxChecked;
  }

  /** The original controller never defined `clickEvent`; the "unassign loan officer" icon opens the same action as on the loan view. */
  clickEvent(eventName: string, accountId: number | string): void {
    const route = LOAN_ACTION_ROUTES[eventName];
    if (route) {
      this.nav.navigate(route(accountId));
    }
  }

  showDetails(parentindex: number | null, index: number | null): void {
    this.guarantorData = this.guarantorDetails[parentindex as number];
    this.guarantorFundDetail = index == null ? null : this.guarantorData.guarantorFundingDetails![index];
    const ref = this.modal.open(this.viewTpl(), { $implicit: { cancel: () => ref.dismiss('cancel') } });
  }

  deleteGuarantor(id: number, fundId: number | null): void {
    this.guarantorId = id;
    this.guarantorFundId = fundId;
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.guarantorDelete({ loanId: this.id, templateResource: id, guarantorFundingId: fundId }, {}).subscribe(() => {
            ref.close('delete');
            this.nav.reload();
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
