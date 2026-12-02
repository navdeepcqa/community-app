import { ChangeDetectionStrategy, Component, TemplateRef, inject, Input, viewChild, OnInit } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/viewcheckerinbox/:id` (S3-R045). Port of views/system/viewcheckerinbox.html + ViewCheckerinboxController.js. */
@Component({
  selector: 'mifos-checker-inbox-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './checker-inbox-view.component.html',
})
export class CheckerInboxViewComponent extends LegacyScreen implements OnInit {
  /** Route `:id` (`$routeParams.id`). */
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly approveTpl = viewChild.required<TemplateRef<Any>>('tpl_approve');
  private readonly rejectTpl = viewChild.required<TemplateRef<Any>>('tpl_reject');
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_delete');

  details: Any = {};
  commandAsJson: Any;
  jsondata: Any[] = [];

  ngOnInit(): void {
    this.resourceFactory.auditResource.get({ templateResource: this.id }).subscribe((data: Any) => {
      this.details = data;
      this.commandAsJson = data.commandAsJson;
      const obj = JSON.parse(this.commandAsJson);
      this.jsondata = [];
      for (const key of Object.keys(obj ?? {})) {
        this.jsondata.push({ name: key, property: obj[key] });
      }
    });
  }

  private act(tpl: TemplateRef<Any>, name: string, command?: string): void {
    const ref = this.modal.open(tpl, {
      $implicit: {
        [name]: () => {
          const call =
            name === 'delete'
              ? this.resourceFactory.checkerInboxResource.delete({ templateResource: this.id }, {})
              : this.resourceFactory.checkerInboxResource.save({ templateResource: this.id, command }, {});
          call.subscribe(() => {
            ref.close(name);
            this.location.path('/checkeractionperformed');
          });
        },
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  checkerApprove(action: string): void {
    this.act(this.approveTpl(), 'approve', action);
  }

  checkerReject(action: string): void {
    this.act(this.rejectTpl(), 'reject', action);
  }

  checkerDelete(): void {
    this.act(this.deleteTpl(), 'delete');
  }
}
