import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { CreditBureauApi, CreditBureauMapping, OrgCreditBureau } from './creditbureau.api';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/externalservicesCB/CreditBureau` (S3-R055). Port of views/administration/CreditBureauSummary.html + ViewCreditBureauSummaryController.js. */
@Component({
  selector: 'mifos-cb-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './cb-summary.component.html',
})
export class CbSummaryComponent implements OnInit {
  private readonly api = inject(CreditBureauApi);
  private readonly nav = inject(NavigationService);
  Configs: OrgCreditBureau[] = [];
  CBConfigs: CreditBureauMapping[] = [];

  ngOnInit(): void {
    this.api.organisationBureaus().subscribe((data) => {
      for (const c of data ?? []) {
        if (c != null && c.organisationCreditBureauId != null) this.Configs.push(c);
      }
    });
    this.api.mappings().subscribe((data) => {
      for (const c of data ?? []) {
        if (c != null && c.creditbureauLoanProductMappingId != null) this.CBConfigs.push(c);
      }
    });
  }

  changeCbStatus(cbId: number, status: boolean | undefined): void {
    this.api.setOrganisationBureauActive(cbId, !status).subscribe(() => this.nav.reload());
  }

  changeMappingStatus(mappingId: number, status: boolean | undefined): void {
    this.api.setMappingActive(mappingId, !status).subscribe(() => this.nav.reload());
  }
}
