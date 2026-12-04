import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { dropKeyColumns, entryDestination, fieldType, prepareEntryBody } from './datatable-entry';
import { DatatableValue, DatatablesApi, EntryRef, ResultColumn } from './datatables.api';
import { NavigationService } from '../../../core/navigation.service';
import { FormatService, injectDateFormatter } from '../../../shared/format/format.service';
import { sameOption } from '../../../shared/forms';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

interface ConfirmDialog {
  delete(): void;
  cancel(): void;
}

/**
 * Routes `#/viewdatatableentry/:tableName/:entityId/:resourceId` (S3-R019) and
 * `#/viewsingledatatableentry/:tableName/:entityId` (S3-R020), `?mode=edit` opens the form directly.
 * Port of views/system/viewdatatableentry.html + DataTableEntryController.js.
 */
@Component({
  selector: 'mifos-datatable-entry-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './datatable-entry-view.component.html',
})
export class DatatableEntryViewComponent implements OnInit {
  @Input() tableName?: string;
  @Input() entityId?: string;
  @Input() resourceId?: string;
  @Input() mode?: string;
  private readonly api = inject(DatatablesApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  private readonly prefs = inject(FormatService);
  private readonly modal = inject(TemplateDialogService);
  private readonly date = injectDateFormatter();
  private readonly deleteTpl = viewChild.required<TemplateRef<{ $implicit: ConfirmDialog }>>('tpl_deletedatatable');
  readonly fieldType = fieldType;

  /** Date pickers: a date per DATE column, `{date, time}` per DATETIME column. */
  formDat: Record<string, DatatableValue> = {};
  columnHeaders: ResultColumn[] = [];
  /** The request body: one value per column. */
  formData: Record<string, DatatableValue> = {};
  isViewMode = true;
  minDate: Date | undefined;
  isCenter: boolean | undefined;
  errorDetails: unknown[] | undefined = undefined;
  private ref: EntryRef = { datatablename: undefined, entityId: undefined };

  ngOnInit(): void {
    if (this.mode && this.mode == 'edit') {
      this.isViewMode = false;
    }
    this.ref = { datatablename: this.tableName, entityId: this.entityId };
    if (this.resourceId) {
      this.ref.resourceId = this.resourceId;
    }
    this.api.entries(this.ref).subscribe((data) => {
      data.columnHeaders.forEach((col, i) => {
        if (col.columnCode) {
          // display the code value instead of the code id
          for (const cv of col.columnValues ?? []) {
            if (col.columnDisplayType == 'CODELOOKUP') {
              if (data.data[0].row[i] == cv.id) col.value = cv.value;
            } else if (col.columnDisplayType == 'CODEVALUE') {
              if (data.data[0].row[i] == cv.value) col.value = cv.value;
            }
          }
        } else {
          col.value = data.data[0].row[i];
        }
      });
      this.columnHeaders = data.columnHeaders;
      if (this.mode && this.mode == 'edit') {
        this.editDatatableEntry();
      }
    });
  }

  editDatatableEntry(): void {
    this.isViewMode = false;
    const centerColumn = dropKeyColumns(this.columnHeaders);
    if (centerColumn !== undefined) {
      this.isCenter = centerColumn;
    }
    for (const col of this.columnHeaders) {
      if (col.columnDisplayType == 'DATE') {
        this.formDat[col.columnName] = col.value;
      } else if (col.columnDisplayType == 'DATETIME') {
        this.formDat[col.columnName] = {};
        if (col.value != null) {
          this.formDat[col.columnName] = { date: this.date(new Date(col.value), this.prefs.dateFormat), time: new Date(col.value) };
        }
      } else {
        this.formData[col.columnName] = col.value;
      }
      if (col.columnCode) {
        for (const cv of col.columnValues ?? []) {
          if (col.value == cv.value) {
            if (col.columnDisplayType == 'CODELOOKUP') {
              this.formData[col.columnName] = cv.id;
            } else if (col.columnDisplayType == 'CODEVALUE') {
              this.formData[col.columnName] = cv.value;
            }
          }
        }
      }
    }
  }

  deleteDatatableEntry(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.deleteEntry(this.ref).subscribe((data) => {
            const destination = entryDestination(data, this.isCenter);
            ref.close('delete');
            this.nav.go(destination);
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  cancel(): void {
    if (this.mode) {
      this.nav.back();
    } else {
      this.nav.reload();
    }
  }

  submit(): void {
    prepareEntryBody(this.formData, this.formDat, this.columnHeaders, this.prefs, this.date);
    this.api.updateEntry(this.ref, this.formData).subscribe((data) => this.nav.go(entryDestination(data, this.isCenter)));
  }
}
