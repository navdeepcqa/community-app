import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/address/:id` (S3-R053). Port of views/administration/AddressForm.html + AddressFormController.js. */
@Component({
  selector: 'mifos-address-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './address-form.component.html',
})
export class AddressFormComponent extends LegacyScreen implements OnInit {
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  longitude: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  addressLine2: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  countyDistrict: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  city: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  countryId: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  postalCode: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  addressLine3: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  townVillage: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  addressType: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  latitude: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  street: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  stateProvinceId: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  addressLine1: Any;
  @Input() id?: string;

  ngOnInit(): void {
    this.loadFieldConfiguration();
  }

  routeTo(): void {
    this.location.path('/viewclient/' + this.id);
  }

  isEditRequired(addType: Any): void {
    this.resourceFactory.clientAddress.get({ type: addType, clientId: this.id, status: true }).subscribe((data: Any) => {
      this.editable = !!data[0];
    });
  }

  updateaddress(): void {
    this.formData.locale = 'en';
    this.resourceFactory.clientAddress
      .put({ clientId: this.id, type: this.addressTypeId }, this.formData)
      .subscribe(() => this.location.path('/viewclient/' + this.id));
  }

  submit(): void {
    this.resourceFactory.clientAddress
      .save({ clientId: this.id, type: this.addressTypeId }, this.formData)
      .subscribe(() => this.location.path('/viewclient/' + this.id));
  }
  formData: Any = {};
  addressTypes: Any[] = [];
  countryOptions: Any[] = [];
  stateOptions: Any[] = [];
  addressTypeId: Any = {};
  editable = false;

  /** `$scope.<field> = is_enabled` for each configured address field (the legacy code used eval). */
  protected loadFieldConfiguration(): void {
    this.resourceFactory.clientaddressFields.get().subscribe((data: Any) => {
      this.addressTypes = data.addressTypeIdOptions;
      this.countryOptions = data.countryIdOptions;
      this.stateOptions = data.stateProvinceIdOptions;
    });
    this.resourceFactory.addressFieldConfiguration.get({ entity: 'ADDRESS' }).subscribe((data: Any) => {
      for (const f of data ?? []) {
        const enabled = f.is_enabled === undefined ? f.isEnabled : f.is_enabled;
        if (/^[A-Za-z_$][\w$]*$/.test(f.field)) {
          (this as Any)[f.field] = enabled;
        }
      }
    });
  }
}
