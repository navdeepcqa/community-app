import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Routes `#/viewdatatableentry/:tableName/:entityId/:resourceId` (S3-R019) and `#/viewsingledatatableentry/:tableName/:entityId` (S3-R020). Port of views/system/viewdatatableentry.html + DataTableEntryController.js. */
@Component({
  selector: 'mifos-datatable-entry-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './datatable-entry-view.component.html',
})
export class DatatableEntryViewComponent extends LegacyScreen implements OnInit {
  /** Route `:tableName`, `:entityId`, `:resourceId` and `?mode=edit` (`$routeParams`). */
  @Input() tableName?: string;
  @Input() entityId?: string;
  @Input() resourceId?: string;
  @Input() mode?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_deletedatatable');
  formDat: Any = {};
  columnHeaders: Any[] = [];
  formData: Any = {};
  isViewMode = true;
  minDate: Any;
  private reqparams: Any;

  ngOnInit(): void {
    if (this.mode && this.mode == 'edit') {
      this.isViewMode = false;
    }
    this.reqparams = { datatablename: this.tableName, entityId: this.entityId, genericResultSet: 'true' };
    if (this.resourceId) {
      this.reqparams.resourceId = this.resourceId;
    }
    this.resourceFactory.DataTablesResource.getTableDetails(this.reqparams).subscribe((data: Any) => {
      data.columnHeaders.forEach((col: Any, i: number) => {
        if (col.columnCode) {
          // display codeValue instead of codeId in view datatable details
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
    let colName = this.columnHeaders[0].columnName;
    if (colName == 'id') {
      this.columnHeaders.splice(0, 1);
    }
    colName = this.columnHeaders[0].columnName;
    if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) {
      this.columnHeaders.splice(0, 1);
      this.isCenter = colName == 'center_id';
    }
    for (const col of this.columnHeaders) {
      if (col.columnDisplayType == 'DATE') {
        this.formDat[col.columnName] = col.value;
      } else if (col.columnDisplayType == 'DATETIME') {
        this.formDat[col.columnName] = {};
        if (col.value != null) {
          this.formDat[col.columnName] = { date: this.dateFilter(new Date(col.value), this.df), time: new Date(col.value) };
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
          this.resourceFactory.DataTablesResource.delete(this.reqparams, {}).subscribe((data: Any) => {
            const destination = this.destinationOf(data);
            ref.close('delete');
            this.location.path(destination);
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  cancel(): void {
    if (this.mode) {
      window.history.back();
    } else {
      this.bridge.reloadRoute();
    }
  }

  submit(): void {
    this.prepareFormData();
    this.resourceFactory.DataTablesResource.update(this.reqparams, this.formData).subscribe((data: Any) => {
      this.location.path(this.destinationOf(data));
    });
  }
  tf = 'HH:mm';
  isCenter: Any;

  /** return input type */
  fieldType(type: string): string {
    let fieldType = '';
    if (type) {
      if (type == 'CODELOOKUP' || type == 'CODEVALUE') {
        fieldType = 'SELECT';
      } else if (type == 'DATE') {
        fieldType = 'DATE';
      } else if (type == 'DATETIME') {
        fieldType = 'DATETIME';
      } else if (type == 'BOOLEAN') {
        fieldType = 'BOOLEAN';
      } else {
        fieldType = 'TEXT';
      }
    }
    return fieldType;
  }

  dateTimeFormat(): string {
    for (const col of this.columnHeaders) {
      if (col.columnDisplayType == 'DATETIME') {
        return this.df + ' ' + this.tf;
      }
    }
    return this.df;
  }

  /** Fills `formData` like the legacy submit (empty string for untouched fields, formatted dates). */
  protected prepareFormData(): void {
    this.formData.locale = this.localeCode;
    this.formData.dateFormat = this.dateTimeFormat();
    for (const col of this.columnHeaders) {
      if (!Object.keys(this.formData).includes(col.columnName)) {
        this.formData[col.columnName] = '';
      }
      if (col.columnDisplayType == 'DATE') {
        this.formData[col.columnName] = this.dateFilter(this.formDat[col.columnName], this.formData.dateFormat);
      } else if (col.columnDisplayType == 'DATETIME') {
        this.formData[col.columnName] =
          this.dateFilter(this.formDat[col.columnName].date, this.df) + ' ' + this.dateFilter(this.formDat[col.columnName].time, this.tf);
      }
    }
  }

  protected destinationOf(data: Any): string {
    let destination = '';
    if (data.loanId) {
      destination = '/viewloanaccount/' + data.loanId;
    } else if (data.savingsId) {
      destination = '/viewsavingaccount/' + data.savingsId;
    } else if (data.clientId) {
      destination = '/viewclient/' + data.clientId;
    } else if (data.groupId) {
      destination = this.isCenter ? '/viewcenter/' + data.groupId : '/viewgroup/' + data.groupId;
    } else if (data.officeId) {
      destination = '/viewoffice/' + data.officeId;
    }
    return destination;
  }
}
