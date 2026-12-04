import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/** Route `#/viewMakerCheckerTask/:commandId` (S3-R046). Port of views/system/viewMakerCheckerTask.html + ViewMakerCheckerTaskController.js. */
@Component({
  selector: 'mifos-maker-checker-task',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe],
  templateUrl: './maker-checker-task.component.html',
})
export class MakerCheckerTaskComponent {
  /** Route `:commandId`. */
  @Input() commandId?: string;
}
