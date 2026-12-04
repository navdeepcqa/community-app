import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { TransfersApi } from '../savings.api';
import { SearchCriteriaService } from '../../../core/search-criteria.service';
import { Page, Paginator, Params, SavingsDialogs, run } from '../savings-shared';
import { StandingInstruction, StandingInstructionRun } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { sameValue } from '../../../shared/forms';

interface HistoryForm {
  clientName?: string | null;
  clientId?: string | number | null;
  transferType?: number | null;
  fromAccountType?: number | null;
  fromAccountId?: string | number | null;
}

/** The saved search (`searchCriteria.sih`): client name, client id, type, account type, account id, from, to. */
type SavedSearch = (string | number | null)[];

/**
 * `#/standinginstructions/history` (S7-R006). Port of `views/accounttransfers/standinginstructions_history.html` +
 * StandingInstructionsHistoryController: run history search (kept in `searchCriteria.sih`), 14 per page, error log dialog.
 */
@Component({
  selector: 'mifos-v-accounttransfers-standinginstructions-history',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './standinginstructions-history.html',
})
export class StandinginstructionsHistoryComponent implements OnInit {
  @ViewChild('errorLogDialog') private errorLogDialog?: TemplateRef<unknown>;
  private readonly api = inject(TransfersApi);
  private readonly fmt = inject(FormatService);
  private readonly dialogs = inject(SavingsDialogs);
  private readonly criteria = inject(SearchCriteriaService);
  readonly cmp = sameValue;

  date: { first?: Date | string | null; second?: Date | string | null } = {};
  formData: HistoryForm = {};
  template?: StandingInstruction;
  isCollapsed = true;
  displayResults = false;
  transactions?: Paginator<StandingInstructionRun>;
  private sih: SavedSearch = [];

  ngOnInit(): void {
    run(this.api.standingInstructionTemplate<StandingInstruction>({}), (data) => (this.template = data));
    const saved = this.criteria.get<SavedSearch>('sih');
    if (!saved) {
      this.sih = [null, null, null, null, null, null, null];
      this.criteria.write('sih', this.sih);
    } else {
      this.sih = saved;
    }
    this.formData.clientName = this.sih[0] as string | null;
    this.formData.clientId = this.sih[1];
    this.formData.transferType = this.sih[2] as number | null;
    this.formData.fromAccountType = this.sih[3] as number | null;
    this.formData.fromAccountId = this.sih[4];
    this.date.first = this.sih[5] as string | null;
    this.date.second = this.sih[6] as string | null;
  }

  getTransactions(): void {
    this.transactions = new Paginator<StandingInstructionRun>((offset, limit, done) => {
      const reqFirstDate = this.fmt.date(this.date.first);
      const reqSecondDate = this.fmt.date(this.date.second);
      const params: Params = { offset, limit, locale: this.fmt.localeCode, dateFormat: this.fmt.dateFormat };
      const f = this.formData;
      const keep = (index: number, key: string, value: unknown) => {
        if (value) {
          params[key] = value;
          this.sih[index] = value as string | number;
        } else {
          this.sih[index] = null;
        }
      };
      keep(0, 'clientName', f.clientName);
      keep(1, 'clientId', f.clientId);
      keep(2, 'transferType', f.transferType);
      keep(3, 'fromAccountType', f.fromAccountType);
      keep(4, 'fromAccountId', f.fromAccountId);
      keep(5, 'fromDate', this.date.first ? reqFirstDate : null);
      keep(6, 'toDate', this.date.second ? reqSecondDate : null);
      this.criteria.write('sih', this.sih);
      this.api.history<Page<StandingInstructionRun>>(params).subscribe({ next: done, error: () => undefined });
    }, 14);
    this.displayResults = true;
    this.isCollapsed = false;
  }

  isFailed(transaction: StandingInstructionRun): boolean {
    return transaction.status == 'failed' && (transaction.errorLog?.length ?? 0) > 0;
  }

  errorLog(transaction: StandingInstructionRun): void {
    this.dialogs.open(this.errorLogDialog, (dialog) => ({ error: transaction.errorLog, cancel: () => dialog.dismiss('close') }));
  }
}
