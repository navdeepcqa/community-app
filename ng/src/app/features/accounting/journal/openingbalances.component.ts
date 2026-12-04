import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS, optionEq } from '../accounting-imports';
import { AccountingClosure, CurrencyOption, NamedItem, OpeningBalanceGl, OpeningBalances } from '../accounting.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

type Entry = { glAccountId?: number; amount?: number | string };

/** `#/openingbalances` (S8-R017). Port of `openingbalances.html` + DefineOpeningBalancesController. */
@Component({
  selector: 'mifos-a-openingbalances',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './openingbalances.html',
})
export class OpeningbalancesComponent implements OnInit {
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = optionEq;
  attempted: Record<string, boolean> = {};

  first: { date?: Date } = { date: new Date() };
  formData: {
    officeId?: number;
    currencyCode?: string;
    locale?: string;
    dateFormat?: string;
    transactionDate?: string | Date;
    credits?: Entry[];
    debits?: Entry[];
  } = {};
  accountClosures: AccountingClosure[] = [];
  restrictDate = new Date();
  totalDebitAmount = 0;
  totalCreditAmount = 0;
  debitTotal = 0;
  offices: NamedItem[] | undefined;
  currencyOptions: CurrencyOption[] | undefined;
  data: OpeningBalances | undefined;
  allGls: OpeningBalanceGl[] | undefined;
  /** Client-side messages for `<mifos-api-validate>` (undefined = show the API errors). */
  errorDetails: { code: string }[][] | undefined;

  ngOnInit(): void {
    this.api.offices().subscribe((data) => (this.offices = data));
    this.api.currencies({ fields: 'selectedCurrencyOptions' }).subscribe((data) => {
      this.currencyOptions = data.selectedCurrencyOptions;
      this.formData.currencyCode = this.currencyOptions[0].code;
    });
  }

  submit(): void {
    const f = this.formData;
    f.locale = this.fmt.localeCode;
    f.dateFormat = this.fmt.dateFormat;
    f.transactionDate = this.fmt.dateOrValue(this.first.date, this.fmt.dateFormat);
    f.currencyCode = this.formData.currencyCode;
    f.credits = [];
    f.debits = [];
    this.errorDetails = [];
    let noErrors = true;
    for (const gl of this.allGls ?? []) {
      if (gl.credit && gl.credit != '' && gl.debit && gl.debit != '') {
        if (noErrors) {
          noErrors = false;
          this.errorDetails.push([{ code: 'error.msg.accounting.defining.openingbalance.both.credit.debits.are.passed' }]);
        }
      } else if (gl.debit && gl.debit != '') {
        f.debits.push({ glAccountId: gl.glAccountId, amount: gl.debit });
      } else if (gl.credit && gl.credit) {
        f.credits.push({ glAccountId: gl.glAccountId, amount: gl.credit });
      }
    }
    if (noErrors) {
      this.errorDetails = undefined;
      this.api.createJournalEntry({ command: 'defineOpeningBalance' }, f).subscribe((data) => this.nav.navigate('/viewtransactions/' + data.transactionId));
    }
  }

  keyPress(): void {
    this.formData.credits = [];
    this.formData.debits = [];
    this.totalDebitAmount = 0;
    this.totalCreditAmount = 0;
    for (const gl of this.allGls ?? []) {
      if (gl.debit != null && gl.debit != '') {
        this.totalDebitAmount += parseFloat(String(gl.debit));
      }
      if (gl.credit != null && gl.credit != '') {
        this.totalCreditAmount += parseFloat(String(gl.credit));
      }
    }
  }

  updateDebitCreditAmounts(gl: OpeningBalanceGl): void {
    if (gl.amount && gl.entryType) {
      if (gl.entryType.value == 'DEBIT') {
        gl.debit = gl.amount;
      } else if (gl.entryType.value == 'CREDIT') {
        gl.credit = gl.amount;
      }
    }
  }

  mergeAllGLs(): void {
    this.allGls = [];
    this.debitTotal = 0;
    const d = this.data!;
    for (const group of [
      d.assetAccountOpeningBalances,
      d.liabityAccountOpeningBalances,
      d.equityAccountOpeningBalances,
      d.incomeAccountOpeningBalances,
      d.expenseAccountOpeningBalances,
    ]) {
      for (const gl of group ?? []) {
        this.updateDebitCreditAmounts(gl);
        this.allGls.push(gl);
      }
    }
  }

  retrieveOpeningBalances(officeId: number | undefined, currencyCode: string | undefined): void {
    this.api.openingBalances({ officeId, currencyCode }).subscribe((data) => {
      this.data = data;
      this.mergeAllGLs();
    });
  }
}
