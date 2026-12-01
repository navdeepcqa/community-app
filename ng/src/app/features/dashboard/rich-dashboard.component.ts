import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { LocalStorageService } from '../../core/local-storage.service';
import { UrlToStringPipe } from '../../shared/pipes';
import { LegacyChartComponent } from './legacy-chart.component';

type Row = Record<string, unknown>;
type BarSeries = { key: string; values: [unknown, unknown][] }[];

/** Recent activities: last visited locations, newest first, unique, without `/`, `/home`, `/richdashboard`, 8 slots. */
export function recentActivities(locations: string[]): (string | undefined)[] {
  const reversed: string[] = [];
  for (let rev = locations.length - 1; rev > 0; rev--) {
    reversed.push(locations[rev]);
  }
  const unique: string[] = [];
  for (const value of reversed) {
    if (unique.indexOf(value) === -1 && value && value != '/' && value != '/home' && value != '/richdashboard') {
      unique.push(value);
    }
  }
  const recents: (string | undefined)[] = [];
  for (let l = 0; l < 8; l++) {
    recents.push(unique[l]);
  }
  return recents;
}

/**
 * What the baseline renders for the recent list: AngularJS `ng-repeat` (no `track by`) refuses lists with duplicate
 * values (`ngRepeat:dupes`) and renders nothing, which happens whenever fewer than 8 recent locations exist.
 */
export function renderableRecents(recents: (string | undefined)[]): string[] {
  const seen = new Set<string | undefined>();
  for (const r of recents) {
    if (seen.has(r)) {
      return [];
    }
    seen.add(r);
  }
  return recents as string[];
}

/** Frequent activities: up to 10 most visited locations (by count, highest first), without `/` and `/home`. */
export function frequentActivities(locations: string[]): string[] {
  const counts: Record<string, number> = {};
  let i = locations.length;
  while (i) {
    const loc = locations[--i];
    counts[loc] = (counts[loc] || 0) + 1;
  }
  const sorted = Object.entries(counts)
    .sort((a, b) => a[1] - b[1])
    .map((e) => e[0]);
  const out: string[] = [];
  for (let f = sorted.length - 1; f > sorted.length - 11; f--) {
    const v = sorted[f];
    if (v && v != '/' && v != '/home') {
      out.push(v);
    }
  }
  return out;
}

/** The last 12 days as `d/M`, starting yesterday (RichDashboard.formatdate). */
export function lastDays(today = new Date()): string[] {
  const d = new Date(today.getTime());
  const out: string[] = [];
  for (let i = 0; i < 12; i++) {
    d.setDate(d.getDate() - 1);
    out.push(d.getDate() + '/' + (d.getMonth() + 1));
  }
  return out;
}

