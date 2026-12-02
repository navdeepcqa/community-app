import { ChangeDetectionStrategy, Component } from '@angular/core';
import { S3_IMPORTS } from '../s3-imports';

/** Route #/organization (S3-R006): port of views/administration/organization.html (static menu, permission-gated links). */
@Component({
  selector: 'mifos-org-hub',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './org-hub.component.html',
})
export class OrgHubComponent {}
