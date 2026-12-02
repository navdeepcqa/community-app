import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/viewaudit/:id` (S3-R044). Port of views/system/viewaudit.html + ViewAuditController.js. */
@Component({
  selector: 'mifos-audit-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './audit-view.component.html',
})
export class AuditViewComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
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
}
