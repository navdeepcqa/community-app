import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ADMIN_IMPORTS } from '../admin-imports';
import { CreditBureauApi, LoanProductOption, OrgCreditBureau } from './creditbureau.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

interface MappingForm {
  loanProductId?: number;
  isCreditcheckMandatory: boolean;
  skipCreditcheckInFailure: boolean;
  stalePeriod?: string;
  locale: string;
}

/** Route `#/externalservicesCB/CreditBureau/mapcblp` (S3-R060). Port of views/administration/MapCreditBureauToLP.html + MapCreditBureauToLpController.js. */
@Component({
  selector: 'mifos-cb-map-lp',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './cb-map-lp.component.html',
})
export class CbMapLpComponent implements OnInit {
  private readonly api = inject(CreditBureauApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** The template reads `stale.controls` (a form that does not exist under that name): no message, as on the baseline. */
  stale: NgForm | undefined;
  formData: MappingForm = { skipCreditcheckInFailure: false, isCreditcheckMandatory: false, locale: 'en' };
  lps: LoanProductOption[] = [];
  creditbureaus: OrgCreditBureau[] = [];
  organisationCreditBureauId: number | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.loanProducts().subscribe((data) => (this.lps = data));
    this.api.organisationBureaus().subscribe((data) => (this.creditbureaus = data));
  }

  submit(): void {
    this.api.addMapping(this.organisationCreditBureauId, this.formData).subscribe(() => this.nav.go('/externalservicesCB/CreditBureau'));
  }
}
