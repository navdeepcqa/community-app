import { Directive, OnInit, inject } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { optionEq } from '../accounting-imports';
import { AccountingClosure, NamedItem } from '../accounting.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/**
 * AccountingClosureController.js, shared by `#/accounts_closure` and `#/createclosure`.
 *
 * The legacy controller's injection list does not match its parameters (`$anchorScroll` receives `$translate`,
 * `$routeParams` receives `dateFilter`, `dateFilter` receives `$anchorScroll`). Kept on purpose, with the baseline's
 * observable effects: the closure list is never filtered by `?officeId=`, the closing date is sent as nothing (the
 * "date filter" was `$anchorScroll`, which only scrolls the window to the top), and "Top" does not scroll.
 */
@Directive()
export abstract class ClosureScreen implements OnInit {
  protected readonly api = inject(AccountingApi);
  protected readonly nav = inject(NavigationService);
  protected readonly fmt = inject(FormatService);
  readonly cmp = optionEq;
  attempted: Record<string, boolean> = {};

  first: { date?: Date } = { date: new Date() };
  formData: { officeId?: number; comments?: string; locale?: string; dateFormat?: string; closingDate?: string } = {};
  accountClosures: AccountingClosure[] = [];
  restrictDate = new Date();
  offices: NamedItem[] | undefined;
  lastClosed: number[] | undefined;

  ngOnInit(): void {
    this.api.offices().subscribe((data) => (this.offices = data));
    this.api.closures({}).subscribe((data) => (this.accountClosures = data));
  }

  routeTo(id: number | undefined): void {
    this.nav.navigate('/view_close_accounting/' + id);
  }

  /** `location.hash(link); anchorScroll()` with the mismatched injection: no scrolling happens. */
  scrollto(_link: string): void {
    /* as on the baseline */
  }

  submit(): void {
    // `dateFilter(first.date, df)` was `$anchorScroll(first.date, df)`: scrolls to the top and returns nothing
    window.scrollTo(0, 0);
    const reqDate = undefined;
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.closingDate = reqDate;
    this.api.createClosure(this.formData).subscribe((data) => this.nav.navigate('/view_close_accounting/' + data.resourceId));
  }

  updateLastClosed(officeId: number | undefined): void {
    this.api.closures({ officeId }).subscribe((data) => {
      this.accountClosures = data;
      this.lastClosed = undefined;
      if (data.length > 0) {
        this.lastClosed = data[0].closingDate;
      }
    });
  }

  closedAccountingDetails(officeId: number | undefined): void {
    this.api.closures({ officeId }).subscribe((data) => (this.accountClosures = data));
  }
}
