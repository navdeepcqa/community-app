import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { RescheduleRequest, RescheduleRequestView } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/loans/:loanId/viewreschedulerequest/:requestId` (S6-R029). Port of viewreschedulerequest.html + ViewRescheduleRequestController.js. */
@Component({
  selector: 'mifos-reschedule-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './reschedule-view.component.html',
})
export class RescheduleViewComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() loanId?: string;
  @Input() requestId?: string;
  loanRescheduleDetails: DynamicJson;
  loanTermVariationsData: RescheduleRequest['loanTermVariationsData'];
  rescheduleFromDate: string | undefined;
  submittedOnDate: string | undefined;
  changeRepaymentDate: boolean | undefined;
  introduceGracePeriods: boolean | undefined;
  extendRepaymentPeriod: boolean | undefined;
  adjustinterestrates: boolean | undefined;
  changeFixedPrincipalPercentagePerInstallment: boolean | undefined;
  changeEMI: boolean | undefined;

  ngOnInit(): void {
    this.api.reschedule<RescheduleRequestView>({ scheduleId: this.requestId }).subscribe((data) => {
      this.loanRescheduleDetails = data;
      this.loanTermVariationsData = data.loanTermVariationsData;
      this.rescheduleFromDate = <string>this.fmt.dateOrValue(new Date(data.rescheduleFromDate as number[] & string), 'dd MMMM yyyy');
      this.submittedOnDate = <string>this.fmt.dateOrValue(new Date(data.timeline!.submittedOnDate as number[] & string), 'dd MMMM yyyy');
      data.emichange = [];
      for (const v of this.loanTermVariationsData ?? []) {
        switch (v.termType.value) {
          case 'dueDate':
            data.adjustedDueDate = this.fmt.dateOrValue(v.dateValue, 'dd MMMM yyyy') as string;
            this.changeRepaymentDate = true;
            break;
          case 'graceOnPrincipal':
            data.graceOnPrincipal = v.decimalValue;
            this.introduceGracePeriods = true;
            break;
          case 'graceOnInterest':
            data.graceOnInterest = v.decimalValue;
            this.introduceGracePeriods = true;
            break;
          case 'extendRepaymentPeriod':
            data.extraTerms = v.decimalValue;
            this.extendRepaymentPeriod = true;
            break;
          case 'interestRateForInstallment':
            data.interestRate = v.decimalValue;
            this.adjustinterestrates = true;
            break;
          case 'principalPercentagePerInstallment':
            data.newFixedPrincipalPercentagePerInstallment = v.decimalValue;
            this.changeFixedPrincipalPercentagePerInstallment = true;
            break;
          case 'emiAmount':
            data.emichange!.push({ emi: v.decimalValue, instDate: this.fmt.dateOrValue(v.dateValue, 'dd MMMM yyyy') as string });
            this.changeEMI = true;
            break;
        }
      }
    });
  }

  reject(): void {
    this.nav.navigate('/loans/' + this.loanId + '/rejectreschedulerequest/' + this.requestId);
  }

  approve(): void {
    this.nav.navigate('/loans/' + this.loanId + '/approvereschedulerequest/' + this.requestId);
  }

  cancel(): void {
    this.nav.navigate('/loans/' + this.loanId + '/reschedule/');
  }

  submit(): void {
    this.nav.navigate('/loans/' + this.loanId + '/previewloanrepaymentschedule/' + this.requestId);
  }
}
