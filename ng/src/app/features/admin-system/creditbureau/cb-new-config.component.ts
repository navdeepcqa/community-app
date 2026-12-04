import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { CreditBureau, CreditBureauApi } from './creditbureau.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/**
 * Route `#/externalservicesCB/CreditBureau/newconfiguration/` (S3-R058). Port of
 * views/administration/addNewCreditBureauConfiguration.html + AddNewCreditBureauConfigurationController.js. The legacy
 * view nests `CreditBureauConfigurationController` on the form: it loads the credit bureaus, and the form's
 * Submit/Cancel are that controller's.
 */
@Component({
  selector: 'mifos-cb-new-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './cb-new-config.component.html',
})
export class CbNewConfigComponent implements OnInit {
  @Input() creditbureauId?: string;
  private readonly api = inject(CreditBureauApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  bureauId: string | undefined;
  formdata: { configkey?: string; value?: string; description?: string } = {};
  creditBureauId: number | undefined;
  creditbureaus: CreditBureau[] | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.bureauId = this.creditbureauId;
    this.api.bureaus().subscribe((data) => (this.creditbureaus = data));
  }

  submit(): void {
    this.nav.go('/externalservicesCB/CreditBureau/editconfiguration/' + this.creditBureauId);
  }

  addConfig(creditBureauId: number | undefined): void {
    this.api.addConfiguration(creditBureauId, this.formdata).subscribe();
  }

  cancel(): void {
    this.nav.go('/externalservicesCB/CreditBureau');
  }
}
