import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { CreditBureau, CreditBureauApi } from './creditbureau.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/externalservicesCB/CreditBureau/configuration` (S3-R057). Port of views/administration/CreditBureauConfiguration.html + CreditBureauConfigurationController.js. */
@Component({
  selector: 'mifos-cb-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './cb-config.component.html',
})
export class CbConfigComponent implements OnInit {
  private readonly api = inject(CreditBureauApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  creditbureaus: CreditBureau[] | undefined;
  creditBureauId: number | undefined;
  errorDetails: unknown[] | undefined = undefined;

  /**
   * The legacy view applies `ng-controller="CreditBureauConfigurationController"` twice (page and form), so the list
   * is requested twice on the baseline; the same two requests are made here.
   */
  ngOnInit(): void {
    this.api.bureaus().subscribe();
    this.api.bureaus().subscribe((data) => (this.creditbureaus = data));
  }

  submit(): void {
    this.nav.go('/externalservicesCB/CreditBureau/editconfiguration/' + this.creditBureauId);
  }

  cancel(): void {
    this.nav.go('/externalservicesCB/CreditBureau');
  }
}
