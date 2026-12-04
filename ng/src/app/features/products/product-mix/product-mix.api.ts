import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Id, apiUrl, seg } from '../common/product-http';

export interface MixProduct {
  id: number | string;
  name?: string;
  includeInBorrowerCycle?: boolean;
}

export interface ProductMix {
  productId?: number;
  productName?: string;
  allowedProducts?: MixProduct[];
  restrictedProducts?: MixProduct[];
}

export interface ProductMixTemplate {
  productOptions?: { id: number; name?: string }[];
}

export interface ProductMixBody {
  restrictedProducts: (number | string)[];
}

/** Product mix calls on `loanProductResource` (`/loanproducts/:loanProductId/productmix`) and `loanProductTemplateResource`. */
@Injectable({ providedIn: 'root' })
export class ProductMixApi {
  private readonly http = inject(HttpClient);

  /** All loan products with their product mixes (`getAllLoanProducts({associations: 'productMixes'})`). */
  getAll(): Observable<ProductMix[]> {
    return this.http.get<ProductMix[]>(apiUrl('/loanproducts', { associations: 'productMixes' }));
  }

  /** Loan products that can get a product mix (`loanProductTemplateResource.get({isProductMixTemplate: 'true'})`). */
  template(): Observable<ProductMixTemplate> {
    return this.http.get<ProductMixTemplate>(apiUrl('/loanproducts/template', { isProductMixTemplate: 'true' }));
  }

  get(productId: Id, template = false): Observable<ProductMix> {
    return this.http.get<ProductMix>(apiUrl('/loanproducts' + seg(productId) + '/productmix', template ? { template: 'true' } : {}));
  }

  create(productId: Id, body: ProductMixBody): Observable<ProductMix> {
    return this.http.post<ProductMix>(apiUrl('/loanproducts' + seg(productId) + '/productmix'), body);
  }

  update(productId: Id, body: ProductMixBody): Observable<ProductMix> {
    return this.http.put<ProductMix>(apiUrl('/loanproducts' + seg(productId) + '/productmix'), body);
  }

  delete(productId: Id): Observable<unknown> {
    return this.http.delete(apiUrl('/loanproducts' + seg(productId) + '/productmix'));
  }
}
