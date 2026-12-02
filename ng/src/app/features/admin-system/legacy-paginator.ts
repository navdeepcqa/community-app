// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * Port of the legacy `PaginatorService.paginate(fetchFunction, pageSize)` (app/scripts/services/Paginator.js):
 * offset/limit paging with `next()`, `previous()`, `hasNext()`, `hasPrevious()` and `currentPageItems`.
 */
export function legacyPaginate(fetchFunction: (offset: number, limit: number, callback: (items: Any) => void) => void, pageSize: number): Any {
  const paginator: Any = {
    hasNextVar: false,
    currentPageItems: [],
    currentOffset: 0,
    next(): void {
      if (this.hasNextVar) {
        this.currentOffset += pageSize;
        this._load();
      }
    },
    _load(): void {
      fetchFunction(this.currentOffset, pageSize, (items: Any) => {
        this.currentPageItems = items.pageItems;
        this.hasNextVar = items.pageItems.length === pageSize;
      });
    },
    hasNext(): boolean {
      return this.hasNextVar;
    },
    previous(): void {
      if (this.hasPrevious()) {
        this.currentOffset -= pageSize;
        this._load();
      }
    },
    hasPrevious(): boolean {
      return this.currentOffset !== 0;
    },
  };
  paginator._load();
  return paginator;
}
