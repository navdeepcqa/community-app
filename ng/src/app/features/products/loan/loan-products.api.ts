import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Id, seg } from '../common/product-http';
import { LoanProductForm } from './loan-product-form.model';
import { LoanProduct } from './loan-product.model';
import { CommandResult, apiPath } from '../../../core/api-url';

/** `loanProductResource` (`/loanproducts/:loanProductId/:resourceType`). */
@Injectable({ providedIn: 'root' })
export class LoanProductsApi {
  private readonly http = inject(HttpClient);

  getAll(): Observable<LoanProduct[]> {
    return this.http.get<LoanProduct[]>(apiPath('/loanproducts'));
  }

  get(id: Id): Observable<LoanProduct> {
    return this.http.get<LoanProduct>(apiPath('/loanproducts' + seg(id), { template: 'true' }));
  }

  template(): Observable<LoanProduct> {
    return this.http.get<LoanProduct>(apiPath('/loanproducts/template'));
  }

  create(body: LoanProductForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/loanproducts'), body);
  }

  update(id: Id, body: LoanProductForm): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/loanproducts' + seg(id)), body);
  }
}
