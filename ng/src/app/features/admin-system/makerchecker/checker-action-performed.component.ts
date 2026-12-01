import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/checkeractionperformed` (S3-R047). Port of views/system/checkerActionPerformed.html (static). */
@Component({
  selector: 'mifos-checker-action-performed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './checker-action-performed.component.html',
})
export class CheckerActionPerformedComponent extends LegacyScreen {

}
