import { ChangeDetectionStrategy, Component, OnInit, Input } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/makedatatableentry/:tableName/:entityId` (S3-R018). Port of views/system/makedatatableentry.html + MakeDataTableEntryController.js. */
@Component({
  selector: 'mifos-datatable-entry-make',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './datatable-entry-make.component.html',
})
export class DatatableEntryMakeComponent extends LegacyScreen implements OnInit {
  /** Route `:tableName` (`$routeParams.tableName`). */
  @Input() tableName?: string;
  /** Route `:entityId` (`$routeParams.entityId`). */
  @Input() entityId?: string;
  /** Route `:fromEntity` (`$routeParams.fromEntity`). */
  @Input() fromEntity?: string;
  columnHeaders: Any[] = [];
  formData: Any = {};
  formDat: Any = {};
  minDate: Any;

  ngOnInit(): void {
    this.resourceFactory.DataTablesResource
      .getTableDetails({ datatablename: this.tableName, entityId: this.entityId, genericResultSet: 'true' })
      .subscribe((data: Any) => {
        let colName = data.columnHeaders[0].columnName;
        if (colName == 'id') {
          data.columnHeaders.splice(0, 1);
        }
        colName = data.columnHeaders[0].columnName;
        if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) {
          data.columnHeaders.splice(0, 1);
          this.isCenter = colName == 'center_id';
        }
        for (const col of data.columnHeaders) {
          if (col.columnDisplayType == 'DATETIME') {
            this.formDat[col.columnName] = {};
          }
        }
        this.columnHeaders = data.columnHeaders;
      });
  }

  cancel(): void {
    const target: Record<string, string> = {
      client: '/viewclient/',
      group: '/viewgroup/',
      center: '/viewcenter/',
      loan: '/viewloanaccount/',
      savings: '/viewsavingaccount/',
      office: '/viewoffice/',
    };
    const base = target[this.fromEntity ?? ''];
    if (base) {
      this.location.path(base + this.entityId).search({});
    }
  }

  submit(): void {
    const params = { datatablename: this.tableName, entityId: this.entityId, genericResultSet: 'true' };
    this.prepareFormData();
    this.resourceFactory.DataTablesResource.save(params, this.formData).subscribe((data: Any) => {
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
