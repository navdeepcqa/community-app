import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AuditApi, AuditEntry, commandRows } from './audit.api';

/** Route `#/viewaudit/:id` (S3-R044). Port of views/system/viewaudit.html + ViewAuditController.js. */
@Component({
  selector: 'mifos-audit-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './audit-view.component.html',
})
export class AuditViewComponent implements OnInit {
  @Input() id?: string;
  private readonly api = inject(AuditApi);
  details: Partial<AuditEntry> = {};
  commandAsJson: string | undefined;
  jsondata: { name: string; property: unknown }[] = [];

  ngOnInit(): void {
    this.api.get(this.id).subscribe((data) => {
      this.details = data;
      this.commandAsJson = data.commandAsJson;
      this.jsondata = commandRows(this.commandAsJson);
    });
  }
}
