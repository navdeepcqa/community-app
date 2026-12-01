import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/externalservicesCB/CreditBureau/configuration` (S3-R057). Port of views/administration/CreditBureauConfiguration.html + CreditBureauConfigurationController.js. */
@Component({
  selector: 'mifos-cb-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './cb-config.component.html',
})
export class CbConfigComponent extends LegacyScreen implements OnInit {
  formdata: Any = {};
  creditbureaus: Any;
  creditbureauname: Any;
  creditBureauId: Any;

  /** The view applies `ng-controller="CreditBureauConfigurationController"` twice (page + form), so the template is
   * requested twice on the baseline; the same two requests are made here. */
  ngOnInit(): void {
    this.resourceFactory.creditBureauTemplate.get().subscribe();
    this.resourceFactory.creditBureauTemplate.get().subscribe((data: Any) => {
      this.creditbureaus = data;
      this.creditbureauname = this.creditbureaus.creditBureauName;
    });
  }

  submit(): void {
    this.location.path('/externalservicesCB/CreditBureau/editconfiguration/' + this.creditBureauId);
  }

  cancel(): void {
    this.location.path('/externalservicesCB/CreditBureau');
  }
}
