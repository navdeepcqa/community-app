import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { LoanRate, LoanTransactionDetails, TransactionDetailRow } from '../loans.models';
import { LoanContext } from '../common/loan-context';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogRef, TemplateDialogService } from '../../../shared/template-dialog.service';

/** Route `#/viewloantrxn/:accountId/trxnId/:id` (S6-R024). Port of view_loan_transaction.html + ViewLoanTransactionController.js. */
@Component({
  selector: 'mifos-loan-transaction-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './transaction-view.component.html',
})
export class LoanTransactionViewComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() accountId?: string;
  @Input() id?: string;
  private readonly modal = inject(TemplateDialogService);
  private readonly context = inject(LoanContext);
  private readonly undoTpl = viewChild.required<TemplateRef<{ $implicit: { undoTransaction: () => void; cancel: () => void } }>>('tpl_undotransaction');
  details: DynamicJson[] = [];
  rates: LoanRate[] | undefined;
  totalRatePercentage = 0;
  tax = 0;
  ratesEnabled: unknown;
  transaction: DynamicJson;
  availableCharges: Record<string, number> = {};

  ngOnInit(): void {
    this.rates = this.context.rates;
    if (this.rates) {
      this.rates.forEach((rate) => (this.totalRatePercentage += rate.percentage / 100));
    }
    this.api.configurations<{ globalConfiguration: { name: string; value: number }[] }>().subscribe((data) => {
      for (const i in data.globalConfiguration) {
        if ('vat-tax' === data.globalConfiguration[i].name) {
          this.tax = data.globalConfiguration[i].value / 100;
          break;
        }
      }
      for (const i in data.globalConfiguration) {
        if ('sub-rates' === data.globalConfiguration[i].name) {
          this.ratesEnabled = data.globalConfiguration[i].value;
          break;
        }
      }
    });
    this.api.transaction({ loanId: this.accountId, transactionId: this.id }).subscribe((data) => {
      this.transaction = data as LoanTransactionDetails;
      this.transaction.accountId = this.accountId;
      this.generateDetailTable();
    });
  }

  undo(accountId: number | string, transactionId: number | string): void {
    const ref: TemplateDialogRef = this.modal.open(this.undoTpl(), {
      $implicit: {
        undoTransaction: () => {
          const params = { loanId: accountId, transactionId, command: 'undo' };
          const formData: { dateFormat: string; locale: string; transactionAmount: number; transactionDate?: string } = {
            dateFormat: this.fmt.dateFormat,
            locale: this.fmt.localeCode,
            transactionAmount: 0,
          };
          formData.transactionDate = this.fmt.dateOrValue(new Date(), this.fmt.dateFormat) as string;
          this.api.transactionSave(params, formData).subscribe((data) => {
            ref.close('delete');
            this.nav.navigate('/viewloanaccount/' + data.loanId);
          });
        },
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  generateDetailTable(): void {
    const t = this.transaction!;
    this.details.push({ description: 'label.view.principalpaymentdetail', containsAmount: true, boldTitle: true, align: 'left', amount: t.principalPortion.toFixed(3) });
    this.details.push({
      description: 'label.view.interestspayment',
      containsAmount: this.rates ? false : true,
      boldTitle: true,
      amount: this.rates ? undefined : t.interestPortion.toFixed(3),
    });
    if (this.ratesEnabled && this.rates) {
      this.rates.forEach((rate) => {
        const rateDetail = {
          description: rate.name as string,
          containsAmount: true,
          boldTitle: false,
          amount: ((t.interestPortion * (rate.percentage / 100)) / this.totalRatePercentage / (1 + (this.tax ? this.tax : 0))).toFixed(3),
        };
        this.details.push(rateDetail);
        if (this.tax) {
          this.details.push({ description: 'IVA', containsAmount: true, boldTitle: false, amount: (Number(rateDetail.amount) * this.tax).toFixed(3) });
        }
      });
      this.details.push({ description: 'label.view.interestspaymentTotal', containsAmount: true, boldTitle: true, isTotal: true, align: 'right', amount: t.interestPortion.toFixed(3) });
    }
    this.availableCharges = {};
    if (t.loanChargePaidByList) {
      t.loanChargePaidByList.forEach((data: { name: string; amount: number }) => {
        const type = data['name'];
        if (Object.prototype.hasOwnProperty.call(this.availableCharges, type)) {
          this.availableCharges[type] = this.availableCharges[type] + data['amount'];
        } else {
          this.availableCharges[type] = data['amount'];
        }
      });
    }
    if (Object.keys(this.availableCharges).length >= 1) {
      this.details.push({ description: 'label.input.charges', containsAmount: false, boldTitle: true });
    }
    for (const key in this.availableCharges) {
      // same operator precedence as the legacy code: (1 + tax) ? tax : 0
      // eslint-disable-next-line no-constant-condition
      const divisor = (1 + this.tax) ? this.tax : 0;
      const chargeDetail = { description: key, containsAmount: true, boldTitle: false, amount: (Number(this.availableCharges[key].toFixed(3)) / divisor).toFixed(3) };
      this.details.push(chargeDetail);
      if (this.tax) {
        this.details.push({ description: 'IVA', containsAmount: true, boldTitle: false, amount: (Number(chargeDetail.amount) * this.tax).toFixed(3) });
      }
    }
    if (Object.keys(this.availableCharges).length >= 1) {
      this.details.push({ description: 'Total', containsAmount: true, boldTitle: true, align: 'right', amount: t.penaltyChargesPortion.toFixed(3) });
    }
  }
}
