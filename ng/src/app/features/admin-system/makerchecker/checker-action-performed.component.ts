import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/** Route `#/checkeractionperformed` (S3-R047). Port of views/system/checkerActionPerformed.html (static page). */
@Component({
  selector: 'mifos-checker-action-performed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe],
  templateUrl: './checker-action-performed.component.html',
})
export class CheckerActionPerformedComponent {}
