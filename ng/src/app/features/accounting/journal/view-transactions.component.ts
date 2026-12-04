import { ChangeDetectionStrategy, Component, Injectable, OnInit, TemplateRef, inject, input, viewChild } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { JournalEntry } from '../accounting.models';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogRef, TemplateDialogService } from '../../../shared/template-dialog.service';

/** Route and query parameters of `#/viewtransactions/:transactionId?productName=…&loanId=…`. */
export type ViewTransactionParams = Partial<
  Record<'transactionId' | 'productName' | 'clientName' | 'accountNo' | 'clientId' | 'loanId' | 'groupId' | 'groupName', string | null>
>;

/** The reversal result to confirm once the page has reloaded (`scope.confirmation()` before `route.reload()`). */
@Injectable({ providedIn: 'root' })
export class PendingReversal {
  result: { transactionId?: string } | null = null;
}

interface ConfirmationScope {
  transactionnumber?: string;
  redirect: () => void;
  cancel: () => void;
}
interface EntryScope {
  transaction: JournalEntry;
  cancel: () => void;
}
interface ReverseScope {
  data: { reverseComments: string };
  reverse: () => void;
  cancel: () => void;
}

/** `#/viewtransactions/:transactionId` (S8-R007). Port of `view_transactions.html` + ViewTransactionController. */
@Component({
  selector: 'mifos-a-view-transactions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-transactions.html',
})
export class ViewTransactionsComponent implements OnInit {
  readonly routeParams = input<ViewTransactionParams | null>(null);
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly pending = inject(PendingReversal);
  private readonly confirmationTpl = viewChild.required<TemplateRef<{ $implicit: ConfirmationScope }>>('tpl_confirmation');
  private readonly entryTpl = viewChild.required<TemplateRef<{ $implicit: EntryScope }>>('tpl_viewjournalentry');
  private readonly reverseTpl = viewChild.required<TemplateRef<{ $implicit: ReverseScope }>>('tpl_reverseTransaction');

  flag = false;
  manualEntry: boolean | undefined = false;
  productName: string | null | undefined;
  clientName: string | null | undefined;
  accountNo: string | null | undefined;
  clientId: string | null | undefined;
  loanId: string | null | undefined;
  groupId: string | null | undefined;
  groupName: string | null | undefined;
  journalEntryTransactionId: string | null | undefined;
  transactionNumber: string | null | undefined;
  transactions: JournalEntry[] | undefined;
  transaction: JournalEntry | undefined;
  trxnid: { transactionId?: string } | undefined;

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    this.productName = p.productName;
    this.clientName = p.clientName;
    this.accountNo = p.accountNo;
    this.clientId = p.clientId;
    this.loanId = p.loanId;
    this.groupId = p.groupId;
    this.groupName = p.groupName;
    this.journalEntryTransactionId = p.transactionId;
    if (this.journalEntryTransactionId != null && this.journalEntryTransactionId != '') {
      this.journalEntryTransactionId = this.journalEntryTransactionId.substring(1, this.journalEntryTransactionId.length);
    }
    this.api.journalEntry({ transactionId: p.transactionId, transactionDetails: true }).subscribe((data) => {
      this.transactionNumber = p.transactionId;
      this.transactions = data.pageItems;
      for (const item of data.pageItems) {
        this.manualEntry = item.manualEntry;
        if (item.reversed == false) {
          this.flag = true;
        }
      }
    });
    // a reversal confirmed on the previous instance of this page (before `route.reload()`): the dialog stays open
    const reversal = this.pending.result;
    if (reversal) {
      this.pending.result = null;
      this.trxnid = reversal;
      setTimeout(() => this.confirmation());
    }
  }

  confirmation(): void {
    const id = this.trxnid!;
    const ref = this.modal.open(this.confirmationTpl(), {
      $implicit: {
        transactionnumber: id.transactionId,
        redirect: () => {
          ref.close('delete');
          this.nav.navigate('/viewtransactions/' + id.transactionId);
        },
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  showTransaction(transaction: JournalEntry): void {
    this.transaction = transaction;
    const ref: TemplateDialogRef = this.modal.open(this.entryTpl(), { $implicit: { transaction, cancel: () => ref.dismiss('cancel') } });
  }

  reverseTransaction(transactionId: string | null | undefined): void {
    const dialog: ReverseScope = {
      data: { reverseComments: '' },
      reverse: () => {
        const reverseData = { transactionId: transactionId as string, comments: dialog.data.reverseComments };
        this.api.reverseJournalEntry(reverseData).subscribe((data) => {
          ref.dismiss('cancel');
          // the confirmation opens, then the page reloads with the dialog still showing (see ngOnInit)
          this.pending.result = data;
          this.nav.reload();
        });
      },
      cancel: () => ref.dismiss('cancel'),
    };
    const ref = this.modal.open(this.reverseTpl(), { $implicit: dialog });
  }
}
