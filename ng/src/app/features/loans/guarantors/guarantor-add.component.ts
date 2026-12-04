import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { map } from 'rxjs';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { GuarantorBody, GuarantorForm, GuarantorTemplate, NamedOption } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/guarantor/:id` (S6-R025). Port of guarantor.html + GuarantorController.js. */
@Component({
  selector: 'mifos-guarantor-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './guarantor-add.component.html',
})
export class GuarantorAddComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() id?: string;
  template: DynamicJson = {};
  clientview = false;
  temp = true;
  date: { first?: Date } = {};
  formData: DynamicJson = {};
  restrictDate = new Date();
  minDate: Date | undefined = undefined;
  clientData: DynamicJson = {};
  offices: NamedOption[] = [];
  toClients: NamedOption[] = [];
  staffs: NamedOption[] | undefined;
  loanId: string | undefined;
  client: DynamicJson;
  accounts: DynamicJson;
  forceOffice: DynamicJson = undefined;

  readonly clientLabel = (client: NamedOption) => client.id + ' ' + client.displayName;

  /** `clientOptions($viewValue)`: clients of the selected office whose name matches, ordered by name (no limit). */
  readonly clientOptions = (value: string) =>
    this.api.clients<{ pageItems: NamedOption[] }>({ displayName: value, orderBy: 'displayName', officeId: this.formData.officeId, sortOrder: 'ASC' })
      .pipe(map((data) => data.pageItems));

  ngOnInit(): void {
    this.api.clientTemplate<{ officeOptions: NamedOption[] }>().subscribe((data) => {
      this.offices = data.officeOptions;
      this.formData.officeId = this.offices[0].id;
    });
    this.api.guarantor({ loanId: this.id, templateResource: 'template' }).subscribe((data) => {
      this.template = data;
      this.loanId = this.id;
    });
  }

  changeOffice(officeId: number | null | undefined): void {
    this.api.clientTemplate<{ staffOptions?: NamedOption[] }>({ officeId }).subscribe((data) => (this.staffs = data.staffOptions));
  }

  viewClient(item: NamedOption): void {
    this.clientview = true;
    this.client = item;
    this.changeEvent();
  }

  checkClient(): void {
    if (!this.temp) {
      this.clientview = false;
    }
  }

  changeEvent(): void {
    this.api.guarantorAccounts({ loanId: this.id, clientId: this.client!.id }).subscribe((data) => {
      this.accounts = data.accountLinkingOptions;
    });
  }

  submit(): void {
    const guarantor: GuarantorBody = {};
    const reqDate = this.fmt.dateOrValue(this.date.first, this.fmt.dateFormat);
    const f = this.formData;
    if (this.temp == true) {
      guarantor.guarantorTypeId = this.template.guarantorTypeOptions![0].id;
      guarantor.locale = this.fmt.localeCode;
      if (f) {
        guarantor.clientRelationshipTypeId = f.relationship;
      }
      if (this.client) {
        guarantor.entityId = this.client.id;
        guarantor.savingsId = f.savingsId;
        guarantor.amount = f.amount;
      }
    } else if (f) {
      guarantor.addressLine1 = f.addressLine1;
      guarantor.addressLine2 = f.addressLine2;
      guarantor.city = f.city;
      guarantor.dob = reqDate;
      guarantor.zip = f.zip;
      guarantor.dateFormat = this.fmt.dateFormat;
      guarantor.locale = this.fmt.localeCode;
      guarantor.firstname = f.firstname;
      guarantor.lastname = f.lastname;
      guarantor.mobileNumber = f.mobile;
      guarantor.housePhoneNumber = f.residence;
      guarantor.guarantorTypeId = this.template.guarantorTypeOptions![2].id;
      guarantor.clientRelationshipTypeId = f.relationshipType;
    }
    this.api.guarantorSave({ loanId: this.id }, guarantor).subscribe(() => {
      // legacy: location.path('viewloanaccount/' + id) — no leading slash, $location adds it
      this.nav.navigate('/viewloanaccount/' + this.id);
    });
  }
}
