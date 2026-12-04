import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export interface EntityMappingType {
  id: number;
  mappingTypes: string;
  fromEntityType?: string;
  toEntityType?: string;
}

export interface EntityMapping {
  mapId: number;
  relationId?: number;
  fromId: number;
  toId: number;
  fromEntity?: string;
  toEntity?: string;
  startDate?: number[] | string;
  endDate?: number[] | string;
}

export interface MappingForm {
  fromId?: number;
  toId?: number;
  startDate?: Date | string;
  endDate?: Date | string;
  locale?: string;
  dateFormat?: string;
}

/** An entity that can be mapped (office, role, loan/savings product, charge). */
export interface Mappable {
  id: number;
  name: string;
}

/**
 * `/entitytoentitymapping` (legacy `entityToEntityResource`, `entityMappingResource`) and the lists the mapping types
 * map between (`officeResource`, `loanProductResource`, `savingsTemplateResource`, `chargeResource`, `roleResource`).
 */
@Injectable({ providedIn: 'root' })
export class MappingApi {
  private readonly http = inject(ApiHttp);

  types(): QuietObservable<EntityMappingType[]> {
    return this.http.get<EntityMappingType[]>(['entitytoentitymapping']);
  }

  /** `GET /entitytoentitymapping/:mappingId/:fromId/:toId` (0 = any). */
  mappings(mappingId: number, fromId: number, toId: number): QuietObservable<EntityMapping[]> {
    return this.http.get<EntityMapping[]>(['entitytoentitymapping', mappingId, fromId, toId]);
  }

  get(mapId: number): QuietObservable<EntityMapping[]> {
    return this.http.get<EntityMapping[]>(['entitytoentitymapping', mapId]);
  }

  /** `POST /entitytoentitymapping/:relId`. */
  create(relId: number, body: MappingForm): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['entitytoentitymapping', relId], body);
  }

  update(mapId: number | undefined, body: MappingForm): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['entitytoentitymapping', mapId], body);
  }

  delete(mapId: number): QuietObservable<CommandResult> {
    return this.http.delete<CommandResult>(['entitytoentitymapping', mapId]);
  }

  offices(): QuietObservable<Mappable[]> {
    return this.http.get<Mappable[]>(['offices']);
  }

  loanProducts(): QuietObservable<Mappable[]> {
    return this.http.get<Mappable[]>(['loanproducts']);
  }

  savingsProducts(): QuietObservable<{ productOptions: Mappable[] }> {
    return this.http.get<{ productOptions: Mappable[] }>(['savingsaccounts', 'template']);
  }

  charges(): QuietObservable<Mappable[]> {
    return this.http.get<Mappable[]>(['charges']);
  }

  roles(): QuietObservable<Mappable[]> {
    return this.http.get<Mappable[]>(['roles']);
  }
}
