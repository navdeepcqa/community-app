import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/externalservicesCB/CreditBureau/newconfiguration/` (S3-R058). Port of views/administration/addNewCreditBureauConfiguration.html + AddNewCreditBureauConfigurationController.js. */
@Component({
  selector: 'mifos-cb-new-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './cb-new-config.component.html',
})
export class CbNewConfigComponent extends LegacyScreen implements OnInit {
  @Input() creditbureauId?: string;
  bureauId: Any;
  formdata: Any = {};
  creditBureauId: Any;

  creditbureaus: Any;
  creditbureauname: Any;

  /**
   * The legacy view nests `ng-controller="CreditBureauConfigurationController"` on the form: it loads the credit
   * bureau template, and the form's Submit/Cancel are that controller's (outer `addConfig` stays reachable).
   */
  ngOnInit(): void {
    this.bureauId = this.creditbureauId;
    this.resourceFactory.creditBureauTemplate.get().subscribe((data: Any) => {
      this.creditbureaus = data;
      this.creditbureauname = this.creditbureaus.creditBureauName;
    });
  }

  submit(): void {
    this.location.path('/externalservicesCB/CreditBureau/editconfiguration/' + this.creditBureauId);
  }

  addConfig(creditBureauId: Any): void {
    this.resourceFactory.addCreditBureauConfiguration.post({ creditBureauId }, this.formdata).subscribe();
  }

  /** inner CreditBureauConfigurationController.cancel */
  cancel(): void {
    this.location.path('/externalservicesCB/CreditBureau');
  }

  add(): void {
    this.location.path('externalservicesCB/CreditBureau/configuration/addnewconfig');
  }
}
