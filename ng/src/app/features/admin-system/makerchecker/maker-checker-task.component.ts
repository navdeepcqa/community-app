import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/viewMakerCheckerTask/:commandId` (S3-R046). Port of views/system/viewMakerCheckerTask.html + ViewMakerCheckerTaskController.js. */
@Component({
  selector: 'mifos-maker-checker-task',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './maker-checker-task.component.html',
})
export class MakerCheckerTaskComponent extends LegacyScreen {
  /** Route `:commandId` (`scope.commandId = routeParams.commandId`). */
  @Input() commandId?: string;
}
