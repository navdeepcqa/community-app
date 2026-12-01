import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/viewhistory/:id` (S3-R025). Port of views/system/viewschedulerjobhistory.html + ViewSchedulerJobHistoryController.js. */
@Component({
  selector: 'mifos-job-history',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './job-history.component.html',
})
export class JobHistoryComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly errorTpl = viewChild.required<TemplateRef<Any>>('tpl_errorlog');
  filterText: Any;
  /** Port of the legacy PaginatorService.paginate(fetch, 14). */
  jobhistory: Any;

  ngOnInit(): void {
    const pageSize = 14;
    const fetch = (offset: number, limit: number, callback: (items: Any) => void) =>
      this.resourceFactory.jobsResource
        .getJobHistory({ jobId: this.id, resourceType: 'runhistory', offset, limit })
        .subscribe(callback);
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
        fetch(this.currentOffset, pageSize, (items: Any) => {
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
    this.jobhistory = paginator;
  }

  errorLog(history: Any): void {
    const ref = this.modal.open(this.errorTpl(), {
      $implicit: { error: history.jobRunErrorLog, cancel: () => ref.dismiss('close') },
    });
  }
}
