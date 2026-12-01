import { ChangeDetectionStrategy, Component } from '@angular/core';
import { S3_IMPORTS } from '../s3-imports';

/** Route #/system (S3-R007): port of views/administration/system.html (static menu, permission-gated links). */
@Component({
  selector: 'mifos-system-hub',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './system-hub.component.html',
})
export class SystemHubComponent {}
