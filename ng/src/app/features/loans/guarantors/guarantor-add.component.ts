import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { map } from 'rxjs';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/guarantor/:id` (S6-R025). Port of guarantor.html + GuarantorController.js. */
@Component({
  selector: 'mifos-guarantor-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './guarantor-add.component.html',
})
export class GuarantorAddComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  template: Any = {};
  clientview = false;
  temp = true;
  date: Any = {};
  formData: Any = {};
  restrictDate = new Date();
  minDate: Any = undefined;
  clientData: Any = {};
  offices: Any[] = [];
  toClients: Any[] = [];
  staffs: Any;
  loanId: Any;
  client: Any;
  accounts: Any;
  forceOffice: Any = undefined;

  readonly clientLabel = (client: Any) => client.id + ' ' + client.displayName;

  /** `clientOptions($viewValue)`: clients of the selected office whose name matches, ordered by name (no limit). */
  readonly clientOptions = (value: string) =>
    this.resourceFactory.clientResource
      .getAllClientsWithoutLimit({ displayName: value, orderBy: 'displayName', officeId: this.formData.officeId, sortOrder: 'ASC' })
      .pipe(map((data: Any) => data.pageItems));

  ngOnInit(): void {
    this.resourceFactory.clientTemplateResource.get().subscribe((data: Any) => {
      this.offices = data.officeOptions;
      this.formData.officeId = this.offices[0].id;
    });
    this.resourceFactory.guarantorResource.get({ loanId: this.id, templateResource: 'template' }).subscribe((data: Any) => {
      this.template = data;
      this.loanId = this.id;
    });
  }

  changeOffice(officeId: Any): void {
    this.resourceFactory.clientTemplateResource.get({ officeId }).subscribe((data: Any) => (this.staffs = data.staffOptions));
  }

  viewClient(item: Any): void {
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
    this.resourceFactory.guarantorAccountResource.get({ loanId: this.id, clientId: this.client.id }).subscribe((data: Any) => {
      this.accounts = data.accountLinkingOptions;
    });
  }

  submit(): void {
    const guarantor: Any = {};
    const reqDate = this.dateFilter(this.date.first, this.df);
    const f = this.formData;
    if (this.temp == true) {
      guarantor.guarantorTypeId = this.template.guarantorTypeOptions[0].id;
      guarantor.locale = this.localeCode;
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
      guarantor.dateFormat = this.df;
      guarantor.locale = this.localeCode;
      guarantor.firstname = f.firstname;
      guarantor.lastname = f.lastname;
      guarantor.mobileNumber = f.mobile;
      guarantor.housePhoneNumber = f.residence;
      guarantor.guarantorTypeId = this.template.guarantorTypeOptions[2].id;
      guarantor.clientRelationshipTypeId = f.relationshipType;
    }
    this.resourceFactory.guarantorResource.save({ loanId: this.id }, guarantor).subscribe(() => {
      // legacy: location.path('viewloanaccount/' + id) — no leading slash, $location adds it
      this.location.path('/viewloanaccount/' + this.id);
    });
  }
}
