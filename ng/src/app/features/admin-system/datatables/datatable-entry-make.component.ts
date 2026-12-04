import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { dropKeyColumns, entryDestination, fieldType, prepareEntryBody } from './datatable-entry';
import { DatatableValue, DatatablesApi, ResultColumn } from './datatables.api';
import { NavigationService } from '../../../core/navigation.service';
import { FormatService, injectDateFormatter } from '../../../shared/format/format.service';
import { sameOption } from '../../../shared/forms';

/** Back links of the cancel button, by `?fromEntity=`. */
const ENTITY_VIEWS: Record<string, string> = {
  client: '/viewclient/',
  group: '/viewgroup/',
  center: '/viewcenter/',
  loan: '/viewloanaccount/',
  savings: '/viewsavingaccount/',
  office: '/viewoffice/',
};

/** Route `#/makedatatableentry/:tableName/:entityId` (S3-R018). Port of views/system/makedatatableentry.html + MakeDataTableEntryController.js. */
@Component({
  selector: 'mifos-datatable-entry-make',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './datatable-entry-make.component.html',
})
export class DatatableEntryMakeComponent implements OnInit {
  /** Route `:tableName`. */
  @Input() tableName?: string;
  /** Route `:entityId`. */
  @Input() entityId?: string;
  /** Query `?fromEntity=` (client, group, center, loan, savings, office). */
  @Input() fromEntity?: string;
  private readonly api = inject(DatatablesApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  private readonly prefs = inject(FormatService);
  private readonly date = injectDateFormatter();
  readonly fieldType = fieldType;

  columnHeaders: ResultColumn[] = [];
  /** The request body: one value per column. */
  formData: Record<string, DatatableValue> = {};
  /** Date pickers: a date per DATE column, `{date, time}` per DATETIME column. */
  formDat: Record<string, DatatableValue> = {};
  minDate: Date | undefined;
  isCenter: boolean | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.entries({ datatablename: this.tableName, entityId: this.entityId }).subscribe((data) => {
      const centerColumn = dropKeyColumns(data.columnHeaders);
      if (centerColumn !== undefined) {
        this.isCenter = centerColumn;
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
    const base = ENTITY_VIEWS[this.fromEntity ?? ''];
    if (base) {
      this.nav.go(base + this.entityId);
    }
  }

  submit(): void {
    prepareEntryBody(this.formData, this.formDat, this.columnHeaders, this.prefs, this.date);
    this.api
      .createEntry({ datatablename: this.tableName, entityId: this.entityId }, this.formData)
      .subscribe((data) => this.nav.go(entryDestination(data, this.isCenter)));
  }
}
