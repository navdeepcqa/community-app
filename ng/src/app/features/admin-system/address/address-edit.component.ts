import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/editAddress/:addrType/:addrId/:clientId` (S3-R054). Port of views/administration/EditAddress.html + EditAddressController.js. */
@Component({
  selector: 'mifos-address-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './address-edit.component.html',
})
export class AddressEditComponent extends LegacyScreen implements OnInit {
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  postalCode: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  addressLine3: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  townVillage: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  latitude: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  street: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  stateProvinceId: Any;
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  addressLine1: Any;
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
  @Input() addrType?: string;
  @Input() addrId?: string;
  @Input() clientId?: string;
  clients: Any = {};
  addressType: Any = {};
  addStatus = '';

  ngOnInit(): void {
    this.loadFieldConfiguration();
    this.resourceFactory.clientAddress.get({ type: this.addrType, clientId: this.clientId }).subscribe((data: Any) => {
      this.editable = true;
      const me = this as Any;
      const fields = ['street', 'addressLine1', 'addressLine2', 'addressLine3', 'townVillage', 'city', 'countyDistrict', 'stateProvinceId', 'countryId', 'postalCode'];
      for (const a of data ?? []) {
        if (a.addressId == this.addrId) {
          for (const f of fields) {
            if (a[f] && me[f]) this.formData[f] = a[f];
          }
          // legacy checks `$scope.latitue` (typo, never set), so latitude is never copied
          if (a.longitude && me['longitude']) this.formData.longitude = a.longitude;
        }
      }
    });
  }

  routeTo(): void {
    this.location.path('/viewclient/' + this.clientId);
  }

  updateaddress(): void {
    this.formData.locale = 'en';
    this.formData.addressId = this.addrId;
    this.resourceFactory.clientAddress
      .put({ clientId: this.clientId }, this.formData)
      .subscribe(() => this.location.path('/viewclient/' + this.clientId));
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
