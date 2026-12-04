import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Id, seg } from '../common/product-http';
import { ShareProduct, ShareProductForm, ShareProductTemplate } from './share-product.model';
import { CommandResult, QueryValue, apiPath } from '../../../core/api-url';

export interface ShareProductPage {
  totalFilteredRecords?: number;
  pageItems?: ShareProduct[];
}

export interface Dividend {
  id: number;
  productData?: { name?: string };
  accountData?: { clientName?: string; accountNo?: string };
  dividendPeriodStartDate?: number[];
  dividendPeriodEndDate?: number[];
  amount?: number;
  status?: { id?: number; value?: string };
}

export interface DividendPage {
  totalFilteredRecords?: number;
  pageItems: Dividend[];
}

export interface DividendForm {
  locale?: string;
  dateFormat?: string;
  dividendPeriodStartDate?: Date | string;
  dividendPeriodEndDate?: Date | string;
  dividendAmount?: number | string;
}

/** `shareProduct` (`/products/share/:id`), `productsResource` (share template) and `shareproductdividendresource`. */
@Injectable({ providedIn: 'root' })
export class ShareProductsApi {
  private readonly http = inject(HttpClient);

  getAll(): Observable<ShareProductPage> {
    return this.http.get<ShareProductPage>(apiPath('/products/share'));
  }

  get(id: Id, template = false): Observable<ShareProduct> {
    return this.http.get<ShareProduct>(apiPath('/products/share' + seg(id), template ? { template: 'true' } : {}));
  }

  template(): Observable<ShareProductTemplate> {
    return this.http.get<ShareProductTemplate>(apiPath('/products/share/template'));
  }

  create(body: ShareProductForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/products/share'), body);
  }

  update(id: Id, body: ShareProductForm): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/products/share' + seg(id)), body);
  }

  dividends(productId: Id, dividendId: Id, params: Record<string, QueryValue>): Observable<DividendPage> {
    return this.http.get<DividendPage>(apiPath('/shareproduct' + seg(productId) + '/dividend' + seg(dividendId), params));
  }

  createDividend(productId: Id, body: DividendForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/shareproduct' + seg(productId) + '/dividend'), body);
  }

  approveDividend(productId: Id, dividendId: Id): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/shareproduct' + seg(productId) + '/dividend' + seg(dividendId), { command: 'approve' }), null);
  }
}

/**
 * PaginatorService.paginate (services/PaginatorService.js): offset paging with "next" while a full page came back.
 */
export class OffsetPaginator<T> {
  currentPageItems: T[] = [];
  currentOffset = 0;
  private hasNextVar = false;

  constructor(
    private readonly fetch: (offset: number, limit: number, done: (page: { pageItems: T[] }) => void) => void,
    private readonly pageSize: number,
  ) {
    this.load();
  }

  next(): void {
    if (this.hasNextVar) {
      this.currentOffset += this.pageSize;
      this.load();
    }
  }

  previous(): void {
    if (this.hasPrevious()) {
      this.currentOffset -= this.pageSize;
      this.load();
    }
  }

  hasNext(): boolean {
    return this.hasNextVar;
  }

  hasPrevious(): boolean {
    return this.currentOffset !== 0;
  }

  private load(): void {
    this.fetch(this.currentOffset, this.pageSize, (items) => {
      this.currentPageItems = items.pageItems;
      this.hasNextVar = items.pageItems.length === this.pageSize;
    });
  }
}
