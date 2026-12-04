import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AddressFieldFlags, AddressFields } from './address-fields';
import { AddressApi, AddressForm, ClientAddress, CodeOption } from './address.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Fields copied from the address into the form (when enabled). The original never copied latitude (its check read a misspelt `latitue`). */
const COPIED_FIELDS = [
  'street',
  'addressLine1',
  'addressLine2',
  'addressLine3',
  'townVillage',
  'city',
  'countyDistrict',
  'stateProvinceId',
  'countryId',
  'postalCode',
  'latitude',
  'longitude',
] as const;

/** Route `#/editAddress/:addrType/:addrId/:clientId` (S3-R054). Port of views/administration/EditAddress.html + EditAddressController.js. */
@Component({
  selector: 'mifos-address-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './address-edit.component.html',
})
export class AddressEditComponent implements OnInit {
  @Input() addrType?: string;
  @Input() addrId?: string;
  @Input() clientId?: string;
  private readonly api = inject(AddressApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  readonly fields = new AddressFields();
  formData: AddressForm = {};
  editable = false;
  errorDetails: unknown[] | undefined = undefined;

  get enabled(): AddressFieldFlags {
    return this.fields.enabled;
  }
  get addressTypes(): CodeOption[] {
    return this.fields.addressTypes;
  }
  get countryOptions(): CodeOption[] {
    return this.fields.countryOptions;
  }
  get stateOptions(): CodeOption[] {
    return this.fields.stateOptions;
  }

  ngOnInit(): void {
    this.fields.load();
    this.api.list(this.clientId, this.addrType).subscribe((data) => {
      this.editable = true;
      for (const a of data ?? []) {
        if (a.addressId == Number(this.addrId)) {
          for (const f of COPIED_FIELDS) {
            if (a[f] && this.enabled[f]) {
              (this.formData as Record<string, unknown>)[f] = a[f as keyof ClientAddress];
            }
          }
        }
      }
    });
  }

  routeTo(): void {
    this.nav.go('/viewclient/' + this.clientId);
  }

  updateaddress(): void {
    this.formData.locale = 'en';
    this.formData.addressId = this.addrId;
    this.api.update(this.clientId, undefined, this.formData).subscribe(() => this.nav.go('/viewclient/' + this.clientId));
  }
}
