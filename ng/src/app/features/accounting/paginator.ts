/**
 * Port of the legacy `PaginatorService.paginate(fetchFunction, pageSize)` (app/scripts/services/Paginator.js):
 * offset/limit paging with `next()`, `previous()`, `hasNext()`, `hasPrevious()` and `currentPageItems`. A page is "full"
 * (so there may be a next one) when it has exactly `pageSize` items.
 */
export class Paginator<T> {
  hasNextVar = false;
  currentPageItems: T[] = [];
  currentOffset = 0;

  constructor(
    private readonly fetchFunction: (offset: number, limit: number, callback: (page: { pageItems: T[] }) => void) => void,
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

  hasNext(): boolean {
    return this.hasNextVar;
  }

  previous(): void {
    if (this.hasPrevious()) {
      this.currentOffset -= this.pageSize;
      this.load();
    }
  }

  hasPrevious(): boolean {
    return this.currentOffset !== 0;
  }

  private load(): void {
    this.fetchFunction(this.currentOffset, this.pageSize, (items) => {
      this.currentPageItems = items.pageItems;
      this.hasNextVar = items.pageItems.length === this.pageSize;
    });
  }
}
