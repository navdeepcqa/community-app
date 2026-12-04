import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportsNavigation, quiet } from '../reports-common';
import { AdHocQuery, AdHocQueryApi } from './adhocquery.api';

/**
 * `#/adhocquery/` (S9-R019). Port of `views/adhocquery/adhocquerylists.html` + AdHocQueryListController: the list
 * shows each query's run frequency as its code (`reportRunFrequencies[i].code`), filterable by any field.
 */
@Component({
  selector: 'mifos-r-adhocquerylists',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './adhocquerylists.html',
})
export class AdhocquerylistsComponent implements OnInit {
  private readonly api = inject(AdHocQueryApi);
  private readonly nav = inject(ReportsNavigation);

  adhocquerys: AdHocQuery[] = [];
  filterText = '';
  readonly reverse: boolean | undefined = undefined;

  ngOnInit(): void {
    quiet(this.api.getAll(), (data) => {
      for (const d of data) {
        const match = (d.reportRunFrequencies ?? []).find((f) => d.reportRunFrequency === f.id);
        if (match) {
          d.reportRunFrequency = match.code;
        }
      }
      this.adhocquerys = data;
    });
  }

  routeTo(id: number): void {
    this.nav.go('/viewadhocquery/' + id);
  }
}
