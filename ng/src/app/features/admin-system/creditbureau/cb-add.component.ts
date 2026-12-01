import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/externalservicesCB/CreditBureau/addcb` (S3-R056). Port of views/administration/addNewCreditBureau.html + AddNewCreditBureauController.js. */
@Component({
  selector: 'mifos-cb-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './cb-add.component.html',
})
export class CbAddComponent extends LegacyScreen implements OnInit {
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  alias: Any;
  formData: Any = {};
  creditbureaus: Any[] = [];
  localcountry: Any = {};
  creditBureauId: Any;

  ngOnInit(): void {
    this.resourceFactory.creditBureauTemplate.get().subscribe((data: Any) => (this.creditbureaus = data));
  }

  cancel(): void {
    // legacy passes '#/externalservicesCB/CreditBureau' to $location.path (kept as is)
    this.location.path('#/externalservicesCB/CreditBureau');
  }

  submit(): void {
    this.resourceFactory.addOrgCreditBureau
      .save({ ocbId: this.creditBureauId }, this.formData)
      .subscribe(() => this.location.path('/externalservicesCB/CreditBureau'));
  }
}
