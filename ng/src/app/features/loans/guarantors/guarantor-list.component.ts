import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../../admin-system/legacy-modal';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/listguarantors/:id` (S6-R026). Port of list_guarantor.html + ListGuarantorController.js. */
@Component({
  selector: 'mifos-guarantor-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './guarantor-list.component.html',
})
export class GuarantorListComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly viewTpl = viewChild.required<TemplateRef<Any>>('tpl_viewguarantor');
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_deleteguarantor');
  modified = 0;
  loandetails: Any;
  guarantorDetails: Any;
  status: Any;
  decimals: Any;
  changedDetail: Any[] = [];
  /** ng-true-value="true" ng-false-value="": `true` filters active guarantors, `''` shows all. */
  hideDeletedGuarantors: Any;
  hideWithDrawnGuarantors: Any;
  isHideDeletedGuarantorsCheckboxChecked: Any;
  guarantorData: Any;
  guarantorFundDetail: Any;
  guarantorId: Any;
  guarantorFundId: Any;

  ngOnInit(): void {
    this.resourceFactory.LoanAccountResource.getLoanAccountDetails({ loanId: this.id, associations: 'guarantors' }).subscribe((data: Any) => {
      this.loandetails = data;
      this.guarantorDetails = data.guarantors;
      this.status = data.status.value;
      this.decimals = data.currency.decimalPlaces;
      this.changedDetail = [];
      this.hideDeletedGuarantors = true;
      this.hideWithDrawnGuarantors = true;
      this.isHideDeletedGuarantorsCheckboxChecked = true;
    });
  }

  updateCheckBoxStatus(): void {
    this.isHideDeletedGuarantorsCheckboxChecked = !this.isHideDeletedGuarantorsCheckboxChecked;
  }

  /** Not defined by the legacy controller: the "unassign loan officer" icon does nothing here. */
  clickEvent(_e?: Any, _id?: Any): void {
    /* no-op, as on the baseline */
  }

  showDetails(parentindex: number, index: number | null): void {
    this.guarantorData = this.guarantorDetails[parentindex];
    this.guarantorFundDetail = index == null ? null : this.guarantorData.guarantorFundingDetails[index];
    const ref = this.modal.open(this.viewTpl(), { $implicit: { cancel: () => ref.dismiss('cancel') } });
  }

  deleteGuarantor(id: Any, fundId: Any): void {
    this.guarantorId = id;
    this.guarantorFundId = fundId;
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.resourceFactory.guarantorResource.delete({ loanId: this.id, templateResource: id, guarantorFundingId: fundId }, {}).subscribe(() => {
            ref.close('delete');
            this.bridge.reloadRoute();
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
