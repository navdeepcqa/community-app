import { Observable } from 'rxjs';

/** One page of a paged Fineract list (`?paged=true` / offset+limit endpoints). */
export interface Page<T> {
  totalFilteredRecords?: number;
  pageItems: T[];
}

/**
 * Offset/limit paging with previous/next links, the behaviour of the legacy `PaginatorService.paginate(fetch, size)`:
 * the first page loads on creation; "next" is possible while a page came back full; "previous" while the offset is
 * not 0.
 */
export class OffsetPager<T> {
  currentPageItems: T[] = [];
  currentOffset = 0;
  private hasNextVar = false;

  constructor(
    private readonly fetch: (offset: number, limit: number) => Observable<Page<T>>,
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
    this.fetch(this.currentOffset, this.pageSize).subscribe({
      next: (items) => {
        this.currentPageItems = items.pageItems;
        this.hasNextVar = items.pageItems.length === this.pageSize;
      },
      // a failed page is reported by the API interceptor, like the legacy paginator's `$resource` call
      error: () => undefined,
    });
  }
}
