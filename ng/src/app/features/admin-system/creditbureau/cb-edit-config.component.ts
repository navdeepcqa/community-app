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
    // the legacy view applies the controller twice (page + form): two identical requests on the baseline
    this.api.configurations(this.bureauId).subscribe();
    this.api.configurations(this.bureauId).subscribe((data) => (this.creditBureauConfigurations = data));
  }

  /** The form's submit is not defined by the legacy controller: nothing happens. */
  submit(): void {
    // intentionally empty (baseline parity)
  }

  /**
   * The legacy submit reads `creditBureauConfiguration.creditBureauConfigurationId` from the page scope, where it
   * never exists (the select writes into the form's scope), so it stops with a TypeError before any request.
   * Nothing is sent here either.
   */
  submits(_id?: string): void {
    // intentionally empty (baseline parity)
  }

  cancel(): void {
    this.nav.go('externalservicesCB/CreditBureau/configuration');
  }

  add(): void {
    this.nav.go('/externalservicesCB/CreditBureau/newconfiguration/');
  }
}
