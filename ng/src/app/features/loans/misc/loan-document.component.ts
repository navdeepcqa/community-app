import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LOANS_IMPORTS } from '../loans-imports';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/addloandocument/:loanId` (S6-R023). Port of addloandocument.html + LoanDocumentController.js. */
@Component({
  selector: 'mifos-loan-document',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './loan-document.component.html',
})
export class LoanDocumentComponent {
  protected readonly api = inject(LoansApi);
  protected readonly nav = inject(NavigationService);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() loanId?: string;
  /** The legacy controller never initialises `formData`: AngularJS creates it on the first keystroke. */
  formData: { name?: string; description?: string; file?: File } = {};

  onFileSelect(files: FileList | null): void {
    this.formData.file = files?.[0];
  }

  submit(): void {
    this.api.upload('/loans/' + this.loanId + '/documents', {
      name: this.formData.name,
      description: this.formData.description,
      file: this.formData.file,
    }).subscribe({
      next: () => this.nav.navigate('/viewloanaccount/' + this.loanId),
      error: () => undefined,
    });
  }
}
