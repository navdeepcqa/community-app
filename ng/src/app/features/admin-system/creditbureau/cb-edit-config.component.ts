import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/externalservicesCB/CreditBureau/editconfiguration/:creditbureauId` (S3-R059). Port of views/administration/EditCreditBureauConfiguration.html + EditCreditBureauConfigurationController.js. */
@Component({
  selector: 'mifos-cb-edit-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './cb-edit-config.component.html',
})
export class CbEditConfigComponent extends LegacyScreen implements OnInit {
  /** called by the template but never defined by the legacy controller (AngularJS ignored the call) */
  submit(..._args: Any[]): void {
    // intentionally empty (baseline parity)
  }
  @Input() creditbureauId?: string;
  bureauId: Any;
  formData: Any = {};
  creditBureauConfigurationId: Any = '';
  creditBureauConfigurations: Any;
  creditBureauConfiguration: Any;

  ngOnInit(): void {
    this.bureauId = this.creditbureauId;
    // the view applies EditCreditBureauConfigurationController twice (page + form): two identical requests on the baseline
    this.resourceFactory.fetchCreditBureauConfiguration.get({ organisationCreditBureauId: this.bureauId }).subscribe();
    this.resourceFactory.fetchCreditBureauConfiguration
      .get({ organisationCreditBureauId: this.bureauId })
      .subscribe((data: Any) => (this.creditBureauConfigurations = data));
  }

  submits(_id?: Any): void {
    // legacy reads scope.creditBureauConfiguration.creditBureauConfigurationId (undefined scope object → TypeError)
    this.resourceFactory.updateCreditBureauConfiguration
      .put({ configurationId: this.creditBureauConfiguration.creditBureauConfigurationId }, this.formData)
      .subscribe();
  }

  cancel(): void {
    this.location.path('externalservicesCB/CreditBureau/configuration');
  }

  add(): void {
    this.location.path('/externalservicesCB/CreditBureau/newconfiguration/');
  }
}
