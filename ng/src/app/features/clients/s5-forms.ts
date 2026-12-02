import { inject } from '@angular/core';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** `scope.tf` in the client/group/center controllers. */
export const TIME_FORMAT = 'HH:mm';

/**
 * `$rootScope.blockUI` (set by the request pipeline while a call is in flight): Save buttons hide and a
 * "Processing" button shows, like `ng-hide="blockUI"` / `ng-show="blockUI"` in the legacy forms.
 */
export function useBlockUi(): () => boolean {
  const bridge = inject(LegacyBridgeService);
  return () => !!bridge.get<any>('$rootScope')?.blockUI;
}

/** `scope.fieldType(type)` from the client/group/center controllers. */
export function fieldType(type: string | null | undefined): string {
  if (!type) {
    return '';
  }
  if (type === 'CODELOOKUP' || type === 'CODEVALUE') {
    return 'SELECT';
  }
  if (type === 'DATE' || type === 'DATETIME' || type === 'BOOLEAN') {
    return type;
  }
  return 'TEXT';
}

/** `scope.updateColumnHeaders`: drop the `id` column and then the entity foreign-key column. */
export function updateColumnHeaders(columnHeaderData: any[]): void {
  if (!columnHeaderData?.length) {
    return;
  }
  if (columnHeaderData[0].columnName === 'id') {
    columnHeaderData.splice(0, 1);
  }
  const colName = columnHeaderData[0]?.columnName;
  if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) {
    columnHeaderData.splice(0, 1);
  }
}

/** `scope.formData.datatables[i]` (sent) and `scope.formDat.datatables[i]` (date pickers) for one datatable. */
export interface DatatableEntry {
  formData: { registeredTableName: string; data: Record<string, unknown> };
  formDat: { data: Record<string, any> };
}

export function initDatatableModels(datatables: any[], locale: string): DatatableEntry[] {
  return datatables.map((datatable) => {
    const entry: DatatableEntry = {
      formData: { registeredTableName: datatable.registeredTableName, data: { locale } },
      formDat: { data: {} },
    };
    for (const col of datatable.columnHeaderData ?? []) {
      if (col.columnDisplayType === 'DATETIME') {
        entry.formDat.data[col.columnName] = {};
      }
    }
    return entry;
  });
}

interface LegacyFormat {
  df: () => string;
  date: (value: unknown, format?: string) => string | undefined;
}

function timeText(value: unknown, fmt: LegacyFormat): string | undefined {
  // <input type="time">: AngularJS gave a Date, Angular forms give "HH:mm".
  if (typeof value === 'string') {
    return value.slice(0, 5);
  }
  return fmt.date(value, TIME_FORMAT);
}

/** The datatables part of the create request (CreateClient/Group/Center `submit`). */
export function buildDatatablesPayload(datatables: any[], models: DatatableEntry[], fmt: LegacyFormat): any[] {
  return datatables.map((datatable, index) => {
    const model = models[index];
    const dateFormat = fmt.df() + ' ' + TIME_FORMAT;
    for (const col of datatable.columnHeaderData ?? []) {
      const name = col.columnName;
      if (col.columnDisplayType === 'DATE') {
        const value = model.formDat.data[name];
        if (value !== undefined) {
          model.formData.data[name] = fmt.date(value, dateFormat);
          model.formData.data['dateFormat'] = dateFormat;
        }
      } else if (col.columnDisplayType === 'DATETIME') {
        const value = model.formDat.data[name] ?? {};
        if (value.date !== undefined && value.time !== undefined) {
          model.formData.data[name] = fmt.date(value.date, fmt.df()) + ' ' + timeText(value.time, fmt);
          model.formData.data['dateFormat'] = dateFormat;
        }
      }
    }
    return model.formData;
  });
}
