import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/editguarantor/:id/:loanId` (S6-R027). Port of editguarantor.html + EditGuarantorController.js. */
@Component({
  selector: 'mifos-guarantor-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './guarantor-edit.component.html',
})
export class GuarantorEditComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  @Input() loanId?: string;
  template: Any = {};
  clientview = false;
  date: Any = {};
  restrictDate = new Date();
  minDate: Any = undefined;
  formData: Any = {};

  ngOnInit(): void {
    this.resourceFactory.guarantorResource.get({ loanId: this.loanId, templateResource: this.id, template: true }).subscribe((data: Any) => {
      this.template = data;
      this.formData = {
        firstname: data.firstname,
        lastname: data.lastname,
        city: data.city,
        zip: data.zip,
        mobile: data.mobileNumber,
        residence: data.housePhoneNumber,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
      };
      if (data.clientRelationshipType) {
        this.formData.relationshipType = data.clientRelationshipType.id;
      }
      if (data.dob) {
        this.date.first = new Date(this.dateFilter(data.dob, this.df));
      }
    });
  }

  submit(): void {
    const f = this.formData;
    const guarantor: Any = {
      addressLine1: f.addressLine1,
      addressLine2: f.addressLine2,
      city: f.city,
      dob: this.dateFilter(this.date.first, this.df),
      zip: f.zip,
      dateFormat: this.df,
      locale: this.localeCode,
      firstname: f.firstname,
      lastname: f.lastname,
      mobileNumber: f.mobile,
      housePhoneNumber: f.residence,
      clientRelationshipTypeId: f.relationshipType,
      guarantorTypeId: 3,
    };
    this.resourceFactory.guarantorResource.update({ loanId: this.loanId, templateResource: this.id }, guarantor).subscribe(() => {
      this.location.path('/listguarantors/' + this.loanId);
    });
  }
}
