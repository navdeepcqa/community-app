import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';

/** Route #/system (S3-R007): port of views/administration/system.html (static menu, permission-gated links). */
@Component({
  selector: 'mifos-system-hub',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, HasPermissionDirective],
  templateUrl: './system-hub.component.html',
})
export class SystemHubComponent {}
