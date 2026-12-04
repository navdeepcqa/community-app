import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';

/** Route #/organization (S3-R006): port of views/administration/organization.html (static menu, permission-gated links). */
@Component({
  selector: 'mifos-org-hub',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, HasPermissionDirective],
  templateUrl: './org-hub.component.html',
})
export class OrgHubComponent {}
