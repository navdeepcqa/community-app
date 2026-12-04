import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { CreditBureauApi, CreditBureauConfiguration } from './creditbureau.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/externalservicesCB/CreditBureau/editconfiguration/:creditbureauId` (S3-R059). Port of views/administration/EditCreditBureauConfiguration.html + EditCreditBureauConfigurationController.js. */
@Component({
  selector: 'mifos-cb-edit-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './cb-edit-config.component.html',
})
export class CbEditConfigComponent implements OnInit {
  @Input() creditbureauId?: string;
  private readonly api = inject(CreditBureauApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  bureauId: string | undefined;
  formData: { value?: string; description?: string } = {};
  creditBureauConfigurationId = '';
  creditBureauConfigurations: CreditBureauConfiguration[] | undefined;
  /** The configuration chosen in the select (the legacy `ng-model` created it on the form's own scope). */
  chosen: { creditBureauConfigurationId?: number } = {};
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.bureauId = this.creditbureauId;
    this.api.configurations(this.bureauId).subscribe((data) => (this.creditBureauConfigurations = data));
  }

  /** Enter in the form saves like the Submit button (the original form had no submit handler). */
  submit(): void {
    this.submits();
  }

  /**
   * PUT the value and description of the chosen configuration (resource `updateCreditBureauConfiguration`), staying on
   * the page like the original (its success callback was empty). Nothing is sent until a configuration is chosen (the
   * original stopped with a TypeError then).
   */
  submits(_id?: string): void {
    const configurationId = this.chosen.creditBureauConfigurationId;
    if (configurationId == null) {
      return;
    }
    this.api.updateConfiguration(configurationId, this.formData).subscribe();
  }

  cancel(): void {
    this.nav.go('externalservicesCB/CreditBureau/configuration');
  }

  add(): void {
    this.nav.go('/externalservicesCB/CreditBureau/newconfiguration/');
  }
}
