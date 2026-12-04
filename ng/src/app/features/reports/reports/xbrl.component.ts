import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { LocalStorageService } from '../../../core/local-storage.service';
import { REPORT_IMPORTS } from '../reports-ui';
import { LegacyDates, ReportsNavigation, quiet } from '../reports-common';
import { MixTaxonomy, ReportsApi, XbrlReportState } from './reports.api';

export interface GlOption {
  label: string;
  value: string;
}

/** Taxonomy types per tab. */
export const TAXONOMY_TYPE = { portfolio: 0, balanceSheet: 1, income: 2, expense: 3 } as const;

/**
 * `#/xbrl` (S9-R010). Port of `views/reports/xbrl.html` + XBRLController: the MIX taxonomy in four tabs, each item
 * mapped to GL codes with a typeahead (saved with PUT /mixmapping, then the "saved" message for 3 s), and the XBRL
 * report for a date range (GET /mixreport → `#/xbrlreport`).
 */
@Component({
  selector: 'mifos-r-xbrl',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './xbrl.html',
})
export class XbrlComponent implements OnInit {
  private readonly api = inject(ReportsApi);
  private readonly nav = inject(ReportsNavigation);
  private readonly dates = inject(LegacyDates);
  private readonly storage = inject(LocalStorageService);
  private readonly report = inject(XbrlReportState);

  mixtaxonomyArray: MixTaxonomy[] = [];
  glaccounts: GlOption[] = [];
  date: { startDate?: Date | string; endDate?: Date | string } = {};
  readonly restrictDate = new Date();
  savesuccess = false;
  XbrlSuccess = false;

  /** `glaccount.label` (the typeahead suggestion text). */
  readonly glLabel = (g: GlOption | null) => g?.label ?? '';
  readonly isPortfolio = (m: MixTaxonomy) => m.type === TAXONOMY_TYPE.portfolio;
  readonly isBalanceSheet = (m: MixTaxonomy) => m.type === TAXONOMY_TYPE.balanceSheet;
  readonly isIncome = (m: MixTaxonomy) => m.type === TAXONOMY_TYPE.income;
  readonly isExpense = (m: MixTaxonomy) => m.type === TAXONOMY_TYPE.expense;

  ngOnInit(): void {
    quiet(this.api.mixTaxonomy(), (data) => {
      this.mixtaxonomyArray = data;
      this.api.mixMapping().subscribe({
        next: (mapping) => {
          const json = mapping.config;
          if (json != undefined && json.length > 0) {
            const config = JSON.parse(json) as Record<string, string | undefined>;
            for (let i = this.mixtaxonomyArray.length - 1; i >= 0; i--) {
              const m = config['' + this.mixtaxonomyArray[i].id];
              if (m != undefined) {
                this.mixtaxonomyArray[i].mapping = m;
              }
            }
          }
        },
        error: (e) => console.log('Error Detected: ', e?.error),
      });
    });
    quiet(this.api.glAccounts(), (data) => {
      this.glaccounts = data.map((a) => ({ label: '{' + a.glCode + '}' + ' - ' + a.name, value: '{' + a.glCode + '}' }));
    });
    if (this.storage.get('XbrlReportSaveSuccess') == 'true') {
      this.savesuccess = true;
      this.storage.remove('XbrlReportSaveSuccess');
      this.XbrlSuccess = true;
      setTimeout(() => (this.XbrlSuccess = false), 3000);
    }
  }

  run(): void {
    const start = this.date.startDate === undefined ? '' : this.dates.format(this.date.startDate, 'yyyy-MM-dd');
    const end = this.date.endDate === undefined ? '' : this.dates.format(this.date.endDate, 'yyyy-MM-dd');
    this.api.mixReport(start, end).subscribe({
      next: (xml) => {
        this.report.xmlData = new DOMParser().parseFromString(xml, 'text/xml');
        this.nav.go('/xbrlreport');
      },
      error: (e) => console.log('Error Detected: ', e?.error),
    });
  }

  submit(): void {
    const config: Record<string, string | undefined> = {};
    for (let i = this.mixtaxonomyArray.length - 1; i >= 0; i--) {
      config['' + this.mixtaxonomyArray[i].id] = this.mixtaxonomyArray[i].mapping;
    }
    const body = JSON.stringify({ config: JSON.stringify(config), identifier: 'default' });
    quiet(this.api.saveMixMapping(body), () => {
      this.storage.set('XbrlReportSaveSuccess', true);
      this.nav.reload();
    });
  }
}
