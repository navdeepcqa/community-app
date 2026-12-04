import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { GuarantorForm, GuarantorTemplate } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/editguarantor/:id/:loanId` (S6-R027). Port of editguarantor.html + EditGuarantorController.js. */
@Component({
  selector: 'mifos-guarantor-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './guarantor-edit.component.html',
})
export class GuarantorEditComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() id?: string;
  @Input() loanId?: string;
  template: DynamicJson = {};
  clientview = false;
  date: { first?: Date } = {};
  restrictDate = new Date();
  minDate: Date | undefined = undefined;
  formData: GuarantorForm = {};

  ngOnInit(): void {
    this.api.guarantor({ loanId: this.loanId, templateResource: this.id, template: true }).subscribe((data) => {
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
        this.date.first = new Date(this.fmt.dateOrValue(data.dob, this.fmt.dateFormat) as string);
      }
    });
  }

  submit(): void {
    const f = this.formData;
    const guarantor = {
      addressLine1: f.addressLine1,
      addressLine2: f.addressLine2,
      city: f.city,
      dob: this.fmt.dateOrValue(this.date.first, this.fmt.dateFormat),
      zip: f.zip,
      dateFormat: this.fmt.dateFormat,
      locale: this.fmt.localeCode,
      firstname: f.firstname,
      lastname: f.lastname,
      mobileNumber: f.mobile,
      housePhoneNumber: f.residence,
      clientRelationshipTypeId: f.relationshipType,
      guarantorTypeId: 3,
    };
    this.api.guarantorUpdate({ loanId: this.loanId, templateResource: this.id }, guarantor).subscribe(() => {
      this.nav.navigate('/listguarantors/' + this.loanId);
    });
  }
}
