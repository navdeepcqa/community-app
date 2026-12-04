import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/**
 * Port of `<dir-pagination-controls boundary-links="true">` with the dirPagination.tpl.html markup
 * (angular-utils-pagination 0.9.1): `ul.pagination` with «, ‹, numbered pages (max 9, with … gaps), ›, ».
 * Hidden when there is only one page, like the original (`autoHide`).
 */
export function pageList(current: number, total: number, maxSize = 9): (number | '...')[] {
  // Same algorithm as generatePagesArray() in angular-utils-pagination 0.9.1.
  const pages: (number | '...')[] = [];
  const half = Math.ceil(maxSize / 2);
  const position = current <= half ? 'start' : total - half < current ? 'end' : 'middle';
  const ellipsesNeeded = maxSize < total;
  const pageNumberAt = (i: number): number => {
    if (i === maxSize) {
      return total;
    }
    if (i !== 1 && maxSize < total) {
      if (total - half < current) {
        return total - maxSize + i;
      }
      if (half < current) {
        return current - half + i;
      }
    }
    return i;
  };
  for (let i = 1; i <= total && i <= maxSize; i++) {
    const gap =
      ellipsesNeeded &&
      ((i === 2 && (position === 'middle' || position === 'end')) ||
        (i === maxSize - 1 && (position === 'middle' || position === 'start')));
    pages.push(gap ? '...' : pageNumberAt(i));
  }
  return pages;
}

@Component({
  selector: 'mifos-pagination',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (totalPages() > 1) {
      <ul class="pagination">
        <li [class.disabled]="page() === 1" class="page-item"><a href="" (click)="go(1, $event)" class="page-link">&laquo;</a></li>
        <li [class.disabled]="page() === 1" class="page-item"><a href="" (click)="go(page() - 1, $event)" class="page-link">&lsaquo;</a></li>
        @for (p of pages(); track $index) {
          <li [class.active]="p === page()" [class.disabled]="p === '...'" class="page-item">
            <a href="" (click)="p !== '...' && go(p, $event)" class="page-link">{{ p }}</a>
          </li>
        }
        <li [class.disabled]="page() === totalPages()" class="page-item"><a href="" (click)="go(page() + 1, $event)" class="page-link">&rsaquo;</a></li>
        <li [class.disabled]="page() === totalPages()" class="page-item"><a href="" (click)="go(totalPages(), $event)" class="page-link">&raquo;</a></li>
      </ul>
    }
  `,
})
export class PaginationComponent {
  readonly page = input(1);
  readonly totalItems = input(0);
  readonly itemsPerPage = input(15);
  readonly pageChange = output<number>();

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalItems() / this.itemsPerPage())));
  readonly pages = computed(() => pageList(this.page(), this.totalPages()));

  go(p: number | '...', event: Event): void {
    event.preventDefault();
    if (p === '...' || p < 1 || p > this.totalPages() || p === this.page()) {
      return;
    }
    this.pageChange.emit(p);
  }
}
