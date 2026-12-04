import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportsNavigation, quiet } from '../reports-common';
import { Survey, SurveysApi } from './surveys.api';

/**
 * `#/surveys` (S9-R016). Port of `views/surveys/surveys.html` + ManageSurveysController (list part): search, status
 * by validity dates, activate/deactivate (POST /surveys/:id?command=…, then `#/surveys`).
 */
@Component({
  selector: 'mifos-r-surveys',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './surveys.html',
})
export class SurveysComponent implements OnInit {
  private readonly api = inject(SurveysApi);
  private readonly nav = inject(ReportsNavigation);

  surveys: Survey[] = [];
  searchText: string | undefined;

  ngOnInit(): void {
    quiet(this.api.getAll(), (data) => (this.surveys = data));
  }

  isActive(validFrom: number | undefined, validTo: number | undefined): boolean {
    const now = new Date().getTime();
    return now > (validFrom as number) && now < (validTo as number);
  }

  routeTo(id: number | undefined): void {
    this.nav.go('/viewsurvey/' + id);
  }

  activateOrDeactivateSurvey(id: number, command: 'activate' | 'deactivate'): void {
    quiet(this.api.activateOrDeactivate(id, command), () => this.nav.go('/surveys'));
  }
}
