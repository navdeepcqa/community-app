import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AppNav } from '../support/app-nav';
import { sameOption } from '../support/shell-context';
import { CreditBureau, CreditBureauApi } from './creditbureau.api';

/** Route `#/externalservicesCB/CreditBureau/addcb` (S3-R056). Port of views/administration/addNewCreditBureau.html + AddNewCreditBureauController.js. */
@Component({
  selector: 'mifos-cb-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './cb-add.component.html',
})
export class CbAddComponent implements OnInit {
  private readonly api = inject(CreditBureauApi);
  private readonly nav = inject(AppNav);
  readonly sameOption = sameOption;
  /** The template reads `alias.controls` (a form that does not exist under that name): no message, as on the baseline. */
  alias: NgForm | undefined;
  formData: { alias?: string } = {};
  creditbureaus: CreditBureau[] = [];
  creditBureauId: number | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.bureaus().subscribe((data) => (this.creditbureaus = data));
  }

  /** Legacy: `$location.path('#/externalservicesCB/CreditBureau')` (the path keeps the `#`). */
  cancel(): void {
    this.nav.go('#/externalservicesCB/CreditBureau');
  }

  submit(): void {
    this.api.addOrganisationBureau(this.creditBureauId, this.formData).subscribe(() => this.nav.go('/externalservicesCB/CreditBureau'));
  }
}
