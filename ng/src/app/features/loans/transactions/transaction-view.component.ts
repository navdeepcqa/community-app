import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../../admin-system/legacy-modal';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/viewloantrxn/:accountId/trxnId/:id` (S6-R024). Port of view_loan_transaction.html + ViewLoanTransactionController.js. */
@Component({
  selector: 'mifos-loan-transaction-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './transaction-view.component.html',
})
export class LoanTransactionViewComponent extends LegacyScreen implements OnInit {
  @Input() accountId?: string;
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly undoTpl = viewChild.required<TemplateRef<Any>>('tpl_undotransaction');
  details: Any[] = [];
  rates: Any;
  totalRatePercentage = 0;
  tax: Any = 0;
  ratesEnabled: Any;
  transaction: Any;
  availableCharges: Any = {};

  ngOnInit(): void {
    this.rates = this.rootScope('rates');
    if (this.rates) {
      this.rates.forEach((rate: Any) => (this.totalRatePercentage += rate.percentage / 100));
    }
    this.resourceFactory.configurationResource.get().subscribe((data: Any) => {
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
    this.resourceFactory.loanTrxnsResource.get({ loanId: this.accountId, transactionId: this.id }).subscribe((data: Any) => {
      this.transaction = data;
      this.transaction.accountId = this.accountId;
      this.generateDetailTable();
    });
  }

  undo(accountId: Any, transactionId: Any): void {
    const ref = this.modal.open(this.undoTpl(), {
      $implicit: {
        undoTransaction: () => {
          const params = { loanId: accountId, transactionId, command: 'undo' };
          const formData: Any = { dateFormat: this.df, locale: this.localeCode, transactionAmount: 0 };
          formData.transactionDate = this.dateFilter(new Date(), this.df);
          this.resourceFactory.loanTrxnsResource.save(params, formData).subscribe((data: Any) => {
            ref.close('delete');
            this.location.path('/viewloanaccount/' + data.loanId);
          });
        },
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  generateDetailTable(): void {
    const t = this.transaction;
    this.details.push({ description: 'label.view.principalpaymentdetail', containsAmount: true, boldTitle: true, align: 'left', amount: t.principalPortion.toFixed(3) });
    this.details.push({
      description: 'label.view.interestspayment',
      containsAmount: this.rates ? false : true,
      boldTitle: true,
      amount: this.rates ? undefined : t.interestPortion.toFixed(3),
    });
    if (this.ratesEnabled && this.rates) {
      this.rates.forEach((rate: Any) => {
        const rateDetail = {
          description: rate.name,
          containsAmount: true,
          boldTitle: false,
          amount: ((t.interestPortion * (rate.percentage / 100)) / this.totalRatePercentage / (1 + (this.tax ? this.tax : 0))).toFixed(3),
        };
        this.details.push(rateDetail);
        if (this.tax) {
          this.details.push({ description: 'IVA', containsAmount: true, boldTitle: false, amount: ((rateDetail.amount as Any) * this.tax).toFixed(3) });
        }
      });
      this.details.push({ description: 'label.view.interestspaymentTotal', containsAmount: true, boldTitle: true, isTotal: true, align: 'right', amount: t.interestPortion.toFixed(3) });
    }
    this.availableCharges = {};
    if (t.loanChargePaidByList) {
      t.loanChargePaidByList.forEach((data: Any) => {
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
      const divisor = 1 + this.tax ? this.tax : 0;
      const chargeDetail = { description: key, containsAmount: true, boldTitle: false, amount: ((this.availableCharges[key].toFixed(3) as Any) / divisor).toFixed(3) };
      this.details.push(chargeDetail);
      if (this.tax) {
        this.details.push({ description: 'IVA', containsAmount: true, boldTitle: false, amount: ((chargeDetail.amount as Any) * this.tax).toFixed(3) });
      }
    }
    if (Object.keys(this.availableCharges).length >= 1) {
      this.details.push({ description: 'Total', containsAmount: true, boldTitle: true, align: 'right', amount: t.penaltyChargesPortion.toFixed(3) });
    }
  }
}
