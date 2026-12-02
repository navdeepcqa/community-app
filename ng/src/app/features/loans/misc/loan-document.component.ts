import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';
import { legacyUpload } from '../upload';

/** Route `#/addloandocument/:loanId` (S6-R023). Port of addloandocument.html + LoanDocumentController.js. */
@Component({
  selector: 'mifos-loan-document',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './loan-document.component.html',
})
export class LoanDocumentComponent extends LegacyScreen {
  @Input() loanId?: string;
  private readonly http = inject(HttpClient);
  /** The legacy controller never initialises `formData`: AngularJS creates it on the first keystroke. */
  formData: Any = {};

  onFileSelect(files: FileList | null): void {
    this.formData.file = files?.[0];
  }

  submit(): void {
    legacyUpload(this.http, '/loans/' + this.loanId + '/documents', {
      name: this.formData.name,
      description: this.formData.description,
      file: this.formData.file,
    }).subscribe({
      next: () => this.location.path('/viewloanaccount/' + this.loanId),
      error: () => undefined,
    });
  }
}
