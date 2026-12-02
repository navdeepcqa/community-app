import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/externalservicesCB/CreditBureau/mapcblp` (S3-R060). Port of views/administration/MapCreditBureauToLP.html + MapCreditBureauToLpController.js. */
@Component({
  selector: 'mifos-cb-map-lp',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './cb-map-lp.component.html',
})
export class CbMapLpComponent extends LegacyScreen implements OnInit {
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  stale: Any;
  formData: Any = { skipCreditcheckInFailure: false, isCreditcheckMandatory: false, locale: 'en' };
  cb_id: Any = {};
  lps: Any[] = [];
  cbdropdowns: Any[] = [];
  creditbureaus: Any[] = [];
  organisationCreditBureauId: Any;

  ngOnInit(): void {
    this.resourceFactory.lpdropdown.get().subscribe((data: Any) => (this.lps = data));
    this.resourceFactory.creditBureauSummary.get().subscribe((data: Any) => (this.creditbureaus = data));
  }

  submit(): void {
    this.resourceFactory.addCreditBureauLoanProductMapping
      .post({ cb_id: this.organisationCreditBureauId }, this.formData)
      .subscribe(() => this.location.path('/externalservicesCB/CreditBureau'));
  }
}