/** The last 12 ISO-ish week numbers (RichDashboard.getWeek, including its week-0 → 52 quirk). */
export function lastWeeks(today = new Date()): number[] {
  const check = new Date(today.getTime());
  check.setDate(check.getDate() + 4 - (check.getDay() || 7));
  const time = check.getTime();
  check.setMonth(0);
  check.setDate(1);
  let week = Math.floor(Math.round((time - check.getTime()) / 86400000) / 7);
  const out: number[] = [];
  for (let i = 0; i < 12; i++) {
    if (week == 0) {
      week = 52;
    }
    out.push(week - i);
  }
  return out;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function lastMonths(names: string[], today = new Date()): string[] {
  let m = today.getMonth();
  const out: string[] = [];
  for (let i = 0; i < 12; i++) {
    out.push(names[m]);
    m--;
    if (m < 0) {
      m = 11;
    }
  }
  return out;
}

/** getFcount/getLcount: the count for each period label (0 when absent). */
export function countsFor(labels: unknown[], retrieved: unknown[], rows: Row[], field: string): unknown[] {
  return labels.map((label) => {
    let value: unknown = 0;
    retrieved.forEach((r, j) => {
      if (label == r) {
        value = rows[j][field];
      }
    });
    return value;
  });
}

/** getBarData: two series, oldest period first. */
export function barData(labels: unknown[], clients: unknown[], loans: unknown[]): BarSeries {
  const idx = Array.from({ length: 12 }, (_, i) => 11 - i);
  return [
    { key: 'New Client Joining', values: idx.map((i) => [labels[i], clients[i]] as [unknown, unknown]) },
    { key: 'Loans Disbursed', values: idx.map((i) => [labels[i], loans[i]] as [unknown, unknown]) },
  ];
}

/** `days` arrays `[y, m, d]` → `d/m`. */
function dayLabels(rows: Row[]): (string | undefined)[] {
  return rows.map((r) => {
    const days = r['days'] as number[] | undefined;
    return days && days.length > 2 ? days[2] + '/' + days[1] : undefined;
  });
}

const COLORS = ['#0f82f5', '#008000', '#808080', '#000000', '#FFE6E6'];
const PIE_COLORS = ['#008000', '#ff4500'];

export const PIE_MARKUP = (id: string, width: number, height: number) =>
  `<nvd3-pie-chart data="data" id="${id}" width="${width}" height="${height}" x="xFunction()" y="yFunction()" showLabels="true" tooltips="true" donut="true" donutRatio=".015" color="colorFunctionPie()"><svg height="300"></svg></nvd3-pie-chart>`;
export const BAR_MARKUP =
  '<nvd3-multi-bar-chart data="data" id="barchart" width="800" height="380" showXAxis="true" showYAxis="true" interactive="true" tooltips="true" color="colorFunction()" showLegend="true"><svg></svg></nvd3-multi-bar-chart>';

/**
 * Route `#/richdashboard` (S1-R004). Port of views/private/rich_dashboard.html + RichDashboard.js: recent and frequent
 * activities, amount disbursed / collected today (pie charts) and client/loan trends by day, week or month (bar chart),
 * each with an office selector. Charts are rendered by the legacy nvd3 directives (LegacyChartComponent).
 */
@Component({
  selector: 'mifos-rich-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, UrlToStringPipe, LegacyChartComponent],
  template: `
    <div class="content-container">
      <div id="expertsearch" class="card well">
        <h3 class="paddedleft">
          <strong>{{ 'label.heading.dashboard' | translate }}</strong>
          <div class="btn-group pull-right">
            <label class="btn btn-primary" (click)="switchToHome()"><i class="fa fa-home"></i>&nbsp;&nbsp;{{ 'label.heading.home' | translate }}</label>
            <label class="btn btn-primary active"><i class="fa fa-tachometer"></i>&nbsp;&nbsp;{{ 'label.heading.dashboard' | translate }}</label>
          </div>
        </h3>
        <hr />
        <div id="home" class="row">
          <div class="col-md-4">
            <div class="panel panel-default">
              <div class="panel-heading">
                <h3 class="panel-title"><i class="fa fa-bolt"></i>&nbsp;{{ 'label.heading.recentactivities' | translate }}</h3>
              </div>
              <div class="panel-body">
                <div class="list-group">
                  @for (recent of recents; track recent) {
                    <a [attr.href]="'#' + recent" class="list-group-item">{{ recent | urlToString | translate }}</a>
                  }
                </div>
              </div>
            </div>
          </div>
          <div class="col-md-4">
            <div class="panel panel-default">
              <div class="panel-heading">
                <h3 class="panel-title"><i class="fa fa-laptop"></i>&nbsp;{{ 'label.heading.frequentactivities' | translate }}</h3>
              </div>
              <div class="panel-body">
                <div class="list-group">
                  @for (freq of frequent; track $index) {
                    <a [attr.href]="'#' + freq" class="list-group-item">{{ freq | urlToString | translate }}</a>
                  }
                </div>
              </div>
            </div>
          </div>
          <div class="col-sm-4 col-md-4">
            <div class="panel panel-default">
              <div class="panel-heading">
                <div class="row paddedbottom10">
                  <div class="col-sm-12 col-md-12">
                    <h3 class="panel-title">{{ 'label.heading.amountdisbursedfortoday' | translate }}</h3>
                  </div>
                </div>
                <div class="row">
                  <div class="col-sm-12 col-md-12">
                    <select class="form-control input-small-tooltip" name="office2" id="office2" (change)="getDisbursementOffice($any($event.target).value)">
                      <option disabled value="">--{{ 'label.menu.office' | translate }}--</option>
                      @for (office of offices(); track office['id']) {
                        <option [value]="office['id']" [selected]="office['id'] == officeIdDisbursed">{{ office['name'] }}</option>
                      }
                    </select>
                  </div>
                </div>
              </div>
              <div class="panel-body">
                <h3 class="required panel-error" [class.ng-hide]="!showDisbursementError()">{{ 'label.nodata' | translate }}</h3>
                <div [class.ng-hide]="showDisbursementError()" style="margin: -42px 0 0; height: 242px">
                  <mifos-legacy-chart [markup]="pieDisbursedMarkup" [scopeValues]="disbursedScope()" />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="row">
          <div class="col-sm-8 col-md-8">
            <div class="panel panel-default">
              <div class="panel-heading">
                <div class="row paddedbottom10">
                  <div class="col-sm-12 col-md-12">
                    <h3 class="panel-title">{{ 'label.heading.clienttrendsfor' | translate }} {{ bOfficeName() }} ({{ chartType() }})</h3>
                  </div>
                </div>
                <div class="row">
                  <div class="col-sm-12 col-md-12">
                    <select class="form-control input-small-tooltip" name="office1" id="office1" (change)="officeId = +$any($event.target).value; getDailyData()">
                      <option disabled value="">--{{ 'label.menu.office' | translate }}--</option>
                      @for (office of offices(); track office['id']) {
                        <option [value]="office['id']" [selected]="office['id'] == officeId">{{ office['name'] }}</option>
                      }
                    </select>
                  </div>
                </div>
              </div>
              <div class="panel-body">
                <div>
                  <button type="button" class="btn btn-default" (click)="getWeeklyData()"><i class="fa fa-table"></i>&nbsp;{{ 'label.button.week' | translate }}</button>
                  <button type="button" class="btn btn-default" (click)="getMonthlyData()"><i class="fa fa-table"></i>&nbsp;{{ 'label.button.month' | translate }}</button>
                  <button type="button" class="btn btn-default" (click)="getDailyData()"><i class="fa fa-table"></i>&nbsp;{{ 'label.button.day' | translate }}</button>
                </div>
                <div style="height: 300px">
                  <mifos-legacy-chart [markup]="barMarkup" [scopeValues]="barScope()" />
                </div>
              </div>
            </div>
          </div>
          <div class="col-sm-4 col-md-4">
            <div class="panel panel-default">
              <div class="panel-heading">
                <div class="row paddedbottom10">
                  <div class="col-sm-12 col-md-12">
                    <h3 class="panel-title">{{ 'label.heading.amontcollectedfortoday' | translate }}</h3>
                  </div>
                </div>
                <div class="row">
                  <div class="col-sm-12 col-md-12">
                    <select class="form-control input-small-tooltip pull-right" name="office1" id="office1" (change)="getCollectionOffice($any($event.target).value)">
                      <option disabled value="">--{{ 'label.menu.office' | translate }}--</option>
                      @for (office of offices(); track office['id']) {
                        <option [value]="office['id']" [selected]="office['id'] == officeIdCollection">{{ office['name'] }}</option>
                      }
                    </select>
                  </div>
                </div>
              </div>
              <div class="panel-body" style="min-height: 310px">
                <h3 class="required panel-error" [class.ng-hide]="!showCollectionError()">{{ 'label.nodata' | translate }}</h3>
                <div [class.ng-hide]="showCollectionError()" style="margin: -30px 40px 0; height: 310px">
                  <mifos-legacy-chart [markup]="pieCollectedMarkup" [scopeValues]="collectedScope()" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class RichDashboardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly storage = inject(LocalStorageService);

  readonly barMarkup = BAR_MARKUP;
  readonly pieDisbursedMarkup = PIE_MARKUP('piechart2', 425, 375);
  readonly pieCollectedMarkup = PIE_MARKUP('piechart1', 380, 420);
  readonly recents: string[];
  readonly frequent: string[];
  readonly offices = signal<Row[]>([]);
  readonly chartType = signal('Days');
  readonly bOfficeName = signal('Head Office');
  readonly bars = signal<BarSeries | undefined>(undefined);
  readonly disbursedData = signal<Row[] | undefined>(undefined);
  readonly collectedData = signal<Row[] | undefined>(undefined);
  readonly showDisbursementError = signal(false);
  readonly showCollectionError = signal(false);
  officeId = 1;
  readonly officeIdDisbursed = 1;
  readonly officeIdCollection = 1;

  readonly barScope = computed(() => ({
    data: this.bars(),
    colorFunction: () => (_d: unknown, i: number) => COLORS[i],
  }));

  readonly disbursedScope = computed(() => this.pieScope(this.disbursedData()));
  readonly collectedScope = computed(() => this.pieScope(this.collectedData()));

  private readonly days = lastDays();
  private readonly weeks = lastWeeks();
  private readonly months = lastMonths(MONTHS);

  constructor() {
    const stored = this.storage.get<string[]>('Location');
    const locations = Array.isArray(stored) ? stored : [];
    this.recents = renderableRecents(recentActivities(locations));
    this.frequent = frequentActivities(locations);
  }

  pieScope(data: Row[] | undefined): Record<string, unknown> {
    return {
      data,
      xFunction: () => (d: Row) => d['key'],
      yFunction: () => (d: Row) => d['y'],
      colorFunctionPie: () => (_d: unknown, i: number) => PIE_COLORS[i],
    };
  }

  ngOnInit(): void {
    this.loadTrends('ClientTrendsByDay', 'LoanTrendsByDay', 1, (rows) => dayLabels(rows), this.days, this.days, false);
    this.api.get<{ officeOptions: Row[] }>('groups/template').subscribe({ next: (d) => this.offices.set(d.officeOptions), error: () => undefined });
    this.loadCollection(1, true);
    this.loadDisbursement(1, true);
  }

  private report(name: string, officeId: unknown) {
    return this.api.get<Row[]>(`runreports/${name}`, { R_officeId: officeId as string, genericResultSet: false });
  }

  /** Client trend then loan trend for the period, then the bar chart (RichDashboard getDaily/Weekly/MonthlyData). */
  private loadTrends(
    clientReport: string,
    loanReport: string,
    officeId: number,
    periodOf: (rows: Row[]) => unknown[],
    labels: unknown[],
    barLabels: unknown[],
    updateName: boolean,
  ): void {
    this.report(clientReport, officeId).subscribe({
      next: (clients) => {
        if (updateName) {
          for (const o of this.offices()) {
            if (o['id'] == officeId) {
              this.bOfficeName.set(String(o['name']));
            }
          }
        }
        const fcount = countsFor(labels, periodOf(clients), clients, 'count');
        this.report(loanReport, officeId).subscribe({
          next: (loans) => {
            const lcount = countsFor(labels, periodOf(loans), loans, 'lcount');
            this.bars.set(barData(barLabels, fcount, lcount));
          },
          error: () => undefined,
        });
      },
      error: () => undefined,
    });
  }

  getDailyData(): void {
    this.chartType.set('Days');
    this.loadTrends('ClientTrendsByDay', 'LoanTrendsByDay', this.officeId || 1, dayLabels, this.days, this.days, true);
  }

  getWeeklyData(): void {
    this.chartType.set('Weeks');
    this.loadTrends('ClientTrendsByWeek', 'LoanTrendsByWeek', this.officeId || 1, (rows) => rows.map((r) => r['Weeks']), this.weeks, this.weeks, true);
  }

  getMonthlyData(): void {
    this.chartType.set('Months');
    const short = lastMonths(SHORT_MONTHS);
    this.loadTrends('ClientTrendsByMonth', 'LoanTrendsByMonth', this.officeId || 1, (rows) => rows.map((r) => r['Months']), this.months, short, true);
  }

  getCollectionOffice(officeId: string): void {
    this.loadCollection(officeId, false);
  }

  getDisbursementOffice(officeId: string): void {
    this.loadDisbursement(officeId, false);
  }

  private loadCollection(officeId: unknown, initial: boolean): void {
    this.report('Demand_Vs_Collection', officeId).subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          const row = data[0];
          this.showCollectionError.set(row['AmountPaid'] == 0 && row['AmountDue'] == 0);
          this.collectedData.set([
            { key: initial ? 'Collected' : 'Disbursed', y: row['AmountPaid'] },
            { key: 'Pending', y: row['AmountDue'] },
          ]);
        } else if (initial) {
          this.showCollectionError.set(true);
        }
      },
      error: () => undefined,
    });
  }

  private loadDisbursement(officeId: unknown, initial: boolean): void {
    this.report('Disbursal_Vs_Awaitingdisbursal', officeId).subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          const row = data[0];
          this.showDisbursementError.set(row['disbursedAmount'] == 0 && row['amountToBeDisburse'] == 0);
          this.disbursedData.set([
            { key: 'Disbursed', y: row['disbursedAmount'] },
            { key: 'Pending', y: row['amountToBeDisburse'] },
          ]);
        } else if (initial) {
          this.showDisbursementError.set(true);
        }
      },
      error: () => undefined,
    });
  }

  switchToHome(): void {
    this.bridge.navigate('/home');
  }
}
