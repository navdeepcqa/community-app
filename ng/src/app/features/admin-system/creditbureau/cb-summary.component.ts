import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/externalservicesCB/CreditBureau` (S3-R055). Port of views/administration/CreditBureauSummary.html + ViewCreditBureauSummaryController.js. */
@Component({
  selector: 'mifos-cb-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './cb-summary.component.html',
})
export class CbSummaryComponent extends LegacyScreen implements OnInit {
  Configs: Any[] = [];
  CBConfigs: Any[] = [];
  externalServicesType: Any;
  button: Any;

  ngOnInit(): void {
    this.resourceFactory.creditBureauSummary.get().subscribe((data: Any) => {
      for (const c of data ?? []) {
        if (c != null && c.organisationCreditBureauId != null) this.Configs.push(c);
      }
    });
    this.resourceFactory.creditBureauMapping.get().subscribe((data: Any) => {
      for (const c of data ?? []) {
        if (c != null && c.creditbureauLoanProductMappingId != null) this.CBConfigs.push(c);
      }
    });
  }

  buttonstatus(status: Any, id: string): void {
    const el = document.getElementById(id);
    if (el) el.innerHTML = status == true ? 'disable' : 'enable';
  }

  changeCbStatus(cbId: Any, status: Any): void {
    this.resourceFactory.creditBureauSummary
      .put({}, { creditBureauId: cbId, isActive: !status })
      .subscribe(() => this.bridge.reloadRoute());
  }

  changeMappingStatus(mappingid: Any, status: Any): void {
    this.resourceFactory.creditBureauMapping
      .put({}, { creditbureauLoanProductMappingId: mappingid, isActive: !status })
      .subscribe(() => this.bridge.reloadRoute());
  }
}
