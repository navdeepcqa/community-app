import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export interface CodeOption {
  id: number;
  name: string;
}

export interface AddressTemplate {
  addressTypeIdOptions: CodeOption[];
  countryIdOptions: CodeOption[];
  stateProvinceIdOptions: CodeOption[];
}

/** An address field switched on or off in the field configuration (`/fieldconfiguration/ADDRESS`). */
export interface AddressFieldConfig {
  field: string;
  is_enabled?: boolean;
  isEnabled?: boolean;
  is_mandatory?: boolean;
  validation_regex?: string;
}

export interface ClientAddress {
  addressId: number;
  addressTypeId?: number;
  addressType?: string;
  street?: string;
  addressLine1?: string;
  addressLine2?: string;
  addressLine3?: string;
  townVillage?: string;
  city?: string;
  countyDistrict?: string;
  stateProvinceId?: number;
  countryId?: number;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  isActive?: boolean;
}

/** The address form body; `locale`/`addressId` are added on submit. */
export type AddressForm = Partial<Omit<ClientAddress, 'addressId'>> & { locale?: string; addressId?: number | string };

/** The `type` query parameter: the chosen address type id (`{}` before one is chosen, sent as JSON like the legacy call). */
export type AddressTypeParam = number | string | object | undefined;

/**
 * `/client/:clientId/addresses`, `/client/addresses/template` and `/fieldconfiguration/ADDRESS`
 * (legacy `clientAddress`, `clientaddressFields`, `addressFieldConfiguration`).
 */
@Injectable({ providedIn: 'root' })
export class AddressApi {
  private readonly http = inject(ApiHttp);

  template(): QuietObservable<AddressTemplate> {
    return this.http.get<AddressTemplate>(['client', 'addresses', 'template']);
  }

  fieldConfiguration(): QuietObservable<AddressFieldConfig[]> {
    return this.http.get<AddressFieldConfig[]>(['fieldconfiguration', 'ADDRESS']);
  }

  list(clientId: string | undefined, type: AddressTypeParam, status?: boolean): QuietObservable<ClientAddress[]> {
    return this.http.get<ClientAddress[]>(['client', clientId, 'addresses'], { type, status });
  }

  create(clientId: string | undefined, type: AddressTypeParam, body: AddressForm): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['client', clientId, 'addresses'], body, { type });
  }

  update(clientId: string | undefined, type: AddressTypeParam, body: AddressForm): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['client', clientId, 'addresses'], body, { type });
  }
}
