import { inject } from '@angular/core';
import { AddressApi, CodeOption } from './address.api';

/** Address fields that the field configuration can switch on. */
export const ADDRESS_FIELDS = [
  'addressType',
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

export type AddressField = (typeof ADDRESS_FIELDS)[number];

/** Which address fields are switched on (missing = off). */
export type AddressFieldFlags = Partial<Record<AddressField, boolean>>;

/**
 * The option lists and the enabled fields of the address forms. The legacy controllers kept one flag per configured
 * field (`<field> = is_enabled`); here the flags live in `enabled`.
 */
export class AddressFields {
  private readonly api = inject(AddressApi);
  addressTypes: CodeOption[] = [];
  countryOptions: CodeOption[] = [];
  stateOptions: CodeOption[] = [];
  readonly enabled: AddressFieldFlags = {};

  load(): void {
    this.api.template().subscribe((data) => {
      this.addressTypes = data.addressTypeIdOptions;
      this.countryOptions = data.countryIdOptions;
      this.stateOptions = data.stateProvinceIdOptions;
    });
    this.api.fieldConfiguration().subscribe((data) => {
      for (const f of data ?? []) {
        (this.enabled as Record<string, boolean | undefined>)[f.field] = f.is_enabled === undefined ? f.isEnabled : f.is_enabled;
      }
    });
  }
}
